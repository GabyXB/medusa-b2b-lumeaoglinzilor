import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createShippingOptionsWorkflow,
  deleteShippingOptionsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows";
import { createColeteOnlineClient } from "../modules/colete-online";

/**
 * roadmap.md Faza 2: wires the "Acasa la abel" (ro) stock location up to the
 * colete-online fulfillment provider, then creates one shipping option PER
 * Colete Online courier (DPD, Cargus, FanCourier, etc. - from GET
 * /service/list) so the customer picks the courier at checkout, instead of
 * a single "best price" auto-selected option. Idempotent: safe to re-run -
 * skips couriers that already have an option, and removes the old single
 * bestPrice option from the first checkpoint if still present.
 */
export default async function setupColeteOnlineShipping({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);

  const { data: stockLocations } = await query.graph({
    entity: "stock_location",
    fields: [
      "id",
      "name",
      "address.country_code",
      "sales_channels.id",
      "fulfillment_sets.id",
      "fulfillment_sets.service_zones.id",
      "fulfillment_sets.service_zones.name",
    ],
  });

  const stockLocation = stockLocations.find((s) => s.address?.country_code === "ro");
  if (!stockLocation) {
    throw new Error('No stock location with address.country_code "ro" found.');
  }
  logger.info(`Using stock location "${stockLocation.name}" (${stockLocation.id}).`);

  const { data: salesChannels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  });
  const defaultSalesChannel = salesChannels[0];

  if (!stockLocation.sales_channels?.some((sc) => sc?.id === defaultSalesChannel.id)) {
    logger.info(`Linking "${defaultSalesChannel.name}" sales channel to the stock location...`);
    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: {
        id: stockLocation.id,
        add: [defaultSalesChannel.id],
      },
    });
  } else {
    logger.info("Sales channel already linked - skipping.");
  }

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "colete-online_colete-online" },
  });
  logger.info("Linked colete-online fulfillment provider to the stock location.");

  let fulfillmentSetId = stockLocation.fulfillment_sets?.[0]?.id;
  const existingZone = stockLocation.fulfillment_sets?.[0]?.service_zones?.find(
    (z) => z?.name === "România"
  );
  let serviceZoneId = existingZone?.id;

  if (!fulfillmentSetId) {
    logger.info('Creating fulfillment set "România delivery"...');
    const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
      name: "România delivery",
      type: "shipping",
      service_zones: [
        {
          name: "România",
          geo_zones: [{ country_code: "ro", type: "country" }],
        },
      ],
    });
    fulfillmentSetId = fulfillmentSet.id;
    serviceZoneId = fulfillmentSet.service_zones[0].id;

    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSetId },
    });
    logger.info(`Created and linked fulfillment set (${fulfillmentSetId}).`);
  } else if (!serviceZoneId) {
    logger.info('Adding "România" service zone to the existing fulfillment set...');
    const zone = await fulfillmentModuleService.createServiceZones({
      name: "România",
      fulfillment_set_id: fulfillmentSetId,
      geo_zones: [{ country_code: "ro", type: "country" }],
    });
    serviceZoneId = zone.id;
  } else {
    logger.info(`Service zone "România" already exists (${serviceZoneId}) - skipping.`);
  }

  const { data: shippingOptions } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name", "service_zone_id", "data", "provider_id"],
  });

  const coleteOptions = shippingOptions.filter(
    (o) => o.service_zone_id === serviceZoneId && o.provider_id === "colete-online_colete-online"
  );

  const oldBestPriceOption = coleteOptions.find(
    (o) => !(o.data as Record<string, unknown> | null)?.colete_online_service_id
  );
  if (oldBestPriceOption) {
    logger.info(`Removing old single "${oldBestPriceOption.name}" (bestPrice) shipping option...`);
    await deleteShippingOptionsWorkflow(container).run({
      input: { ids: [oldBestPriceOption.id] },
    });
  }

  const existingServiceIds = new Set(
    coleteOptions
      .filter((o) => o.id !== oldBestPriceOption?.id)
      .map((o) => (o.data as Record<string, unknown> | null)?.colete_online_service_id)
  );

  const { data: shippingProfiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name", "type"],
  });
  const shippingProfile =
    shippingProfiles.find((p) => p.type === "default") ?? shippingProfiles[0];

  logger.info("Fetching Colete Online courier list (GET /service/list)...");
  const client = createColeteOnlineClient(container);
  const services = await client.getServices("domestic");

  const newServices = services.filter((s) => !existingServiceIds.has(s.id));
  if (newServices.length === 0) {
    logger.info("All available couriers already have a shipping option - nothing to create.");
    return;
  }

  logger.info(`Creating ${newServices.length} shipping option(s), one per courier...`);
  await createShippingOptionsWorkflow(container).run({
    input: newServices.map((service) => ({
      name: `${service.courierName} - ${service.name}`,
      price_type: "calculated" as const,
      provider_id: "colete-online_colete-online",
      service_zone_id: serviceZoneId!,
      shipping_profile_id: shippingProfile.id,
      data: { colete_online_service_id: service.id },
      type: {
        label: service.courierName,
        description: `Livrare prin ${service.courierName} (${service.name}), via Colete Online.`,
        code: `colete-online-${service.id}`,
      },
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" },
        { attribute: "is_return", value: "false", operator: "eq" },
      ],
    })),
  });
  logger.info("Done.");
}

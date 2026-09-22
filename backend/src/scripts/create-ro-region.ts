import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createRegionsWorkflow,
  createTaxRegionsWorkflow,
} from "@medusajs/medusa/core-flows";

/**
 * roadmap.md Faza 1: separate "România" region (RON), independent of the
 * existing "Europe" (EUR) / USD regions - doesn't touch either.
 * Idempotent: safe to re-run, skips whatever already exists.
 */
export default async function createRoRegion({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const storeModuleService = container.resolve(Modules.STORE);

  const { data: existingRegions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "currency_code"],
  });

  const existing = existingRegions.find((r) => r.currency_code === "ron");

  if (existing) {
    logger.info(`Region "${existing.name}" (ron) already exists - skipping creation.`);
  } else {
    logger.info("Creating România region (ron)...");
    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "România",
            currency_code: "ron",
            countries: ["ro"],
            payment_providers: ["pp_system_default"],
          },
        ],
      },
    });
    logger.info(`Created region "${result[0].name}" (${result[0].id}).`);
  }

  const { data: existingTaxRegions } = await query.graph({
    entity: "tax_region",
    fields: ["id", "country_code"],
  });

  if (existingTaxRegions.some((tr) => tr.country_code === "ro")) {
    logger.info("Tax region for RO already exists - skipping.");
  } else {
    logger.info("Creating RO tax region (19% VAT)...");
    await createTaxRegionsWorkflow(container).run({
      input: [
        {
          country_code: "ro",
          provider_id: "tp_system",
          default_tax_rate: {
            name: "TVA",
            rate: 19,
            code: "TVA_19",
          },
        },
      ],
    });
    logger.info("Finished creating RO tax region.");
  }

  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "supported_currencies.currency_code", "supported_currencies.is_default"],
  });
  const store = stores[0];
  if (store && !store.supported_currencies?.some((c) => c?.currency_code === "ron")) {
    logger.info("Adding ron to the store's supported currencies...");
    const currencies = (store.supported_currencies ?? [])
      .filter((c): c is NonNullable<typeof c> => c != null)
      .map((c) => ({
        currency_code: c.currency_code,
        is_default: c.is_default ?? false,
      }));
    if (!currencies.some((c) => c.is_default) && currencies[0]) {
      currencies[0].is_default = true;
    }
    currencies.push({ currency_code: "ron", is_default: false });
    await storeModuleService.updateStores(store.id, { supported_currencies: currencies });
    logger.info("Store now supports ron.");
  } else {
    logger.info("Store already supports ron - skipping.");
  }

  logger.info(
    "Done. Note: existing products/shipping options have no 'ron' prices yet - " +
      "a România storefront visitor will see 0 until prices are added, and no shipping " +
      "methods will show until RO is added to a fulfillment service zone."
  );
}

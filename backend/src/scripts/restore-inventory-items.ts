import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createInventoryItemsWorkflow, batchLinksWorkflow } from "@medusajs/core-flows";

export default async function restoreInventoryItems({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const stockLocationModuleService = container.resolve(Modules.STOCK_LOCATION);

  const { data: variants } = await query.graph({
    entity: "variant",
    fields: [
      "id",
      "sku",
      "title",
      "manage_inventory",
      "inventory_items.id",
      "product.title",
    ],
    filters: { manage_inventory: true },
  });

  const orphaned = variants.filter(
    (v) => !v.inventory_items || v.inventory_items.length === 0
  );

  if (orphaned.length === 0) {
    logger.info("Nicio variantă orfană găsită — nimic de reparat.");
    return;
  }

  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
  });
  const defaultLocationId = locations[0]?.id;

  logger.info(
    `Găsite ${orphaned.length} variante fără inventory item. Locație implicită: ${
      locations[0]?.name ?? "N/A"
    }`
  );

  for (const variant of orphaned) {
    const { result } = await createInventoryItemsWorkflow(container).run({
      input: {
        items: [
          {
            sku: variant.sku ?? undefined,
            title: variant.title ?? undefined,
            location_levels: defaultLocationId
              ? [{ location_id: defaultLocationId, stocked_quantity: 0 }]
              : undefined,
          },
        ],
      },
    });
    const inventoryItem = result[0];

    await batchLinksWorkflow(container).run({
      input: {
        create: [
          {
            [Modules.PRODUCT]: { variant_id: variant.id },
            [Modules.INVENTORY]: { inventory_item_id: inventoryItem.id },
            data: { required_quantity: 1 },
          },
        ],
      },
    });

    logger.info(
      `Restaurat inventory item pentru varianta "${variant.title}" (${
        variant.sku ?? "fără SKU"
      }) a produsului "${variant.product?.title}" — stoc inițial 0 la ${
        locations[0]?.name ?? "locația implicită"
      }.`
    );
  }

  logger.info(
    `Gata. ${orphaned.length} variante au acum din nou un inventory item, cu stoc 0 — folosește widget-ul "Stoc" de pe pagina produsului sau "Ajustare rapidă stoc" din Inventory ca să setezi cantitățile corecte.`
  );
}

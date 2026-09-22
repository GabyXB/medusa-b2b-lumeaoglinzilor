import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

export default async function fixInventoryItemTitles({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const inventoryModuleService = container.resolve(Modules.INVENTORY);

  const { data: variants } = await query.graph({
    entity: "variant",
    fields: [
      "id",
      "title",
      "product.title",
      "inventory_items.inventory_item_id",
      "inventory_items.inventory.id",
      "inventory_items.inventory.title",
    ],
  });

  const updates: { id: string; title: string }[] = [];

  for (const variant of variants) {
    const productTitle = variant.product?.title;
    for (const link of variant.inventory_items ?? []) {
      if (!link?.inventory) continue;
      const item = link.inventory;
      if (item && productTitle && (!item.title || item.title === variant.title)) {
        updates.push({
          id: item.id,
          title: `${productTitle} — ${variant.title}`,
        });
      }
    }
  }

  if (updates.length === 0) {
    logger.info("Niciun inventory item de redenumit.");
    return;
  }

  await inventoryModuleService.updateInventoryItems(updates);
  logger.info(`Redenumite ${updates.length} inventory items.`);
}

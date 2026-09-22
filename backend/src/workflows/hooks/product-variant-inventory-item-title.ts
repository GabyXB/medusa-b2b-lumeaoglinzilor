import { createProductsWorkflow } from "@medusajs/core-flows";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { StepResponse } from "@medusajs/framework/workflows-sdk";

createProductsWorkflow.hooks.productsCreated(
  async ({ products }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const inventoryModuleService = container.resolve(Modules.INVENTORY);

    const variantIds = products.flatMap((product) =>
      (product.variants ?? []).map((variant) => variant.id)
    );

    if (variantIds.length === 0) {
      return new StepResponse(undefined, null);
    }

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
      filters: { id: variantIds },
    });

    const updates: { id: string; title: string }[] = [];

    for (const variant of variants) {
      const productTitle = variant.product?.title;
      for (const link of variant.inventory_items ?? []) {
        if (!link?.inventory) continue;
        const item = link.inventory;
        // Only rename items that still have the default auto-generated title
        // (the variant's own title, or none) — never touch a title a merchant
        // set deliberately (e.g. a shared kit item).
        if (item && productTitle && (!item.title || item.title === variant.title)) {
          updates.push({
            id: item.id,
            title: `${productTitle} — ${variant.title}`,
          });
        }
      }
    }

    if (updates.length > 0) {
      await inventoryModuleService.updateInventoryItems(updates);
    }

    return new StepResponse(undefined, null);
  }
);

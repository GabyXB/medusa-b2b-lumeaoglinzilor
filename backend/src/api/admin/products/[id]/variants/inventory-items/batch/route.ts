import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { batchLinksWorkflow } from "@medusajs/core-flows";
import { LinkDefinition } from "@medusajs/framework/types";

type BatchVariantInventoryItem = {
  variant_id: string;
  inventory_item_id: string;
  required_quantity: number;
};

type BatchBody = {
  create?: BatchVariantInventoryItem[];
  update?: BatchVariantInventoryItem[];
  delete?: { variant_id: string; inventory_item_id: string }[];
};

const buildBatchVariantInventoryData = (
  inputs: (
    | BatchVariantInventoryItem
    | { variant_id: string; inventory_item_id: string }
  )[]
) => {
  return (inputs || []).map((input) => {
    const result: LinkDefinition = {
      [Modules.PRODUCT]: { variant_id: input.variant_id },
      [Modules.INVENTORY]: { inventory_item_id: input.inventory_item_id },
    };
    if ("required_quantity" in input) {
      result.data = { required_quantity: input.required_quantity };
    }
    return result;
  });
};

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { create = [], update = [], delete: toDelete = [] } =
    req.validatedBody as BatchBody;

  if (create.length > 0) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data: items } = await query.graph({
      entity: "inventory_item",
      fields: ["id", "sku", "title", "variants.id", "variants.title"],
      filters: { id: create.map((c) => c.inventory_item_id) },
    });

    for (const create_input of create) {
      const item = items.find((i) => i.id === create_input.inventory_item_id);
      const conflictingVariant = item?.variants?.find(
        (v: any) => v?.id && v.id !== create_input.variant_id
      );

      if (conflictingVariant) {
        return res.status(400).json({
          message: `Inventory item "${
            item?.title ?? item?.sku ?? create_input.inventory_item_id
          }" este deja asociat unei alte variante ("${
            conflictingVariant.title ?? conflictingVariant.id
          }"). Fiecare variantă trebuie să aibă propriul inventory item, ca să nu partajeze accidental stocul cu alt produs.`,
        });
      }
    }
  }

  const { result } = await batchLinksWorkflow(req.scope).run({
    input: {
      create: buildBatchVariantInventoryData(create),
      update: buildBatchVariantInventoryData(update),
      delete: buildBatchVariantInventoryData(toDelete),
    },
  });

  res.status(200).json({
    created: result.created,
    updated: result.updated,
    deleted: result.deleted,
  });
};

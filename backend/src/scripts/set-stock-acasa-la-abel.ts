import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  createInventoryLevelsWorkflow,
  updateInventoryLevelsWorkflow,
} from "@medusajs/core-flows";

const TARGET_QUANTITY = 50;
const LOCATION_NAME = "Acasa la abel";

export default async function setStockAcasaLaAbel({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
  });

  const location = locations.find(
    (l) => l.name.trim().toLowerCase() === LOCATION_NAME.toLowerCase()
  );

  if (!location) {
    logger.error(
      `Nu am găsit locația "${LOCATION_NAME}". Locații disponibile: ${locations
        .map((l) => l.name)
        .join(", ")}`
    );
    return;
  }

  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id", "location_levels.location_id", "location_levels.stocked_quantity"],
  });

  const toCreate: { inventory_item_id: string; location_id: string; stocked_quantity: number }[] = [];
  const toUpdate: { inventory_item_id: string; location_id: string; stocked_quantity: number }[] = [];

  for (const item of inventoryItems) {
    const existingLevel = item.location_levels?.find(
      (lvl) => lvl.location_id === location.id
    );

    if (existingLevel) {
      if (existingLevel.stocked_quantity !== TARGET_QUANTITY) {
        toUpdate.push({
          inventory_item_id: item.id,
          location_id: location.id,
          stocked_quantity: TARGET_QUANTITY,
        });
      }
    } else {
      toCreate.push({
        inventory_item_id: item.id,
        location_id: location.id,
        stocked_quantity: TARGET_QUANTITY,
      });
    }
  }

  logger.info(
    `Locație "${location.name}" (${location.id}). ${inventoryItems.length} inventory items găsite. ` +
      `De creat: ${toCreate.length}, de actualizat: ${toUpdate.length}.`
  );

  if (toCreate.length) {
    await createInventoryLevelsWorkflow(container).run({
      input: { inventory_levels: toCreate },
    });
  }

  if (toUpdate.length) {
    await updateInventoryLevelsWorkflow(container).run({
      input: { updates: toUpdate },
    });
  }

  logger.info(
    `Gata. Toate cele ${inventoryItems.length} produse au acum stoc ${TARGET_QUANTITY} la "${location.name}".`
  );
}

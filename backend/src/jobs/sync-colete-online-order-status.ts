import { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createOrderShipmentWorkflow, markOrderFulfillmentAsDeliveredWorkflow } from "@medusajs/core-flows";
import { createColeteOnlineClient } from "../modules/colete-online";
import { ColeteOnlineOrderStatus } from "../modules/colete-online/client";
import { classifyColeteOnlineStatus, getEventDetailText } from "../modules/colete-online/status";

const COLETE_ONLINE_PROVIDER_ID = "colete-online_colete-online";

// Keep the stored history bounded - the API can return long feeds and this
// is only meant for a customer-facing timeline, not a full audit log.
const MAX_HISTORY_EVENTS = 30;
// Free-text fields (reason/comment) from the courier network - capped so one
// odd upstream payload can't bloat fulfillment metadata.
const MAX_DETAILS_LENGTH = 500;

/**
 * Only pull the fields we actually display, as plain strings/numbers -
 * never store the raw upstream response in fulfillment metadata. It's
 * third-party data (not something an authenticated customer chose), and
 * metadata can be echoed back through admin/store APIs, so keeping it to a
 * known shape avoids smuggling unexpected object graphs into stored data.
 */
function toStoredHistory(status: ColeteOnlineOrderStatus) {
  return [...(status.history ?? [])]
    .sort((a, b) => b.unixDateTime - a.unixDateTime)
    .slice(0, MAX_HISTORY_EVENTS)
    .map((event) => ({
      date: String(event.dateTime ?? ""),
      code: Number(event.code),
      text: String(event.statusTextParts?.ro?.name ?? event.statusTextParts?.en?.name ?? ""),
      details: getEventDetailText(event).slice(0, MAX_DETAILS_LENGTH),
    }));
}

type PendingFulfillment = {
  id: string;
  provider_id: string | null;
  data: Record<string, unknown> | null;
  shipped_at: Date | string | null;
  delivered_at: Date | string | null;
  canceled_at: Date | string | null;
  items: { line_item_id: string; quantity: number }[];
};

/**
 * Polls Colete Online for delivery status on active fulfillments and syncs
 * it back into Medusa (marks the fulfillment shipped/delivered so the order
 * reflects real-world delivery state).
 *
 * Colete Online rate-limits /order/status/{uniqueId} to once per hour per
 * uniqueId (see client.ts getOrderStatus) - this job runs hourly and checks
 * each pending fulfillment at most once per run, which stays under that
 * limit.
 */
export default async function syncColeteOnlineOrderStatusJob(container: MedusaContainer) {
  const logger = container.resolve("logger");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);
  const client = createColeteOnlineClient(container);

  try {
    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "status",
        "fulfillments.id",
        "fulfillments.provider_id",
        "fulfillments.data",
        "fulfillments.shipped_at",
        "fulfillments.delivered_at",
        "fulfillments.canceled_at",
        "fulfillments.items.line_item_id",
        "fulfillments.items.quantity",
      ],
      filters: {
        status: { $ne: "canceled" },
      },
    });

    const pending = orders.flatMap((order) =>
      ((order.fulfillments ?? []) as (PendingFulfillment | null)[])
        .filter((fulfillment): fulfillment is PendingFulfillment => Boolean(fulfillment))
        .filter(
          (fulfillment) =>
            fulfillment.provider_id === COLETE_ONLINE_PROVIDER_ID &&
            !fulfillment.delivered_at &&
            !fulfillment.canceled_at &&
            Boolean(fulfillment.data?.uniqueId)
        )
        .map((fulfillment) => ({ order, fulfillment }))
    );

    if (!pending.length) {
      return;
    }

    logger.info(`Colete Online status sync: checking ${pending.length} fulfillment(s).`);

    for (const { order, fulfillment } of pending) {
      const uniqueId = fulfillment.data!.uniqueId as string;

      try {
        const status = await client.getOrderStatus(uniqueId);
        const { state, latestEvent } = classifyColeteOnlineStatus(status);

        await fulfillmentModuleService.updateFulfillment(fulfillment.id, {
          data: {
            ...(fulfillment.data ?? {}),
            tracking_state: state,
            tracking_history: toStoredHistory(status),
          },
        });

        if (state === "problem") {
          logger.warn(
            `Colete Online status sync: fulfillment ${fulfillment.id} flagged as "problem" (event: ${
              latestEvent?.statusTextParts?.ro?.name ?? latestEvent?.code
            }) - review manually, this is a best-effort keyword match, not confirmed by an API code.`
          );
          continue;
        }

        if (state === "pending") {
          continue;
        }

        if (!fulfillment.shipped_at) {
          const lineItemIds = [...new Set(fulfillment.items.map((item) => item.line_item_id))];
          const items = lineItemIds.map((lineItemId) => ({
            id: lineItemId,
            quantity: fulfillment.items.find((item) => item.line_item_id === lineItemId)!.quantity,
          }));

          await createOrderShipmentWorkflow(container).run({
            input: {
              order_id: order.id,
              fulfillment_id: fulfillment.id,
              items,
            },
          });
          logger.info(
            `Colete Online status sync: marked fulfillment ${fulfillment.id} as shipped (status: ${latestEvent?.statusTextParts?.ro?.name ?? latestEvent?.code}).`
          );
        }

        if (state === "delivered") {
          await markOrderFulfillmentAsDeliveredWorkflow(container).run({
            input: { orderId: order.id, fulfillmentId: fulfillment.id },
          });
          logger.info(`Colete Online status sync: marked fulfillment ${fulfillment.id} as delivered.`);
        }
      } catch (error) {
        logger.error(
          `Colete Online status sync failed for fulfillment ${fulfillment.id} (uniqueId ${uniqueId}): ${error.message}`
        );
      }
    }
  } catch (error) {
    logger.error(`Colete Online status sync job failed: ${error.message}`);
  }
}

export const config = {
  name: "sync-colete-online-order-status",
  schedule: "0 * * * *",
};

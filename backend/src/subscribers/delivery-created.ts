import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { getEmailContactInfo } from "../lib/email-contact-info";

type DeliveryCreatedPayload = {
  id: string;
  no_notification?: boolean;
};

/**
 * Sends the customer a "your order was delivered" email whenever a fulfillment
 * is marked as delivered - both the Admin "Mark as delivered" button and the
 * hourly `sync-colete-online-order-status` job run
 * `markOrderFulfillmentAsDeliveredWorkflow`, which emits `delivery.created`.
 *
 * Idempotent: `fulfillment.metadata.delivery_email_sent_at` guards against a
 * re-emitted event sending a second email.
 */
export default async function handleDeliveryCreated({
  event: { data },
  container,
}: SubscriberArgs<DeliveryCreatedPayload>) {
  if (data.no_notification) {
    return;
  }

  const logger = container.resolve("logger");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const notificationModuleService = container.resolve("notification");
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);

  const { data: [fulfillment] } = await query.graph({
    entity: "fulfillment",
    fields: ["id", "metadata", "order.email", "order.display_id"],
    filters: { id: data.id },
  });

  if (!fulfillment) {
    logger.warn(
      `delivery.created: fulfillment ${data.id} not found - skipping delivery email.`
    );
    return;
  }

  if (fulfillment.metadata?.delivery_email_sent_at) {
    return;
  }

  const order = (fulfillment as any).order as
    | { email?: string; display_id?: string | number }
    | undefined;
  if (!order?.email) {
    logger.warn(
      `delivery.created: no customer email for fulfillment ${data.id} - skipping delivery email.`
    );
    return;
  }

  try {
    const contact_info = await getEmailContactInfo(container);
    await notificationModuleService.createNotifications({
      to: order.email,
      channel: "email",
      template: "order-delivered",
      data: { display_id: order.display_id, contact_info },
    });

    await fulfillmentModuleService.updateFulfillment(fulfillment.id, {
      metadata: {
        ...(fulfillment.metadata ?? {}),
        delivery_email_sent_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error(
      `Failed to send order delivered email for fulfillment ${data.id}: ${error.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "delivery.created",
};

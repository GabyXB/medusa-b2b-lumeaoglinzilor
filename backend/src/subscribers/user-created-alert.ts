import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { sendTelegramAlert } from "../lib/telegram-alert";

// Alerta minima (securitate/10-owner-ops-checklist.md sectiunea I) - un cont admin nou
// e un eveniment rar si sensibil, merita notificare imediata (poate fi si un atacator
// care si-a creat singur acces).
export default async function handleUserCreatedAlert({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve("logger");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  try {
    const { data: users } = await query.graph({
      entity: "user",
      fields: ["id", "email", "first_name", "last_name"],
      filters: { id: data.id },
    });

    const user = users[0];
    if (!user) {
      return;
    }

    const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
    await sendTelegramAlert(
      `[Medusa B2B] Cont admin nou creat: ${user.email}${
        name ? ` (${name})` : ""
      }`
    );
  } catch (error) {
    logger.error(
      `Failed to send admin-created alert for user ${data.id}: ${error.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "user.created",
};

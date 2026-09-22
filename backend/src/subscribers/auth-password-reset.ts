import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { getEmailContactInfo } from "../lib/email-contact-info";

type PasswordResetPayload = {
  entity_id: string;
  actor_type: string;
  token: string;
  metadata: Record<string, unknown>;
};

export default async function handlePasswordReset({
  event: { data },
  container,
}: SubscriberArgs<PasswordResetPayload>) {
  if (data.actor_type !== "customer") {
    return;
  }

  const logger = container.resolve("logger");
  const notificationModuleService = container.resolve("notification");

  const storefrontUrl = process.env.STOREFRONT_URL || "http://localhost:8000";
  const resetUrl = `${storefrontUrl}/reset-password?token=${encodeURIComponent(
    data.token
  )}&email=${encodeURIComponent(data.entity_id)}`;

  try {
    const contact_info = await getEmailContactInfo(container);
    await notificationModuleService.createNotifications({
      to: data.entity_id,
      channel: "email",
      template: "reset-password",
      data: { reset_url: resetUrl, contact_info },
    });
  } catch (error) {
    logger.error(`Failed to send password reset email: ${error.message}`);
  }
}

export const config: SubscriberConfig = {
  event: "auth.password_reset",
};

import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { getEmailContactInfo } from "../lib/email-contact-info";

type VerificationRequestedPayload = {
  entity_id: string;
  entity_type: string;
  code_provider: string;
  auth_identity_id: string;
  code: string;
  expires_at: string;
  metadata: Record<string, unknown>;
};

export default async function handleVerificationRequested({
  event: { data },
  container,
}: SubscriberArgs<VerificationRequestedPayload>) {
  if (data.entity_type !== "email" || data.code_provider !== "email-code") {
    return;
  }

  const logger = container.resolve("logger");
  const notificationModuleService = container.resolve("notification");

  try {
    const contact_info = await getEmailContactInfo(container);
    await notificationModuleService.createNotifications({
      to: data.entity_id,
      channel: "email",
      template: "verification-code",
      data: { code: data.code, contact_info },
    });
  } catch (error) {
    logger.error(`Failed to send verification code email: ${error.message}`);
  }
}

export const config: SubscriberConfig = {
  event: "auth.verification_requested",
};

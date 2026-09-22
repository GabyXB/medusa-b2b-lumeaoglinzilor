import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { getEmailContactInfo } from "../../../lib/email-contact-info";

export const sendAccountDeletedEmailStep = createStep(
  "send-account-deleted-email",
  async (input: { email: string }, { container }) => {
    const notificationModuleService = container.resolve("notification");

    try {
      const contact_info = await getEmailContactInfo(container);
      await notificationModuleService.createNotifications({
        to: input.email,
        channel: "email",
        template: "account-deleted",
        data: { contact_info },
      });
    } catch (error) {
      container
        .resolve("logger")
        .error(`Failed to send account-deleted email: ${error.message}`);
    }

    return new StepResponse(undefined);
  }
);

import type { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { CONTACT_INFO_HANDLE } from "../workflows/contact-info";

// Same source of truth as the storefront footer (`/store/contact-info`), read
// directly via query.graph since subscribers already have full container
// access. Fail-open: emails must never fail to send because the contact-info
// row is missing/unpublished - the footer just omits the contact block.
export type EmailContactInfo = {
  address?: string;
  phone?: string;
  email?: string;
};

export async function getEmailContactInfo(
  container: MedusaContainer
): Promise<EmailContactInfo | null> {
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [contact_info],
    } = await query.graph({
      entity: "contact_details",
      fields: ["address", "phone", "email"],
      filters: { handle: CONTACT_INFO_HANDLE, is_published: true },
    });

    return contact_info ?? null;
  } catch {
    return null;
  }
}

import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { CONTACT_INFO_MODULE } from "../../../modules/contact-info";
import ContactInfoModuleService from "../../../modules/contact-info/service";

// Single row, fixed handle - there is only ever one contact-info record.
export const CONTACT_INFO_HANDLE = "default";

export type UpsertContactInfoInput = {
  facebook_url?: string;
  instagram_url?: string;
  address?: string;
  google_maps_url?: string;
  phone?: string;
  email?: string;
  hours_ro?: string;
  hours_en?: string;
  intro_ro?: string;
  intro_en?: string;
  is_published?: boolean;
};

export const upsertContactInfoStep = createStep(
  "upsert-contact-info",
  async (input: UpsertContactInfoInput, { container }) => {
    const service =
      container.resolve<ContactInfoModuleService>(CONTACT_INFO_MODULE);

    const [existing] = await service.listContactDetails({
      handle: CONTACT_INFO_HANDLE,
    });

    if (existing) {
      const updated = await service.updateContactDetails({
        id: existing.id,
        ...input,
      });
      return new StepResponse(updated, { type: "update", previous: existing });
    }

    const created = await service.createContactDetails({
      handle: CONTACT_INFO_HANDLE,
      ...input,
    });
    return new StepResponse(created, { type: "create", previous: created });
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return;
    }
    const service =
      container.resolve<ContactInfoModuleService>(CONTACT_INFO_MODULE);

    if (compensation.type === "create") {
      await service.deleteContactDetails(compensation.previous.id);
      return;
    }

    await service.updateContactDetails({
      id: compensation.previous.id,
      facebook_url: compensation.previous.facebook_url,
      instagram_url: compensation.previous.instagram_url,
      address: compensation.previous.address,
      google_maps_url: compensation.previous.google_maps_url,
      phone: compensation.previous.phone,
      email: compensation.previous.email,
      hours_ro: compensation.previous.hours_ro,
      hours_en: compensation.previous.hours_en,
      intro_ro: compensation.previous.intro_ro,
      intro_en: compensation.previous.intro_en,
      is_published: compensation.previous.is_published,
    });
  }
);

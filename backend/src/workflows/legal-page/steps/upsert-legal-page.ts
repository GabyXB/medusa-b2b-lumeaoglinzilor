import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { LEGAL_PAGE_MODULE } from "../../../modules/legal-page";
import LegalPageModuleService from "../../../modules/legal-page/service";

export type UpsertLegalPageInput = {
  handle: string;
  title_ro?: string;
  title_en?: string;
  content_ro?: string;
  content_en?: string;
  is_published?: boolean;
};

export const upsertLegalPageStep = createStep(
  "upsert-legal-page",
  async (input: UpsertLegalPageInput, { container }) => {
    const service =
      container.resolve<LegalPageModuleService>(LEGAL_PAGE_MODULE);

    const [existing] = await service.listLegalPages({ handle: input.handle });

    if (existing) {
      const updated = await service.updateLegalPages({
        id: existing.id,
        ...input,
      });
      return new StepResponse(updated, { type: "update", previous: existing });
    }

    const created = await service.createLegalPages(input);
    return new StepResponse(created, { type: "create", previous: created });
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return;
    }
    const service =
      container.resolve<LegalPageModuleService>(LEGAL_PAGE_MODULE);

    if (compensation.type === "create") {
      await service.deleteLegalPages(compensation.previous.id);
      return;
    }

    await service.updateLegalPages({
      id: compensation.previous.id,
      title_ro: compensation.previous.title_ro,
      title_en: compensation.previous.title_en,
      content_ro: compensation.previous.content_ro,
      content_en: compensation.previous.content_en,
      is_published: compensation.previous.is_published,
    });
  }
);

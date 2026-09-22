import { model } from "@medusajs/framework/utils";

// One row per legal document (handle = "terms" | "gdpr", extensible).
// Bilingual: title/content stored per locale (ro/en) so the storefront can
// render either without a separate translation layer.
export const LegalPage = model.define("legal_page", {
  id: model
    .id({
      prefix: "legal",
    })
    .primaryKey(),
  handle: model.text().unique(),
  title_ro: model.text().default(""),
  title_en: model.text().default(""),
  content_ro: model.text().default(""),
  content_en: model.text().default(""),
  is_published: model.boolean().default(true),
});

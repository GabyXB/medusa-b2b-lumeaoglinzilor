import { model } from "@medusajs/framework/utils";

// Single-row table: the shop's public contact details, editable from Admin.
// Kept as one record (handle = "default") instead of per-locale rows because
// only hours/intro need translating - the rest (links, address, phone, email)
// is language-independent.
//
// Named "ContactDetails" (not "ContactInfo") on purpose: MedusaService's
// runtime pluralizer (the `pluralize` npm package) treats "info" as an
// irregular/invariant noun and returns "Infos", while the framework's
// *type-level* Pluralize<> utility applies the regular "-o -> -oes" rule
// (like hero -> heroes) and infers "Infoes" - the two disagree, so
// `service.listContactInfos(...)` compiles as a typo suggesting
// `listContactInfoes` even though that method doesn't exist at runtime.
// "Details" pluralizes identically both ways, sidestepping the mismatch.
export const ContactDetails = model.define("contact_details", {
  id: model
    .id({
      prefix: "cinfo",
    })
    .primaryKey(),
  handle: model.text().unique(),
  facebook_url: model.text().default(""),
  instagram_url: model.text().default(""),
  address: model.text().default(""),
  google_maps_url: model.text().default(""),
  phone: model.text().default(""),
  email: model.text().default(""),
  hours_ro: model.text().default(""),
  hours_en: model.text().default(""),
  intro_ro: model.text().default(""),
  intro_en: model.text().default(""),
  is_published: model.boolean().default(true),
});

import { model } from "@medusajs/framework/utils";

// One row per issued invoice. `order_id` is duplicated here (besides the module
// link to `order`) so the generation step can cheaply check "does this order
// already have an invoice?" for idempotency on re-emitted `order.placed` events.
//
// Monetary fields use `bigNumber` (Medusa's money type: exact, no float rounding;
// each adds a companion `raw_*` jsonb column, handled automatically by the
// service). `*_snapshot` fields freeze issuer/billing/line data at issue time so
// a later change to env vars or the customer address never rewrites history.
export const Invoice = model.define("invoice", {
  id: model.id({ prefix: "inv" }).primaryKey(),

  order_id: model.text().unique(),
  display_id: model.number().nullable(),

  series: model.text(),
  number: model.number(),
  formatted_number: model.text(),
  issued_at: model.dateTime(),

  currency_code: model.text(),
  subtotal: model.bigNumber().default(0),
  vat_rate: model.bigNumber().default(0),
  vat_amount: model.bigNumber().default(0),
  total: model.bigNumber().default(0),

  payment_method_label: model.text().default(""),

  customer_name: model.text().default(""),
  customer_email: model.text().default(""),

  billing_snapshot: model.json().nullable(),
  issuer_snapshot: model.json().nullable(),
  lines_snapshot: model.json().nullable(),

  pdf_file_id: model.text().nullable(),
  pdf_url: model.text().nullable(),

  email_sent_at: model.dateTime().nullable(),
});

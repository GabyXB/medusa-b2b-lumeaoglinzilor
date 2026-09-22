import { model } from "@medusajs/framework/utils";

// Sequential invoice numbering, one counter per (series, year). Incremented
// atomically in the DB (see `InvoiceModuleService.allocateNumber`) so concurrent
// `order.placed` handlers can never hand out the same number. Reset per year is
// implicit: a new year has no row yet, so the first invoice starts at 1.
//
// The unique (series, year) constraint is added as a plain (non-partial)
// constraint in the migration, so `INSERT ... ON CONFLICT (series, year)` matches
// it — a model `.indexes({ unique: true })` would create a partial index
// (`WHERE deleted_at IS NULL`) that ON CONFLICT can't target without repeating
// the predicate.
export const InvoiceCounter = model.define("invoice_counter", {
  id: model.id({ prefix: "invctr" }).primaryKey(),
  series: model.text(),
  year: model.number(),
  last_seq: model.number().default(0),
});

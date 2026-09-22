# Invoicing (`invoice` module)

> **Scope note, read this first:** this module generates, numbers and stores **domestic PDF invoices** for orders. It is **not an e-Factura / ANAF SPV integration** — there is no code anywhere in this repo that talks to the Romanian tax authority's e-Factura system. A developer coming from a Romanian e-commerce background should not assume that compliance obligation is handled here. See [The e-Factura story](#the-e-factura-story-what-exists-what-doesnt-and-why) below for exactly what was tried, what shipped, and what was deliberately removed.

## What it does

On every `order.placed` event, a subscriber generates a sequentially-numbered, VAT-broken-down PDF invoice, stores it via Medusa's file module, links it to the order, and emails it to the customer as an attachment on the order-confirmation email. The whole thing is idempotent and fail-open: a PDF or email failure never blocks the sale.

Module location: `backend/src/modules/invoice/`
- `service.ts` — `InvoiceModuleService`, extends `MedusaService({ Invoice, InvoiceCounter })`, adds one custom method: `allocateNumber`.
- `models/invoice.ts` — the `Invoice` entity.
- `models/invoice-counter.ts` — the `InvoiceCounter` entity (sequence state).
- `pdf.ts` — pure PDF rendering (`pdfkit`), no I/O.
- `assets/` — embedded DejaVu Sans TTF (regular + bold), see [PDF rendering](#pdf-rendering-and-the-embedded-font).
- `migrations/Migration20260827160000.ts` — creates both tables.

Workflow: `backend/src/workflows/invoice/` (`generate-invoice.ts` step + workflow).

Config: `backend/src/lib/invoice-config.ts` — every merchant-tunable value (issuer identity, series, number format, VAT rate, payment-method label, storage sub-folder) is read from `INVOICE_*` env vars with sane defaults, so none of it requires a code change or redeploy to adjust.

## Data model

```ts
// backend/src/modules/invoice/models/invoice.ts
export const Invoice = model.define("invoice", {
  id: model.id({ prefix: "inv" }).primaryKey(),
  order_id: model.text().unique(),          // one invoice per order
  display_id: model.number().nullable(),
  series: model.text(),
  number: model.number(),
  formatted_number: model.text(),           // e.g. "FCT-2026-00042"
  issued_at: model.dateTime(),
  currency_code: model.text(),
  subtotal: model.bigNumber().default(0),   // exact money type, no float rounding
  vat_rate: model.bigNumber().default(0),
  vat_amount: model.bigNumber().default(0),
  total: model.bigNumber().default(0),
  payment_method_label: model.text().default(""),
  customer_name: model.text().default(""),
  customer_email: model.text().default(""),
  billing_snapshot: model.json().nullable(),  // frozen at issue time
  issuer_snapshot: model.json().nullable(),   // frozen at issue time
  lines_snapshot: model.json().nullable(),    // frozen at issue time
  pdf_file_id: model.text().nullable(),
  pdf_url: model.text().nullable(),
  email_sent_at: model.dateTime().nullable(),
});
```

Two design choices worth calling out for a new developer:

1. **`order_id` is duplicated on the row** even though a module link (`invoice-order.ts`) also exists between `invoice` and `order`. This is deliberate — it lets the generation step do a cheap `listInvoices({ order_id })` existence check for idempotency without a `query.graph` round-trip through the link.
2. **`*_snapshot` fields freeze issuer/billing/line data at issue time.** If `INVOICE_ISSUER_NAME` or a customer's address changes later, previously-issued invoices still render/re-download with the data that was true when they were issued — invoices are immutable historical documents, not live views.

### The order↔invoice link

```ts
// backend/src/links/invoice-order.ts
export default defineLink(
  InvoiceModule.linkable.invoice,
  OrderModule.linkable.order
);
```

One invoice per order (enforced both by the link and by the `unique()` constraint on `Invoice.order_id`).

## Sequential invoice numbering: race-free by design

Romanian invoice series must have no gaps and no duplicate numbers, even under concurrent order placement (e.g. two orders completing in the same second, or a multi-instance Railway deployment where two server processes both handle an `order.placed` event around the same time). This is solved with a single atomic SQL statement rather than a read-then-write:

```ts
// backend/src/modules/invoice/service.ts
@InjectManager()
async allocateNumber(
  series: string,
  year: number,
  @MedusaContext() sharedContext: Context = {}
): Promise<number> {
  const manager = sharedContext.manager as {
    execute: (sql: string, params?: unknown[]) => Promise<any>;
  };

  const id = `invctr_${series}_${year}`;
  const rows = await manager.execute(
    `insert into "invoice_counter" ("id", "series", "year", "last_seq", "created_at", "updated_at")
     values (?, ?, ?, 1, now(), now())
     on conflict ("series", "year")
     do update set
       "last_seq" = "invoice_counter"."last_seq" + 1,
       "updated_at" = now(),
       "deleted_at" = null
     returning "last_seq"`,
    [id, series, year]
  );

  const row = Array.isArray(rows) ? rows[0] : rows?.rows?.[0];
  return Number(row.last_seq);
}
```

Why this is race-free: `INSERT ... ON CONFLICT (series, year) DO UPDATE ... RETURNING` is a single atomic statement at the database level. Two concurrent transactions both attempting to allocate a number for `("FCT", 2026)` cannot both win the same value — PostgreSQL serializes the conflicting writes, so each caller gets a distinct, gapless-except-for-compensation sequence number. A plain "SELECT last_seq, then UPDATE last_seq+1" would have a race window between the read and the write; this statement has none.

One subtlety documented directly in the model comment (`invoice-counter.ts`): the unique `(series, year)` constraint has to be a **plain** unique constraint in the migration, not a soft-delete-aware partial index. Medusa's usual `.indexes({ unique: true })` helper on a model produces a *partial* index (`WHERE deleted_at IS NULL`), which `ON CONFLICT (series, year)` cannot target without repeating that same predicate — so the migration defines the constraint by hand instead.

Numbers can have gaps only if a later workflow step fails and the step's compensation runs — the allocated number is "burned" rather than reused. This is called out as acceptable and expected for invoice series (a burned number is normal in most invoicing regimes; a *reused* number is not).

Number formatting is template-driven, again to avoid a code change for a formatting tweak:

```ts
// backend/src/lib/invoice-config.ts
export const formatInvoiceNumber = (format: string, series: string, year: number, seq: number): string =>
  format
    .replace(/\{series\}/g, series)
    .replace(/\{year\}/g, String(year))
    .replace(/\{seq(?::(\d+))?\}/g, (_, pad) =>
      pad ? String(seq).padStart(Number(pad), "0") : String(seq)
    );
```

Default template: `"{series}-{year}-{seq:5}"` → e.g. `FCT-2026-00042`.

## PDF rendering and the embedded font

`pdf.ts` is a **pure function**: it takes a fully-prepared `InvoicePdfData` object and returns a `Buffer`, with no database or network access. This is a deliberate seam — the module comment states the intent explicitly:

> Swap this file (and `InvoiceModuleService.allocateNumber`) to move to an external e-invoicing provider without touching the workflow / subscriber / admin layers.

It uses `pdfkit` and registers two **custom embedded fonts** rather than a base PDF font:

```ts
import { font as dejaVuSans } from "./assets/dejavu-sans";
import { font as dejaVuSansBold } from "./assets/dejavu-sans-bold";

const REGULAR = "DejaVu";
const BOLD = "DejaVu-Bold";
// ...
doc.registerFont(REGULAR, dejaVuSans);
doc.registerFont(BOLD, dejaVuSansBold);
```

**Why:** PDFKit's 14 built-in "standard" PDF fonts (Helvetica, Times, etc.) do not include glyphs for Romanian diacritics — ă, â, î, ș, ț. An invoice titled "FACTURĂ" or a customer address in "București" would render with missing or wrong glyphs (typically falling back to ?, a box, or the Turkish/Latin-1 cedilla variants ş/ţ instead of the correct comma-below ș/ț). DejaVu Sans is a well-known open-licensed font with full Romanian coverage, so it's embedded directly as TypeScript source (`assets/dejavu-sans.ts`, `assets/dejavu-sans-bold.ts`) rather than fetched at runtime or loaded from a loose font file — this keeps the PDF generator fully self-contained and avoids filesystem path issues in different deployment environments (local dev vs. Railway's build output).

The invoice layout itself is a standard Romanian B2B invoice format: header (FACTURĂ + series/number + issue date), two-column issuer/customer block (with CUI/Reg. Com. for issuer, and CUI/Reg. Com./address for a B2B customer when available), a line-items table (index, description, quantity, unit price fără TVA, valoare fără TVA, TVA %, valoare TVA), then a totals block (Valoare fără TVA / TVA / TOTAL DE PLATĂ), payment method, and a footer note. It paginates (`doc.addPage()`) when the line-items table runs past the page.

Money and dates are formatted with `Intl.NumberFormat("ro-RO", { style: "currency", ... })` and `Intl.DateTimeFormat("ro-RO", ...)` respectively, with a manual fallback (`${value.toFixed(2)} ${currency}`) if the currency code isn't ISO-4217-recognized by `Intl`.

## End-to-end flow: `generate-invoice` workflow

The workflow is a thin wrapper — all the logic lives in the step, because a single step is the atomic unit of work/compensation here (there's nothing to split into multiple steps for one invoice):

```ts
// backend/src/workflows/invoice/workflows/generate-invoice.ts
export const generateInvoiceWorkflow = createWorkflow(
  "generate-invoice",
  function (input: GenerateInvoiceInput) {
    return new WorkflowResponse(generateInvoiceStep(input));
  }
);
```

The step (`backend/src/workflows/invoice/steps/generate-invoice.ts`, ~400 lines) does, in order:

1. **Idempotency check.** `invoiceService.listInvoices({ order_id })` — if an invoice already exists for this order, re-fetch its stored PDF (from `pdf_url`) and return it rather than generating a duplicate. This is what makes it safe for `order.placed` to fire more than once (event redelivery) or for the admin "Generează factură" button to be clicked on an order that already has one.
2. **Load real order totals.** Deliberately uses `orderModule.retrieveOrder(...)` (the Order Module service directly) rather than `query.graph`, with a code comment explaining why:
   > `query.graph` does NOT reliably compute per-line order totals (item subtotal/tax/total come back as 0). The Order Module service does: when the `select` lists total fields it auto-adds the tax_lines/adjustments relations and runs `formatOrder(..., { includeTotals: true })`.
3. **Load customer name** via `query.graph` on `order.customer.*` (company_name / first_name / last_name) — this data lives in the core customer module, reachable only through the relation graph.
4. **Load B2B fiscal data (CUI / Reg. Com.)** via `query.graph` on `order.company.*`, reached through the `order-company` link — **not** stored on the order itself. This step re-verifies that the linked company's employee list actually includes the order's customer before trusting the company data, as defense-in-depth against a mismatched link ever leaking one company's CUI onto another customer's invoice (the code comment notes `cart-created.ts`/`order-created.ts` already guard link creation, but this re-checks membership again at the point where the data is used).
5. **Split each line into net / VAT / gross**, either trusting Medusa's real tax lines when present, or (since this storefront currently has no tax configured in Medusa) treating stored amounts as VAT-inclusive at the single configured `INVOICE_VAT_RATE`.
6. **Render the PDF** (`renderInvoicePdf`), **store it** via the core File module (`fileModule.createFiles`), **create the `Invoice` row**, and **create the `invoice`↔`order` module link**.
7. Returns `{ invoice, pdf_base64, created }` — the base64 PDF is handed straight back to the caller (the subscriber) so it can attach it to the confirmation email without a second storage round-trip.

Compensation (workflow rollback) undoes steps 6 in reverse: dismiss the link, delete the invoice row, delete the file — all individually wrapped in `.catch()` so a rollback failure on one piece doesn't block the others.

```ts
async (compensation, { container }) => {
  if (!compensation) return;
  // ...
  await link.dismiss({ [INVOICE_MODULE]: { invoice_id: compensation.invoiceId }, [Modules.ORDER]: { order_id: compensation.order_id } }).catch(() => {});
  await invoiceService.deleteInvoices(compensation.invoiceId).catch((e) => logger.warn(...));
  await fileModule.deleteFiles(compensation.fileId).catch(() => {});
}
```

### Trigger: the `order.placed` subscriber

`backend/src/subscribers/order-placed.ts` is the real orchestration point. On `order.placed` it, in order:

1. Links the order to its company (`linkOrderToCompany` — creates the `order-company` link with the same fail-closed membership check described above; moved here from `createOrderWorkflow.hooks.orderCreated` specifically because at hook time the order isn't yet visible outside the creating transaction, while `order.placed` fires post-commit).
2. Runs `generateInvoiceWorkflow`, wrapped in try/catch — a PDF/DB failure here is logged, never thrown, so it can't block order placement.
3. Auto-creates the Colete Online courier fulfillment (`autoCreateAwb`) regardless of invoice outcome (see `fulfillment-colete-online.md`).
4. If an invoice was produced and hasn't already had its confirmation email sent (`invoice.email_sent_at` guards against double-send on event redelivery), sends the "order-confirmation" notification with the PDF as an attachment, then stamps `email_sent_at`.

Every external side effect here — PDF generation, courier AWB creation, email send — is individually try/caught so that a failure in one never cascades into the others or into the order itself failing.

## API routes

```
GET  /admin/orders/:id/invoice   → the invoice row for this order, or 404
POST /admin/orders/:id/invoice   → generate one now (idempotent — safe to call on an order that already has one)
```

`backend/src/api/admin/orders/[id]/invoice/route.ts`:

```ts
export const GET = async (req, res) => {
  const service = req.scope.resolve<InvoiceModuleService>(INVOICE_MODULE);
  const [invoice] = await service.listInvoices({ order_id: req.params.id });
  if (!invoice) {
    res.status(404).json({ message: "Nicio factură pentru această comandă." });
    return;
  }
  res.json({ invoice });
};

export const POST = async (req, res) => {
  const { result } = await generateInvoiceWorkflow(req.scope).run({ input: { order_id: req.params.id } });
  res.json({ invoice: result.invoice, created: result.created });
};
```

These back an admin order-detail widget (`order-invoice-widget.tsx`, referenced from `documentatie/37-eliminare-saga-export.md`) showing series/number, issue date, email-sent status, a "Descarcă PDF" (download PDF) button, and a "Generează factură" (generate invoice) button for manual regeneration/first-time generation.

## Configuration (env vars)

All read in `backend/src/lib/invoice-config.ts`, all optional with defaults (the defaults are explicitly test data — see warning below):

| Var | Purpose | Default |
|---|---|---|
| `INVOICE_ISSUER_NAME` | Seller legal name printed on the invoice | `Firma Test SRL` |
| `INVOICE_ISSUER_CUI` | Seller VAT/tax id | `RO12345678` |
| `INVOICE_ISSUER_REG_COM` | Seller trade registry number | `J40/1234/2020` |
| `INVOICE_ISSUER_ADDRESS` | Seller address | test address |
| `INVOICE_ISSUER_IBAN` | Seller bank IBAN | test IBAN |
| `INVOICE_ISSUER_BANK` | Seller bank name | `Banca Test` |
| `INVOICE_ISSUER_PHONE` / `INVOICE_ISSUER_EMAIL` | Seller contact info | empty |
| `INVOICE_SERIES` | Invoice number series | `FCT` |
| `INVOICE_NUMBER_FORMAT` | Template, see [numbering](#sequential-invoice-numbering-race-free-by-design) | `{series}-{year}-{seq:5}` |
| `INVOICE_VAT_RATE` | Single VAT rate applied % | `19` |
| `INVOICE_PRICES_INCLUDE_VAT` | Whether stored order totals already include VAT | `true` |
| `INVOICE_PAYMENT_METHOD_LABEL` | Text shown as payment method | `Ramburs / numerar la livrare` |
| `INVOICE_FILE_DIR` | Storage sub-folder for PDFs | `facturi` |

> **⚠️ Go-live blocker:** the `INVOICE_ISSUER_*` defaults are literally test data (`Firma Test SRL`, a placeholder CUI, etc.). The code comment in `invoice-config.ts` says this explicitly: *"the issuer data below is intentionally test data in `.env` — replace with the real company details before go-live."* Also note `INVOICE_VAT_RATE` currently reads `21` in the live `.env` per `de_vorbit_cu_contabilul.md` (the code default shown above is `19`; whichever is set in the deployment's actual `.env` wins).

## The e-Factura story: what exists, what doesn't, and why

This is worth documenting carefully because the history here is non-obvious from the code alone — a chunk of related functionality was built, tested with a real accounting system, and then deliberately removed.

**What was built and tested (task 08, referenced in `de_vorbit_cu_contabilul.md` and `documentatie/37-eliminare-saga-export.md`):** an export pipeline to **SAGA C**, a Romanian accounting package, not to ANAF directly:
- `saga-export.ts` — invoice XML export in SAGA C's format.
- `saga-articole-export.ts` / `saga-articole-csv.ts` — product-catalogue export (XML and CSV) for import into SAGA's "Articole" (items) screen.
- `judet-codes.ts` — a județ (Romanian county) code lookup table used only by the SAGA XML export.
- Admin-facing routes and a product-list widget ("Descarcă catalog SAGA") to trigger these exports.

Per `de_vorbit_cu_contabilul.md` (a working notes file addressed to the project's accountant, dated 2026-09-21), the **CSV** catalogue-export path was tested with a real import into SAGA and confirmed by re-exporting from SAGA — it worked. The XML catalogue-import path was tried and imported 0 articles; it was left in as an unverified fallback and never used.

**What actually happens with e-Factura, per an explicit decision recorded in that same file:**

> Decis (owner, 2026-09-21): **NU** se construiește integrare proprie SPV/ANAF — SAGA C are funcție nativă (Diverse → e-Factura): ia facturile deja din Ieșiri, generează XML UBL, trimite la SPV.
> ("Decided (owner, 2026-09-21): We do **not** build our own SPV/ANAF integration — SAGA C has a native function (Diverse → e-Factura) that takes invoices already in 'Ieșiri' (Outputs), generates UBL XML, and sends to SPV.")

In other words: the plan was never to submit XML to ANAF from this Medusa backend. It was to export invoice/catalogue data *into* SAGA, and let SAGA's own built-in e-Factura feature handle the actual SPV submission — SAGA already does the XML UBL generation and ANAF transmission natively once invoices are recorded in it.

**What then happened to that SAGA export code:** it was removed. `documentatie/37-eliminare-saga-export.md` ("§63 — Removal of SAGA export") records that as part of an owner-requested cleanup pass (paired with the removal of the PayU payment provider — see `docs/decisions.md`), the SAGA XML/CSV export files, their API routes, and their admin widget button were all deleted. The commit note is explicit that the PDF-invoice generation itself (this whole document) was **left untouched** — only the accounting-software export layer was removed. The removal is fully reversible from `rollback/59-eliminare-saga-export/`.

**Net effect for a developer working on this repo today:**
- There is no e-Factura/ANAF code in the repo, and there never was — SPV submission was always intended to happen inside SAGA, not inside Medusa.
- There is no SAGA export code in the repo either, as of the removal in §63 — if that capability is needed again, `rollback/59-eliminare-saga-export/` has the reversal steps and the original files.
- The open questions the accountant still needs to answer (VAT edge cases — taxare inversă, TVA la încasare, multi-rate invoices; whether SAGA stock tracking should be quantitative-value based; product classification defaults; how to fill județ/țară for EU customers) are all about **the SAGA workflow the accountant runs manually**, not about anything this codebase automates.
- `roadmap.md` §Faza 5 has more context on the broader e-Factura legal timeline (mandatory B2B from 2024, B2C from 2025) if relevant to prioritization.

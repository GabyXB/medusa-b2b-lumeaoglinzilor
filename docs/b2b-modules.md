# B2B Modules

This document covers the five custom Medusa modules that implement the B2B-specific
domain: `approval`, `company`, `quote`, `contact-info`, `legal-page`. All live under
`backend/src/modules/<name>/` and follow the standard Medusa v2 module shape
(`service.ts` + `index.ts` + `models/` + `migrations/`). They are intentionally
isolated from core Medusa modules (cart, order, customer, ...) — relationships to
core entities are expressed as **module links** in `backend/src/links/*.ts`, not
foreign keys. See `architecture.md` for the general module/link pattern and
`api-reference.md` for full request/response documentation of every endpoint
referenced here.

---

## Company

**What it does.** Represents a B2B company account and its employees. This is the
foundation the rest of the B2B surface (approvals, spending limits, quotes) is built
on top of — core Medusa has customers and customer groups, but no concept of "a
company with employees who each have a spending limit and admin flag".

**Why custom.** Core Medusa's B2B story stops at customer groups; there is no
first-party company/employee entity, no spending-limit concept, and no
admin-vs-regular-employee distinction. This module (plus its links into `customer`
and `cart`) is the actual foundation the Medusa B2B starter is built around.

### Data model

`backend/src/modules/company/models/company.ts`:

```ts
export const Company = model.define("company", {
  id: model.id({ prefix: "comp" }).primaryKey(),
  name: model.text(),
  email: model.text(),
  phone: model.text().nullable(),
  address: model.text().nullable(),
  city: model.text().nullable(),
  state: model.text().nullable(),
  zip: model.text().nullable(),
  country: model.text().nullable(),
  logo_url: model.text().nullable(),
  currency_code: model.text().nullable(),
  vat_number: model.text().nullable(),
  registration_number: model.text().nullable(),
  iban: model.text().nullable(),
  is_vat_payer: model.boolean().default(false),
  spending_limit_reset_frequency: model
    .enum(["never", "daily", "weekly", "monthly", "yearly"])
    .default("monthly"),
  employees: model.hasMany(() => Employee),
});
```

`backend/src/modules/company/models/employee.ts`:

```ts
export const Employee = model.define("employee", {
  id: model.id({ prefix: "emp" }).primaryKey(),
  spending_limit: model.bigNumber().default(0),
  is_admin: model.boolean().default(false),
  company: model.belongsTo(() => Company, { mappedBy: "employees" }),
});
```

Note the Romanian-specific fields on `Company` (`vat_number`, `registration_number`,
`iban`, `is_vat_payer`) — these were added on top of the upstream Medusa B2B starter
schema specifically to support the invoicing module (see `invoicing.md`) and local
tax rules, evidenced by the later migrations `Migration20260825145937.ts` and
`Migration20260914120000.ts`.

`employee.spending_limit` uses `model.bigNumber()` (not a plain number) — Medusa's
big-number type, needed for correct monetary arithmetic without floating-point
rounding error, same type used for prices/totals throughout core Medusa.

### Relationships (module links, not FKs)

`Company`/`Employee` connect to core Medusa entities exclusively via links in
`backend/src/links/`:

| Link file | Connects | Purpose |
|---|---|---|
| `employee-customer.ts` | `Employee` ↔ `Customer` (core) | An employee *is* a Medusa customer; the link is how the storefront resolves "which company does the logged-in customer belong to". |
| `company-customer-group.ts` | `Company` ↔ `CustomerGroup` (core) | Companies are backed by a Medusa customer group, so existing core mechanisms (group-specific pricing, promotions) apply per-company for free. |
| `company-carts.ts` | `Company` ↔ `Cart` (core) | Tags a cart as belonging to a company (see `cart-created.ts` hook below). |
| `company-approval-setting.ts` | `Company` ↔ `ApprovalSettings` (approval module) | Each company has one approval-settings record controlling whether its carts require admin/sales-manager sign-off. |

```ts
// backend/src/links/employee-customer.ts
export default defineLink(
  CompanyModule.linkable.employee,
  CustomerModule.linkable.customer
);
```

### Public service interface

`CompanyModuleService` extends `MedusaService({ Company, Employee })` with no
custom methods — it relies entirely on the CRUD methods Medusa generates
(`createCompanies`, `listCompanies`, `retrieveEmployee`, `updateEmployees`, ...).
All B2B-specific logic (linking, spending-limit checks) lives in workflows and
hooks instead, not the service itself.

### Usage flow: cart → company link → spending limit enforcement

1. **Cart creation** (`backend/src/workflows/hooks/cart-created.ts`): when a cart is
   created with `metadata.company_id` set (the storefront sets this from the logged-in
   customer's session), the hook verifies the claimed `company_id` actually matches
   the authenticated customer's real employer before creating the `company_id ↔ cart`
   link — a fail-closed check against a client-supplied field being spoofed by a
   direct API call:

   ```ts
   // backend/src/workflows/hooks/cart-created.ts (excerpt)
   const { data: [customer] } = await query.graph({
     entity: "customer",
     fields: ["employee.company_id"],
     filters: { id: customerId },
   });
   if ((customer as any)?.employee?.company_id !== claimedCompanyId) {
     return new StepResponse(undefined, null); // no link created — mismatch
   }
   await remoteLink.create({
     [COMPANY_MODULE]: { company_id: claimedCompanyId },
     [Modules.CART]: { cart_id: cartInputdata.id },
   });
   ```

2. **Cart completion** (`backend/src/workflows/hooks/validate-cart-completion.ts`)
   then reads `employee.spending_limit` and the employee's orders since the company's
   `spending_limit_reset_frequency` window, and blocks completion if the cart total
   would exceed it. The check runs inside a Postgres advisory lock keyed on the
   customer id (`pg_advisory_xact_lock(hashtext(customer_id))`) so two concurrent
   checkout attempts by the same employee can't both read a stale "spent so far"
   value and both pass.

### Known edge cases / gotchas

- **Spending-limit lock only covers the check, not the write.** The advisory lock is
  released at transaction commit, but the actual order write happens in later
  workflow steps outside the hook's control (Medusa doesn't expose an "after order
  created" hook here) — there's a narrow window between "check A passed" and "order A
  is persisted" where a concurrent check B could also pass. This is a documented,
  accepted limitation (see the in-code comment) since closing it fully would mean
  rewriting the entire `/store/carts/:id/complete` route, judged disproportionate for
  an internal spending cap rather than a payment/fraud boundary.
- **`company_id` is never trusted from the client without verification** — see the
  cart-created hook above. Any endpoint that accepts a `company_id` in a request body
  should apply the same "does this actually match the authenticated employee" check.
- Companies without an `approval_settings` record (created before the approval module
  existed, or never configured) are treated as not requiring approval — `settings?.requires_admin_approval` uses optional chaining and defaults falsy.

### API surface

- `admin/companies/` (+ `[id]/`) — CRUD, list with filters, `query-config.ts`
  controls default `fields`/`relations` for the list query.
- `store/companies/` (+ `[id]/`) — storefront-facing read/self-service endpoints
  (employee sees their own company).

Full request/response shapes: `api-reference.md`.

---

## Approval

**What it does.** Implements a two-tier (admin / sales-manager) approval workflow
that a company can require before an employee's cart can be checked out — e.g. "every
order from this company over the spending limit needs a manager's sign-off first".

**Why custom.** This is pure B2B process control with no analogue in core Medusa,
which has no concept of "this cart cannot be completed until someone else approves
it".

### Data model

Three models: `Approval`, `ApprovalSettings`, `ApprovalStatus`.

```ts
// backend/src/modules/approval/models/approval.ts
export const Approval = model.define("approval", {
  id: model.id({ prefix: "appr" }).primaryKey(),
  cart_id: model.text(),
  type: model.enum(ApprovalType),         // ADMIN | SALES_MANAGER
  status: model.enum(ApprovalStatusType), // PENDING | APPROVED | REJECTED
  created_by: model.text(),
  handled_by: model.text().nullable(),
});

// backend/src/modules/approval/models/approval-settings.ts
export const ApprovalSettings = model.define("approval_settings", {
  id: model.id({ prefix: "apprset" }).primaryKey(),
  company_id: model.text(),
  requires_admin_approval: model.boolean().default(false),
  requires_sales_manager_approval: model.boolean().default(false),
});

// backend/src/modules/approval/models/approval-status.ts
export const ApprovalStatus = model.define("approval_status", {
  id: model.id({ prefix: "apprstat" }).primaryKey(),
  cart_id: model.text(),
  status: model.enum(ApprovalStatusType),
});
```

`Approval` is one row per required sign-off on a cart (a cart can need both an admin
*and* a sales-manager approval, i.e. two `Approval` rows). `ApprovalStatus` is a
denormalized single-row-per-cart rollup: it becomes `APPROVED` only once none of the
cart's `Approval` rows are still `PENDING` — this is the field the checkout hook
actually reads, so it doesn't have to aggregate every `Approval` row itself.

Enum values (`backend/src/types/approval/module.ts`):

```ts
export enum ApprovalType { ADMIN = "admin", SALES_MANAGER = "sales_manager" }
export enum ApprovalStatusType { PENDING = "pending", APPROVED = "approved", REJECTED = "rejected" }
```

### Public service interface

`ApprovalModuleService` adds one convenience method on top of the generated CRUD:

```ts
// backend/src/modules/approval/service.ts
class ApprovalModuleService extends MedusaService({ Approval, ApprovalSettings, ApprovalStatus }) {
  async hasPendingApprovals(cartId: string) {
    const [_, count] = await this.listAndCountApprovals({
      cart_id: cartId,
      status: ApprovalStatusType.PENDING,
    });
    return count > 0;
  }
}
```

### Relationships (links)

- `cart-approvals.ts`: `Cart` (core) ↔ `Approval[]`, `deleteCascade: true`, `isList: true`
  — deleting a cart cleans up its approval rows.
- `cart-approval-status.ts`: `Cart` ↔ `ApprovalStatus` (single), `deleteCascade: true`.
- `company-approval-setting.ts`: see Company section above.

### Usage flow: enforcement at checkout

`backend/src/workflows/hooks/validate-cart-completion.ts` hooks
`completeCartWorkflow.hooks.validate` and is the single enforcement point — the
in-code comment explains *why* it has to live here and not only in the storefront UI:

```ts
// Server-side enforcement (the storefront's payment button was the only thing
// blocking checkout when a company requires approval — a direct call to
// POST /store/carts/:id/complete bypassed it entirely).
const settings = (queryCart as any).company?.approval_settings;
const requiresApproval = !!(
  settings?.requires_admin_approval || settings?.requires_sales_manager_approval
);
if (requiresApproval && queryCart.approval_status?.status !== ApprovalStatusType.APPROVED) {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cart requires approval before it can be completed");
}
```

The hook also independently checks `isPendingApproval` from `getCartApprovalStatus`
(a util in `backend/src/utils/get-cart-approval-status.ts`) as a first, earlier guard.

Approval lifecycle workflows live in `backend/src/workflows/approval/`:
`create-approvals`, `create-approval-settings`, `update-approval`,
`update-approval-settings`, each split into `steps/` + `workflows/` per the project's
convention.

### Known edge cases / gotchas

- A company with no `ApprovalSettings` row is treated as **not requiring approval**
  (optional-chained boolean checks default to falsy) — approval is opt-in per
  company, not a global default.
- `ApprovalStatus` is a derived/cached rollup, not the source of truth — if you write
  code that creates/updates `Approval` rows directly, you must also update the
  corresponding `ApprovalStatus` row, or the checkout hook will read a stale value.
  The `update-approval-statuses` step exists for this purpose.
- `type` enum only distinguishes ADMIN vs SALES_MANAGER; there's no concept of a
  specific approver — any user with the matching role can act on a pending approval.

### API surface

- `admin/approvals/` — `GET` returns all carts with pending/handled approvals
  (queries the `approval_status` entity and expands `cart.*`, `cart.approvals.*`,
  `cart.company.approval_settings.*`); `[id]/` for approve/reject actions.
- `store/approvals/` (+ `[id]/`) — storefront-facing: an employee (with the right
  role) viewing/creating approvals for their own company's carts.

---

## Quote

**What it does.** A negotiation/RFQ (request-for-quote) flow: a customer requests a
quote, the merchant can adjust it (backed by a Medusa draft order + order-edit),
messages go back and forth, and either side can accept/reject.

**Why custom.** Core Medusa has draft orders and order edits as primitives, but no
concept of a negotiable quote tied to a conversation thread and a customer-facing
accept/reject flow — this module is the B2B layer built on top of those primitives.

### Data model

```ts
// backend/src/modules/quote/models/quote.ts
export const Quote = model.define("quote", {
  id: model.id({ prefix: "quo" }).primaryKey(),
  status: model.enum([
    "pending_merchant", "pending_customer", "accepted",
    "customer_rejected", "merchant_rejected",
  ]).default("pending_merchant"),
  customer_id: model.text(),
  draft_order_id: model.text(),
  order_change_id: model.text(),
  cart_id: model.text(),
  messages: model.hasMany(() => Message),
});

// backend/src/modules/quote/models/message.ts
export const Message = model.define("message", {
  id: model.id({ prefix: "mess" }).primaryKey(),
  text: model.text(),
  item_id: model.text().nullable(),   // optional: message scoped to one line item
  admin_id: model.text().nullable(),
  customer_id: model.text().nullable(),
  quote: model.belongsTo(() => Quote, { mappedBy: "messages" }),
});
```

`Quote.draft_order_id` and `order_change_id` point at core Medusa's draft-order and
order-edit primitives — the quote itself doesn't duplicate line items or pricing, it
rides on top of Medusa's existing order-edit machinery.

`QuoteModuleService` is plain generated CRUD (`MedusaService({ Quote, Message })`),
no custom methods — like `company`, the domain logic lives entirely in workflows.

### Usage flow: customer accepts a quote

`backend/src/workflows/quote/workflows/customer-accept-quote.ts` — a representative
example of how this project composes core Medusa workflows (`confirmOrderEditRequestWorkflow`)
with project-specific ones:

```ts
export const customerAcceptQuoteWorkflow = createWorkflow(
  "customer-accept-quote",
  function (input: { quote_id: string; customer_id: string }) {
    const quote = useRemoteQueryStep({
      entry_point: "quote",
      fields: ["id", "draft_order_id", "status"],
      variables: { id: input.quote_id },
      list: false,
      throw_if_key_not_found: true,
    });

    validateQuoteAcceptanceStep({ quote }); // e.g. reject if already accepted/rejected

    updateQuotesWorkflow.runAsStep({ input: [{ id: input.quote_id, status: "accepted" }] });

    // Commits the staged draft-order changes — core Medusa order-edit workflow
    confirmOrderEditRequestWorkflow.runAsStep({
      input: { order_id: quote.draft_order_id, confirmed_by: input.customer_id },
    });

    // Converts the draft order into a real, pending order
    updateOrderWorkflow.runAsStep({
      input: { id: quote.draft_order_id, is_draft_order: false, status: OrderStatus.PENDING },
    });
  }
);
```

The symmetric workflows — `merchant-send-quote`, `merchant-reject-quote`,
`customer-reject-quote`, `create-request-for-quote`, `create-quote-message` — live in
the same `backend/src/workflows/quote/workflows/` folder.

### Known edge cases / gotchas

- Status is a plain string enum with no state-machine enforcement inside the model
  itself — `validateQuoteAcceptanceStep`/`validateQuoteRejectionStep` are what
  actually prevent illegal transitions (e.g. accepting an already-rejected quote);
  any new mutation path must call through these steps rather than updating `status`
  directly.
- A quote's draft order can be edited by the merchant multiple times before the
  customer responds — `order_change_id` tracks the *current* pending edit, so a new
  merchant revision needs to correctly supersede the previous `order_change_id`.

### API surface

- `admin/quotes/` (+ `[id]/`) — merchant-side: list, send/reject, respond to messages.
- `store/quotes/` (+ `[id]/`) — customer-side: request, accept/reject, message thread.

---

## Contact Info

**What it does.** A single-row table holding the shop's public contact details
(social links, address, phone, email, opening hours, intro text), editable from
Admin and rendered on the storefront's contact page.

```ts
// backend/src/modules/contact-info/models/contact-info.ts
export const ContactDetails = model.define("contact_details", {
  id: model.id({ prefix: "cinfo" }).primaryKey(),
  handle: model.text().unique(),       // "default" — single row by convention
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
```

Bilingual fields (`hours_ro`/`hours_en`, `intro_ro`/`intro_en`) are stored directly on
the row rather than through a separate translation layer, since only those two fields
need it.

**Gotcha worth flagging for any new developer:** the model class is named
`ContactDetails`, not `ContactInfo`, **on purpose**. Medusa's `MedusaService` factory
generates CRUD method names by pluralizing the model name at runtime using the
`pluralize` npm package, but the framework's *type-level* `Pluralize<>` utility (used
for TypeScript autocomplete/type-checking) uses a different rule for words ending in
"o". For "Info" specifically:
- runtime `pluralize("Info")` → `"Infos"` (treats "info" as an irregular/invariant-ish noun)
- type-level `Pluralize<"Info">` → `"Infoes"` (applies the regular "-o → -oes" rule, like hero → heroes)

The two disagree, so a method named after `ContactInfo` would compile fine as
`service.listContactInfoes(...)` (satisfying the type checker) but throw at runtime
with `TypeError: service.listContactInfoes is not a function`, because the real
generated method is `listContactInfos`. This was hit and root-caused during
development (see the in-code comment in `models/contact-info.ts`) — renaming the
model to `ContactDetails` sidesteps the mismatch entirely, since "Details" pluralizes
identically both ways. **Takeaway for any future module:** avoid model names ending
in a vowel where runtime pluralization and TypeScript's type-level pluralization can
diverge — verify the actual generated method name at runtime (e.g. via a REPL or
integration test) rather than trusting `tsc`.

### API surface

- `admin/contact-info/` — `GET`/update the single row.
- `store/contact-info/` — public read (published state only).

---

## Legal Page

**What it does.** Stores bilingual (RO/EN) legal documents (terms of service, GDPR
notice, etc.), one row per document, editable from Admin.

```ts
// backend/src/modules/legal-page/models/legal-page.ts
export const LegalPage = model.define("legal_page", {
  id: model.id({ prefix: "legal" }).primaryKey(),
  handle: model.text().unique(),       // e.g. "terms" | "gdpr"
  title_ro: model.text().default(""),
  title_en: model.text().default(""),
  content_ro: model.text().default(""),
  content_en: model.text().default(""),
  is_published: model.boolean().default(true),
});
```

Unlike `contact-info`, this is a multi-row table keyed on `handle` — new legal
documents can be added without a schema change, just a new row with a new handle.
`LegalPageModuleService` is plain generated CRUD, no custom methods.

### API surface

- `admin/legal-pages/` (+ `[handle]/`) — CRUD by handle.
- `store/legal-pages/` — public read of published pages.

---

## Cross-references

- Company/employee/spending-limit enforcement mechanics: `architecture.md` (hooks
  overview) and the security comments quoted above, directly from
  `validate-cart-completion.ts` and `cart-created.ts`.
- Full request/response payloads for every route mentioned: `api-reference.md`.
- Workflow catalogue and step-by-step breakdown: `workflows.md`.

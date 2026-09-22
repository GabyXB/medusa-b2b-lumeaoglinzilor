# API Reference — Custom Routes

This document covers **only the custom routes added by this project** on top of core
Medusa v2 (company/employee/approval/quote/contact-info/legal-page/fx-rate/colete-online/
free-shipping/search extensions, plus a handful of admin `customers`/`orders` extension
routes and the Railway-specific `key-exchange` route). Default Medusa CRUD (e.g.
`GET /admin/products`, `POST /store/carts`) is not repeated here — see the
[Medusa API reference](https://docs.medusajs.com/api/admin) for that.

All route definitions live in `backend/src/api/{admin,store}/<domain>/`, each with
`route.ts` (handlers), `middlewares.ts` (auth + validation wiring), `validators.ts` (Zod
schemas), and sometimes `query-config.ts` (which fields/relations a list/retrieve
endpoint is allowed to return). Every code excerpt below is copied from those files.

A companion machine-readable spec is at [`openapi.yaml`](./openapi.yaml).

## Authentication conventions

Two global rules apply before any route-specific middleware runs:

```ts
// backend/src/api/admin/middlewares.ts
export const adminMiddlewares: MiddlewareRoute[] = [
  { matcher: "/admin/*", middlewares: [ensureTokenNotRevoked()] },
  ...
];

// backend/src/api/store/middlewares.ts
export const storeMiddlewares: MiddlewareRoute[] = [
  { matcher: "/store/*", middlewares: [ensureCustomerTokenNotRevoked()] },
  ...
];
```

So every `/admin/*` and `/store/*` request is first checked against a revocation list
(logout / password-reset / account-deletion invalidates existing JWTs) before Medusa's own
`authenticate()` middleware runs per-route. Two auth actor types are used throughout:

- `authenticate("user", ["session", "bearer"])` — Medusa **admin user** (staff), session
  cookie or bearer JWT. Medusa v2 core has no per-user RBAC; any admin user has full
  access (see `docs/decisions.md`).
- `authenticate("customer", ["session", "bearer"])` — **storefront customer**. Several
  store routes add a second, object-level authorization layer on top of this (see
  "Object-level authorization" below) because Medusa's `authenticate()` only proves *who*
  you are, not that you own the specific company/cart/quote/approval in the URL.

A few routes are intentionally public (no `authenticate()` at all): `GET /store/search`,
`GET /store/legal-pages/:handle`, `GET /store/contact-info`, `GET /store/campaigns/active`,
`GET /store/colete-online/counties`, `GET /store/colete-online/cities`, `GET /key-exchange`.

### Object-level authorization

Several custom middlewares exist purely to stop an authenticated customer from acting on
another company's/customer's data (IDOR protection) — these are project-specific, not
stock Medusa:

| Middleware | File | Enforces |
|---|---|---|
| `ensureCompanyAccess({ requireAdmin?, allowBootstrap? })` | `src/api/middlewares/ensure-role.ts` | Customer belongs to the `:id` company in the URL; `requireAdmin` additionally requires `employee.is_admin` |
| `ensureCompanyAdmin()` | same | Customer is an admin employee of *some* company (used for `/store/approvals`) |
| `ensureApprovalCompanyAccess()` | same | The approval's cart belongs to the customer's company |
| `ensureQuoteOwner()` | `src/api/middlewares/ensure-quote-owner.ts` | The `:id` quote's cart/customer belongs to the authenticated customer |

Example — deleting an employee used to be exploitable before this was added:

```ts
// backend/src/api/store/companies/middlewares.ts
{
  // Task 32 (IDOR, P0): lipsea complet — orice client autentificat putea
  // sterge angajatul oricarei firme straine (doar `authenticate()` global se
  // aplica). Combinat cu `allowBootstrap` de mai sus, permitea preluarea unei
  // firme straine (sterge toti angajatii -> firma ajunge la 0 -> te adaugi
  // admin). Acum verifica explicit ca actorul e admin al firmei `:id`.
  method: ["DELETE"],
  matcher: "/store/companies/:id/employees/:employee_id",
  middlewares: [ensureCompanyAccess({ requireAdmin: true })],
},
```

### Error shape

Custom routes mostly return Medusa's default error envelope (thrown `MedusaError` →
`{ message, type, code }` via the framework's error handler) or, for validated-body
failures, a route-specific `{ message, code: "INVALID_DATA" }` shape. Some routes
deliberately return a **generic** message instead of the underlying error to avoid leaking
internals to an unauthenticated caller (flagged inline below where seen — see
`securitate/` §6.7 referenced in code comments).

---

## Approvals

Cart approvals for B2B purchases that exceed a spending limit or require sign-off. Full
domain writeup: [`b2b-modules.md`](./b2b-modules.md#approval).

### `GET /admin/approvals`

Auth: admin user. Query (`AdminGetApprovals`, Zod): standard list params (`limit`,
`offset`, `order`) + `status` (string | string[] | operator map).

```
GET /admin/approvals?status=pending&limit=20
```

Handler resolves every `approval_status` matching the filter and returns the parent carts:

```ts
// backend/src/api/admin/approvals/route.ts
const { data: approvalStatuses, metadata } = await query.graph({
  entity: "approval_status",
  ...req.queryConfig,
  fields: [
    "cart.*", "cart.approvals.*", "cart.approval_status.*",
    "cart.company.approval_settings.*", "cart.company.*",
    "cart.items.*", "cart.completed_at",
  ],
  filters: { ...filters },
});
```

Response `200`:
```json
{ "carts_with_approvals": [ { "id": "cart_01...", "approvals": [...], "company": {...}, "items": [...] } ], "count": 3, "offset": 0, "limit": 20 }
```

### `POST /admin/approvals/:id`

Auth: admin user. Body (`AdminUpdateApproval`): `{ "status": string }` (e.g.
`"approved"` / `"rejected"`, see `ApprovalStatusType`). Runs `updateApprovalsWorkflow`
with `handled_by` set to the acting admin's `user_id`.

```
POST /admin/approvals/appr_01HXYZ
{ "status": "approved" }
```

Response `200`: `{ "approval": { "id": "appr_01HXYZ", "status": "approved", "handled_by": "user_01...", ... } }`
Response `400` (workflow error, e.g. already handled): `{ "message": "...", "code": "INVALID_DATA" }`

### `GET /store/approvals`

Auth: customer + `ensureCompanyAdmin()`. Same query shape as the admin route plus `type`
(`ApprovalType.ADMIN` etc). Resolves the caller's own company from
`customer.employee.company.id`, then only returns **admin-type** approvals for that
company's carts — a company admin cannot see another company's approvals.

Response `200`: `{ "carts_with_approvals": [...], "count": N }` (empty arrays if the
customer has no company or no pending approvals).

### `POST /store/approvals/:id`

Auth: customer + `ensureCompanyAdmin()` + `ensureApprovalCompanyAccess()` +
`ensureApprovalType` (inline middleware — 404 if the approval doesn't exist, 403 if it's
not an `ADMIN`-type approval, since sales-manager approvals are handled elsewhere). Body:
`{ "status": string }`. Same workflow as the admin variant, `handled_by` = the customer id.

### `POST /store/carts/:id/approvals`

Auth: customer. Creates a `PENDING` approval on the cart. The handler manually re-derives
and compares `customer.employee.company.id` against `cart.company.id` before calling the
workflow — this is the object-level check for this specific route (not a shared
middleware):

```ts
// backend/src/api/store/carts/[id]/approvals/route.ts
if (!cart || !actorCompanyId || cartCompanyId !== actorCompanyId) {
  return res.status(403).json({ message: "Forbidden" });
}
const { result: approvals, errors } = await createApprovalsWorkflow.run({
  input: { created_by: customer_id, cart_id: cartId, status: ApprovalStatusType.PENDING },
  container: req.scope, throwOnError: false,
});
```

---

## Companies & Employees

Full domain writeup: [`b2b-modules.md`](./b2b-modules.md#company).

### Admin

| Method | Path | Auth | Body / Query |
|---|---|---|---|
| GET | `/admin/companies` | admin | `AdminGetCompanyParams` (select params) |
| POST | `/admin/companies` | admin | `AdminCreateCompany` |
| GET | `/admin/companies/:id` | admin | — |
| POST | `/admin/companies/:id` | admin | `AdminUpdateCompany` |
| GET | `/admin/companies/:id/employees` | admin | `AdminGetEmployeeParams` |
| POST | `/admin/companies/:id/employees` | admin | `AdminCreateEmployee` |
| GET | `/admin/companies/:id/employees/:employee_id` | admin | — |
| POST | `/admin/companies/:id/employees/:employee_id` | admin | `AdminUpdateEmployee` |
| POST | `/admin/companies/:id/approval-settings` | admin | `AdminUpdateApprovalSettings` |
| GET | `/admin/companies/:id/customer-group` | admin | — |
| POST/DELETE | `/admin/companies/:id/customer-group/:customerGroupId` | admin | — |

`AdminCreateCompany` (Zod, `.strict()` — unknown fields are rejected):
```ts
{
  name: string; email: string; currency_code: string;
  phone?: string; address?: string; city?: string; state?: string; zip?: string; country?: string;
  logo_url?: string;              // validated as an http(s) URL, see src/api/utils/safe-url.ts
  vat_number?: string | null; registration_number?: string | null;
  iban?: string | null; is_vat_payer?: boolean | null;
}
```

`AdminCreateEmployee` / `AdminUpdateEmployee`:
```ts
{
  customer_id: string;            // create only
  spending_limit?: number;
  raw_spending_limit?: { value?: number; precision?: number };
  is_admin?: boolean;
}
```

Example:
```
POST /admin/companies
{ "name": "Acme SRL", "email": "office@acme.ro", "currency_code": "ron", "vat_number": "RO12345678" }
```
`200`: `{ "company": { "id": "comp_01...", "name": "Acme SRL", ... } }` (fields per
`adminCompanyQueryConfig.retrieve`).
`400` (unknown field / wrong type, from `validateAndTransformBody`): Medusa's standard
Zod validation error body.

### Store

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/store/companies` | customer | list |
| POST | `/store/companies` | customer | `StoreCreateCompany` (includes `spending_limit_reset_frequency`) |
| GET | `/store/companies/:id` | customer + `ensureCompanyAccess()` | must belong to the company |
| POST | `/store/companies/:id` | customer + `ensureCompanyAccess({requireAdmin:true})` | |
| GET | `/store/companies/:id/employees` | customer + `ensureCompanyAccess()` | |
| POST | `/store/companies/:id/employees` | customer + `ensureCompanyAccess({requireAdmin:true, allowBootstrap:true})` | `allowBootstrap` lets the *first* employee join a freshly created, admin-less company |
| GET/POST | `/store/companies/:id/employees/:employee_id` | customer + `ensureCompanyAccess()` (POST requires admin) | |
| DELETE | `/store/companies/:id/employees/:employee_id` | customer + `ensureCompanyAccess({requireAdmin:true})` | see IDOR fix above |
| POST | `/store/companies/:id/approval-settings` | customer + `ensureCompanyAccess({requireAdmin:true})` | `{ requires_admin_approval: boolean }` |

`StoreCreateCompany` adds one field over the admin variant:
```ts
spending_limit_reset_frequency?: "never" | "daily" | "weekly" | "monthly" | "yearly" | null;
```

### `GET /admin/customers/:id/company`

Auth: admin (global `/admin/*` auth). Convenience lookup used by the Admin "customer
account" widget — walks `customer → employee → company`:
```ts
const { data } = await query.graph({
  entity: "customer",
  fields: ["id", "employee.id", "employee.company.*"],
  filters: { id },
});
res.json({ company: customer.employee?.company ?? null });
```
`200`: `{ "company": { ... } | null }`. `404` if the customer id doesn't resolve at all.

---

## Quotes

B2B quote/negotiation flow (a customer's cart → sales negotiates line-item prices via
messages → customer accepts/rejects → becomes a draft/real order). Full writeup:
[`b2b-modules.md`](./b2b-modules.md#quote).

### Admin

| Method | Path | Body |
|---|---|---|
| GET | `/admin/quotes` | `AdminGetQuoteParams` (`q`, `id`, `draft_order_id`, `status`, `created_at`, `updated_at` — all support Medusa operator maps) |
| GET | `/admin/quotes/:id` | — |
| POST | `/admin/quotes/:id/send` | `{}` (empty body, just a status transition) |
| POST | `/admin/quotes/:id/reject` | `{}` |
| POST | `/admin/quotes/:id/messages` | `{ text: string; item_id?: string \| null }` |

### Store

| Method | Path | Auth | Body |
|---|---|---|---|
| GET | `/store/quotes` | customer | `GetQuoteParams` |
| POST | `/store/quotes` | customer | `{ cart_id: string }` — turns an existing cart into a quote request |
| GET | `/store/quotes/:id` | customer + `ensureQuoteOwner()` | — |
| POST | `/store/quotes/:id/accept` | customer + `ensureQuoteOwner()` | `{}` |
| POST | `/store/quotes/:id/reject` | customer + `ensureQuoteOwner()` | `{}` |
| GET | `/store/quotes/:id/preview` | customer + `ensureQuoteOwner()` | — (renders the would-be order without committing) |
| POST | `/store/quotes/:id/messages` | customer + `ensureQuoteOwner()` | `{ text: string; item_id?: string \| null }` |

As the code comment in `store/quotes/middlewares.ts` notes, this route file is where a
prior gap was closed:
```ts
// Autorizare obiect (securitate §5.4 / Faza 3.1): oferta din `:id` trebuie să
// aparțină clientului autentificat. `GET /store/quotes/:id` scopa deja inline,
// dar accept/reject/messages/preview NU — de aici `ensureQuoteOwner()` pe fiecare.
```

Example:
```
POST /store/quotes/quo_01ABC/messages
{ "text": "Puteți face preț mai bun la 500 buc?", "item_id": "item_01XYZ" }
```
`200`: `{ "quote": { "id": "quo_01ABC", "messages": [...], ... } }` (fields per
`retrieveQuoteTransformQueryConfig`).

---

## Contact Info

Single-record site contact details (social links, address, hours, intro text), editable
in the Admin, read publicly by the storefront. Full writeup:
[`b2b-modules.md`](./b2b-modules.md#contact-info).

### `GET /admin/contact-info`

Auth: admin. Returns the single `contact_details` row (handle = `CONTACT_INFO_HANDLE`).
If it doesn't exist yet, **creates it with defaults** via `upsertContactInfoWorkflow` so
the Admin form is never blank/404:
```ts
if (contact_info) { res.json({ contact_info }); return; }
const { result } = await upsertContactInfoWorkflow(req.scope).run({ input: {} });
res.json({ contact_info: result });
```

### `POST /admin/contact-info`

Auth: admin. Body (`AdminUpdateContactInfo`, all optional):
```ts
{ facebook_url?, instagram_url?, address?, google_maps_url?, phone?, email?,
  hours_ro?, hours_en?, intro_ro?, intro_en?, is_published?: boolean }
```
Runs the same upsert workflow with the submitted fields.

### `GET /store/contact-info`

Public, no auth. Returns only the published record, a narrower field list (no
`id`/`is_published`):
```json
{ "contact_info": { "facebook_url": "...", "address": "...", "phone": "...", "hours_ro": "...", "updated_at": "..." } }
```
`404` if unpublished/missing: `{ "message": "Contact info not found" }`.

---

## Legal Pages

Static CMS-style ToS/privacy/etc. pages, bilingual (RO/EN), one row per `handle`.

### Admin

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/legal-pages` | list, sorted by `handle` |
| GET | `/admin/legal-pages/:handle` | 404 if unknown handle |
| POST | `/admin/legal-pages/:handle` | upsert via `upsertLegalPageWorkflow`, body below |

`AdminUpdateLegalPage`: `{ title_ro?, title_en?, content_ro?, content_en?, is_published?: boolean }`

### `GET /store/legal-pages/:handle`

Public. Only returns the page if `is_published: true`, else `404 { "message": "Legal page not found" }`.

---

## FX Rate

BNR-backed currency conversion helper consumed by the Admin product pricing UI. Full
writeup: [`fx-rate.md`](./fx-rate.md).

### `GET /admin/fx-rate/convert`

Auth: admin. Query (`AdminFxRateConvert`): `from` (one of `AUTO_PRICE_CURRENCIES`,
currently `ron`/`eur`/`usd`), `amount` (coerced positive number).

```
GET /admin/fx-rate/convert?from=ron&amount=123.45
```
```ts
const entries = await Promise.all(
  AUTO_PRICE_CURRENCIES.map(async (to) => [to, await fxRate.convert(amount, from, to)] as const)
);
res.json({ from, amount, results: Object.fromEntries(entries) });
```
`200`: `{ "from": "ron", "amount": 123.45, "results": { "ron": 123.45, "eur": 24.87, "usd": 26.91 } }`
`400` (bad query, e.g. unsupported currency): `{ "message": "Parametri invalizi pentru conversie", "errors": {...} }`
`502` (BNR feed unreachable — **error detail intentionally not leaked to the client**):
```ts
res.status(502).json({ message: "Curs BNR indisponibil. Încearcă din nou mai târziu." });
```

---

## Colete Online (fulfillment)

Full writeup: [`fulfillment-colete-online.md`](./fulfillment-colete-online.md).

### `GET /store/colete-online/counties`

Public, no auth, no external call — serves a static list from
`backend/src/lib/romanian-counties.ts`. `200`: `{ "counties": [...] }`.

### `GET /store/colete-online/cities`

Public. Query: `county` (min 1 char), `q` (min 2 chars, search term). Proxies to the
Colete Online API's city search, **cached in Medusa's cache module for 24h** per
`county+q` key (county/city data changes rarely):
```ts
const CACHE_TTL_SECONDS = 60 * 60 * 24;
const cacheKey = `colete-online:cities:${county}:${q}`.toLowerCase();
```
On upstream failure, the raw error is logged but not returned to the client:
```ts
// Rută publică — nu expune textul erorii de la API-ul extern (securitate §6.7).
throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE,
  "Serviciul de localități este temporar indisponibil. Încearcă din nou.");
```
`200`: `{ "cities": [...] }`. `500` (via `MedusaError`): generic unavailable message.

---

## Free Shipping

Storefront "add N more RON for free shipping" nudge.

### `GET /store/free-shipping/prices`

Auth: customer, but `allowUnauthenticated: true` — works for guest carts too. Query:
`cart_id` (required) + list params (default limit 20).

Object-level check: if the cart *is* claimed by a customer, only that customer may query
it (prevents leaking another customer's cart `item_total` via free-shipping price lookup):
```ts
if (cart.customer_id && cart.customer_id !== actorCustomerId) {
  return res.status(403).json({ prices: [] });
}
```
`200`: `{ "prices": [ { "shipping_option_id": "so_01...", "amount": 0, ... } ] }` — only
prices that are zero-amount and rule-scoped on `item_total` for the cart's currency.

---

## Search

### `GET /store/search`

Public. Query: `q` (required, empty returns an empty result set), `limit` (1–100,
default 12), `offset` (0–10000, default 0). Tries the Meilisearch-backed `search` module
first; **falls back to a Postgres `ILIKE` scan** if the module isn't registered
(`MEILISEARCH_HOST`/`MEILISEARCH_API_KEY` unset) or Meilisearch errors at request time:
```ts
if (service?.isEnabled()) {
  try { return res.json(await service.search(q, { limit, offset })); }
  catch (e) { logger.error(...); /* falls through to Postgres */ }
}
// fallback: query.graph({ entity: "product", filters: { title: { $ilike: `%${q}%` } }, ... })
```
`200`: `{ "query": "oglinda", "hits": [ { "id", "handle", "title", "thumbnail", ... } ], "estimatedTotalHits": N, "limit": 12, "offset": 0 }`

---

## Order extensions

### `GET /admin/orders/:id/invoice`

Auth: admin. Returns the invoice row for the order, `404` if none generated yet.

### `POST /admin/orders/:id/invoice`

Auth: admin. Idempotent — generates one via `generateInvoiceWorkflow` if missing, returns
the existing one otherwise:
```ts
const { result } = await generateInvoiceWorkflow(req.scope).run({ input: { order_id: req.params.id } });
res.json({ invoice: result.invoice, created: result.created });
```
See [`invoicing.md`](./invoicing.md).

### `GET /store/orders/:id/shipping-info`

Auth: customer. Combines the order's own invoice (if any) and its Colete Online AWB
tracking state into one response for the storefront order-detail page. Ownership is
enforced without revealing existence to non-owners:
```ts
if (!order || (customer_id && order.customer_id !== customer_id)) {
  res.status(404).json({ message: "Comanda nu a fost găsită." }); // don't disclose whether the order exists
  return;
}
```
`200`:
```json
{
  "invoice": { "formatted_number": "FF-2026-000123", "issued_at": "...", "pdf_url": "..." } ,
  "awb": { "number": "1234567890", "courier": "Fan Courier", "tracking_url": "...", "status": "in_transit", "delivered_at": null, "history": [ { "date": "...", "code": 1, "text": "...", "details": "..." } ] }
}
```
(either key can be `null` if no invoice/AWB exists yet.)

### `GET /store/campaigns/active`

Public. Returns the currently-active promotional campaign (`starts_at <= now <=
ends_at`), or `null`:
```ts
filters: { starts_at: { $lte: now }, ends_at: { $gte: now } }
res.json({ campaign: campaigns[0] ?? null })
```

---

## Customer account (admin & store extensions)

Admin "customer account" widget actions — Medusa core has no admin UI for these:

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/admin/customers/:id/set-password` | `{ password: string }` (project password policy: min 8 chars + a digit, `src/lib/password-policy.ts`) | Creates an `emailpass` provider identity first if the customer only has Google auth; hashes with `scrypt-kdf` |
| POST | `/admin/customers/:id/change-email` | `{ email: string }` (normalized to lowercase/trimmed) | Rejects if another customer already has that email; also re-points the `emailpass` provider identity and syncs the email into any linked Google identity metadata; fires a reset-password token afterwards |
| POST | `/admin/customers/:id/send-reset-password` | `{}` | Ensures an `emailpass` identity exists (for Google-only accounts) then fires Medusa's standard reset-password workflow |

Store-side account routes:

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/store/customers/me/verification-status` | customer | `{ verified: boolean }` — true if no verification was ever required (grandfathered pre-feature accounts) or at least one verification has `verified_at` set |
| DELETE | `/store/customers/me` | customer | GDPR art. 17 self-service account deletion. Body `{ password: string }` — re-authenticates via the `emailpass` provider before running `deleteCustomerAccountWorkflow` (anonymizes customer + addresses, revokes tokens, deletes auth identity, deletes the company if the customer was its sole/founding admin, sends a confirmation email) |
| POST | `/store/customers/google-link` | customer, `authenticate(..., { allowUnregistered: true })` | Called right after a Google OAuth callback. Links the Google identity to an existing customer with the same email, or creates a new customer; also ensures an `emailpass` identity exists so Admin password tools keep working for Google users |

`POST /store/customers/google-link` response: `{ "customer_id": "cus_01...", "created": bool, "linked": bool }`.

See [`auth-and-notifications.md`](./auth-and-notifications.md) for the broader auth picture.

---

## Key Exchange

### `GET /key-exchange`

Public, unauthenticated. Railway-specific glue: lets the storefront fetch the store's
publishable API key at boot instead of requiring it to be configured out-of-band (see
root `README.md`). Picks, in order: an API key literally titled "Default Publishable API
Key", else "Webshop", else the first key of type `publishable`.
```ts
res.json({ publishableApiKey: defaultApiKey.token });
```
`200`: `{ "publishableApiKey": "pk_..." }` or `{}` if none exist. `500` on internal
failure — deliberately generic, the real error is logged server-side only:
```ts
// Rută publică neautentificată — nu returna `error.message` brut (securitate §6.7, bug B3).
res.status(500).json({ message: "Internal server error" });
```

---

## Summary table

| Domain | Admin routes | Store routes | Public |
|---|---|---|---|
| Approvals | 2 | 2 | — |
| Companies/Employees | 10 | 9 | — |
| Quotes | 5 | 7 | — |
| Contact Info | 2 | — | 1 |
| Legal Pages | 3 | — | 1 |
| FX Rate | 1 | — | — |
| Colete Online | — | — | 2 |
| Free Shipping | — | 1 (guest-allowed) | — |
| Search | — | — | 1 |
| Orders (extension) | 2 | 1 | 1 (campaigns) |
| Customer account (extension) | 3 | 3 | — |
| Key Exchange | — | — | 1 |

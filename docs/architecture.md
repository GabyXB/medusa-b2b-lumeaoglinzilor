# Architecture

This document is the map for a developer joining the project. It explains how the two
services are split, how the custom backend modules are wired together, and where to look
for each piece of behavior. It intentionally does **not** repeat what's already in the root
`README.md` (Railway deployment specifics) or `CLAUDE.md` (repository conventions) — read
those too.

## 1. The two services

The repo is a Railway-ready distribution of the Medusa B2B Starter, restructured into two
**independent** services that share a git repo but nothing else at runtime:

| | `backend/` | `storefront/` |
|---|---|---|
| Framework | Medusa 2.17.2 (server + Admin dashboard) | Next.js 15.5 (App Router) |
| Package manager | pnpm 10, own `package.json` + lockfile | pnpm 10, own `package.json` + lockfile |
| Dev port | `9000` (API + Admin UI) | `8000` |
| Talks to the other service via | — | HTTP, using the Medusa JS SDK / raw `fetch` |

There is **no root `package.json`**. Every command (`pnpm install`, `pnpm dev`, `pnpm build`,
tests) is run from inside `backend/` or `storefront/` separately. This is a deliberate
consequence of deploying each as its own Railway service with its own build — see
`docs/decisions.md` if you're wondering why they weren't merged into a monorepo tool
(Turborepo/Nx). Both `backend/` and `storefront/` keep their folder names to match the
existing Railway template configuration; don't restructure/move them (see project root
`CLAUDE.md`).

Startup order matters in dev and in production: the storefront's `pnpm dev`/`pnpm start`
scripts run through `await-backend` (from the shared `medusajs-launch-utils` package)
before starting Next.js, so the storefront waits for the backend/DB to be reachable rather
than crash-looping on a cold Railway deploy.

## 2. Backend: module pattern

Medusa v2 organizes business logic into **modules** — each one a self-contained unit with
its own data model, its own service class, and (critically) no direct SQL/ORM access to any
other module's tables. This project's custom modules all follow the same physical shape:

```
backend/src/modules/<name>/
  index.ts       # exports a Medusa module definition (name constant + service registration)
  service.ts     # the module's service class — the only way other code touches this module's data
  models/        # MikroORM entity definitions (when the module owns persisted data)
  migrations/    # MikroORM migrations for those models
```

A minimal module registration (`index.ts`) looks like this (pattern shared by every custom
module — this example is `contact-info`):

```ts
import { Module } from "@medusajs/framework/utils";
import ContactInfoModuleService from "./service";

export const CONTACT_INFO_MODULE = "contact_info";

export default Module(CONTACT_INFO_MODULE, {
  service: ContactInfoModuleService,
});
```

Each module is registered once in `backend/medusa-config.ts`, under the top-level `modules`
key:

```ts
modules: {
  [COMPANY_MODULE]: { resolve: "./modules/company" },
  [QUOTE_MODULE]: { resolve: "./modules/quote" },
  [APPROVAL_MODULE]: { resolve: "./modules/approval" },
  [LEGAL_PAGE_MODULE]: { resolve: "./modules/legal-page" },
  [CONTACT_INFO_MODULE]: { resolve: "./modules/contact-info" },
  [INVOICE_MODULE]: { resolve: "./modules/invoice" },
  [FX_RATE_MODULE]: { resolve: "./modules/fx-rate" },
  ...(process.env.MEILISEARCH_HOST && process.env.MEILISEARCH_API_KEY
    ? { [SEARCH_MODULE]: { resolve: "./modules/search" } }
    : {}),
  // ...core Medusa modules (file, auth, fulfillment, payment, notification, event bus, cache, workflow engine)
}
```

Note the conditional registration pattern used for `search`: the module is only wired in
when `MEILISEARCH_HOST`/`MEILISEARCH_API_KEY` are present in the environment. The same
conditional pattern is used for the Google auth provider and for the Redis-backed vs.
in-memory event bus/cache/workflow-engine (see §6 and §7).

### 2.1 Full list of custom modules

| Module | Purpose | Details |
|---|---|---|
| `approval` | B2B cart approval workflow (pending/approved/rejected carts, per-company approval settings) | `docs/b2b-modules.md` |
| `colete-online` | Fulfillment provider wrapping the Colete Online Romanian courier-aggregator API | `docs/fulfillment-colete-online.md` |
| `company` | B2B company + employee data, spending limits | `docs/b2b-modules.md` |
| `contact-info` | Structured contact details (phone, alt. address) attached to a customer/company | `docs/b2b-modules.md` |
| `email-code-verification` | Custom Medusa Auth verification provider — 6-digit email codes instead of magic links | `docs/auth-and-notifications.md` |
| `fx-rate` | Fetches/caches BNR (Romanian National Bank) FX rates, applies a merchant markup | `docs/fx-rate.md` |
| `invoice` | Generates, numbers and stores domestic PDF invoices | `docs/invoicing.md` |
| `legal-page` | CMS-lite for ToS/privacy page content | `docs/b2b-modules.md` |
| `quote` | B2B quote/negotiation flow (quote requests, messages, conversion to draft order) | `docs/b2b-modules.md` |
| `search` | Meilisearch product-search wrapper, optional | `docs/auth-and-notifications.md` |
| `smtp-notifications` | Custom Notification provider using nodemailer/SMTP | `docs/auth-and-notifications.md` |

These modules are **isolated** from core Medusa modules (`product`, `cart`, `order`,
`customer`, ...) and from each other in the database sense: no module's MikroORM entity has
a foreign key into another module's table. Where a relationship needs to exist (e.g. "this
cart belongs to this company"), it is expressed as a **module link**, not a FK — see §3.

## 3. Module links (`backend/src/links/*.ts`)

A module link is Medusa v2's mechanism for relating records across module boundaries
without breaking module isolation. `defineLink` creates a hidden pivot table
(`<module>_<entity>_<module>_<entity>`) that Medusa's `query.graph()` can traverse
transparently, and that supports cascade deletes when declared.

This project defines nine links, all in `backend/src/links/`:

| File | Links | Cardinality |
|---|---|---|
| `cart-approvals.ts` | `cart` ↔ `approval` | 1 cart : many approvals, cascade delete |
| `cart-approval-status.ts` | `cart` ↔ `approval_status` | 1 : 1, cascade delete |
| `company-approval-setting.ts` | `company` ↔ `approval_settings` | 1 : 1 |
| `company-carts.ts` | `company` ↔ `cart` | 1 company : many carts |
| `company-customer-group.ts` | `company` ↔ `customer_group` | 1 : 1 (every company gets a backing customer group for pricing/promotions) |
| `employee-customer.ts` | `employee` ↔ `customer` | 1 : 1 (an employee record wraps a core Medusa customer) |
| `invoice-order.ts` | `invoice` ↔ `order` | 1 : 1 (unique `order_id` on the Invoice model enforces one invoice per order) |
| `order-company.ts` | `order` ↔ `company` | 1 : 1 |
| `quote-links.ts` | `quote` ↔ `order` / `cart` / `order_change` / `user` / `customer` | multiple 1:1 relations, read-only |

Example — the simplest form, a 1:1 link with no extra options (`order-company.ts`):

```ts
import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import CompanyModule from "../modules/company";

export default defineLink(
  OrderModule.linkable.order,
  CompanyModule.linkable.company
);
```

And the list + cascade form (`cart-approvals.ts`), used when a cart can have many approval
records that must be cleaned up if the cart is deleted:

```ts
export default defineLink(CartModule.linkable.cart, {
  linkable: ApprovalModule.linkable.approval,
  deleteCascade: true,
  isList: true,
});
```

`quote-links.ts` is the odd one out: instead of `defineLink`, it calls
`MedusaModule.setCustomLink()` with `isReadOnlyLink: true` to attach five *read-only*
relationships (draft order, cart, order change, admin user, customer) directly onto the
Quote entity's query graph. This is used because the quote module needs to read across five
different core modules by foreign key columns it already stores (`draft_order_id`,
`cart_id`, etc.) rather than create new pivot tables for each.

**When tracing how a company/employee/quote/approval relates to a core entity, check
`src/links` first** — this is also called out in the root `CLAUDE.md`.

## 4. How modules communicate: workflows, hooks, subscribers, jobs

Module links solve *data* relationships. *Behavior* that spans modules — "when X happens,
also do Y across these three modules" — lives in one of four places:

### 4.1 Workflows (`backend/src/workflows/<domain>/{steps,workflows}/`)

Business logic that needs multiple steps, rollback/compensation, or reuse from both an API
route and a subscriber is written as a Medusa workflow (`createWorkflow` + `createStep`).
Each domain gets its own folder:

```
backend/src/workflows/
  approval/    company/    contact-info/    customer/    employee/
  invoice/     legal-page/ order/           quote/       hooks/
```

Each domain folder (except the single-file ones) splits into `steps/` (the individual
compensable units of work) and `workflows/` (the orchestration that chains steps together).
See `docs/workflows.md` for the full catalogue and a worked example.

### 4.2 Lifecycle hooks (`backend/src/workflows/hooks/`)

Medusa core workflows (e.g. `createCartWorkflow`, `completeCartWorkflow`,
`addToCartWorkflow`, `createProductsWorkflow`) expose named hook points. This project
attaches B2B logic to six of them:

| Hook file | Attaches to | What it does |
|---|---|---|
| `cart-created.ts` | `createCartWorkflow.hooks.cartCreated` | Links a newly created cart to the customer's company (reads the company via the `employee-customer` link, writes the `company-carts` link) |
| `validate-add-to-cart.ts` | `addToCartWorkflow.hooks.validate` | Blocks adding items to a cart that already has a pending/rejected approval |
| `validate-update-cart.ts` | `updateCartWorkflow.hooks.validate` | Same guard as above, for cart updates |
| `validate-cart-completion.ts` | `completeCartWorkflow.hooks.validate` | Blocks checkout if the cart needs approval and hasn't been approved, and enforces the company's spending limit (`checkSpendingLimit`) |
| `product-variant-inventory-item-title.ts` | `createProductsWorkflow.hooks.productsCreated` | Renames auto-created inventory items to match their variant title (cosmetic fix for Admin inventory list readability) |
| `order-created.ts` | *(none — see below)* | Documents an abandoned approach; the actual logic now lives in a subscriber |

`order-created.ts` is worth reading verbatim because it's a documented dead end, left in
place specifically so nobody rediscovers the same bug:

```ts
// Link-ul firmă↔comandă (`order-company`, folosit de factură - vezi
// `generate-invoice.ts`) NU se mai creează aici.
//
// `createOrderWorkflow.hooks.orderCreated` primește `order` = `freshOrder`,
// re-interogat de core-flows DOAR pentru totaluri/adrese/items - fără
// `metadata`/`customer_id`. Orice încercare de a le reciti separat în acest
// hook (via `query.graph` sau `orderModule.retrieveOrder`) eșuează silențios:
// hook-ul rulează încă în tranzacția (necomisă) de creare a comenzii, deci un
// query separat nu vede rândul.
//
// Fix mutat în `src/subscribers/order-placed.ts` (event `order.placed`, care
// se declanșează DUPĂ commit - același motiv pentru care factura/AWB-ul se
// generează tot acolo, nu într-un hook sincron de creare a comenzii).
```

Translated: a synchronous workflow hook runs *inside* the same uncommitted DB transaction
as order creation, so any attempt to re-query the just-created order's `metadata` or
`customer_id` from within the hook silently returns nothing — verified live, the link table
had 0 rows even for legitimate orders. The fix was to move the company↔order linking (and,
for the same reason, invoice generation and AWB/courier order creation) into the
`order.placed` event subscriber, which fires after commit.

### 4.3 Event subscribers (`backend/src/subscribers/*.ts`)

Subscribers react to Medusa's event bus (in-memory in dev, Redis-backed in production — see
§7). Ten subscribers exist:

| Subscriber | Event | Purpose |
|---|---|---|
| `order-placed.ts` | `order.placed` | Creates the `order-company` link (see above), then generates the invoice PDF and creates the Colete Online courier order — both *after* commit, both designed to be idempotent on retry |
| `order-fulfillment-created.ts` | `order.fulfillment_created` | Sends the "your order has shipped" email with courier tracking info |
| `delivery-created.ts` | `delivery.created` | Sends the "your order was delivered" email; idempotent via a `fulfillment.metadata.delivery_email_sent_at` guard, since both the Admin "mark as delivered" button and the hourly `sync-colete-online-order-status` job can emit this event |
| `auth-password-reset.ts` | password reset requested | Sends the password reset email (customer only, not admin users) |
| `auth-verification-requested.ts` | `email-code` verification requested | Sends the 6-digit login code email |
| `customer-deleted.ts` | `customer.deleted` | Cleans up the related auth identity |
| `promotion-deleted.ts` | `promotion.deleted` | Dismisses orphaned `cart_promotion` module links left behind by Medusa core's `deletePromotionsWorkflow`, which soft-deletes the promotion but never cleans up the link — carts with a dangling link crashed the storefront (`cart.promotions` resolved to `null`) |
| `product-search-sync.ts` | product changes | Keeps the Meilisearch index in sync; no-op (and never throws) when Meilisearch isn't configured |
| `user-created-alert.ts` | `user.created` | Sends a Telegram alert on new admin-user creation — a rare, sensitive event worth immediate notification (possibly an attacker who self-provisioned access) |
| `user-deleted.ts` | `user.deleted` | Revokes cached admin JWTs, as a fallback for deletions that don't go through the standard `DELETE /admin/users/:id` route (e.g. a script calling `deleteUsersWorkflow` directly) |

The `promotion-deleted.ts` comment is another good example of documented debugging history —
worth reading in full if you touch cart promotions.

### 4.4 Scheduled jobs (`backend/src/jobs/*.ts`)

| Job | Purpose |
|---|---|
| `sync-colete-online-order-status.ts` | Hourly poll of Colete Online for AWB status changes, driving `delivery.created` for orders the webhook missed |
| `reindex-search.ts` | Full Meilisearch reindex |

## 5. API and Admin layer

API routes mirror the domain split: `backend/src/api/{admin,store}/{approvals,companies,
contact-info,fx-rate,legal-pages,quotes,...}`, with route-level middleware in
`backend/src/api/{admin,store}/middlewares.ts` (auth/scoping — e.g. `ensure-role.ts` for
admin role checks). See `docs/api-reference.md` for the full endpoint catalogue.

Custom Admin dashboard pages/widgets live in `backend/src/admin/routes` and
`backend/src/admin/components`, consuming the same store/admin APIs via hooks in
`backend/src/admin/hooks`.

`backend/src/api/key-exchange/route.ts` is Railway-specific glue: it exposes the store's
publishable API key so the storefront can fetch it at boot instead of requiring it
configured out-of-band via a shared env var.

## 6. File storage: S3 vs. legacy MinIO vs. local disk

`backend/src/lib/storage-config.ts` decides the file-storage provider at boot, driven by a
single `STORAGE_DRIVER` env var (`"local"` by default, `"s3"` to opt in):

```ts
export const getFileStorageProviders = (): FileProviderConfig[] => {
  const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  return driver === "s3" ? getS3Providers() : getLocalProviders();
};
```

When `STORAGE_DRIVER=s3`, `getS3Providers()` prefers the new-style `S3_*` variables
(`S3_FILE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_ENDPOINT`) —
this is the path used for Railway Buckets, which go through a **read-only proxy** since
Railway Buckets don't support public objects (see root `README.md` for the proxy setup). If
none of the `S3_*` variables are set, it falls back to normalizing the legacy `MINIO_*`
variables (`MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET`) into
the same shape, for backward compatibility with earlier deployments. If the resulting S3
config is only partially populated (missing any of access key / secret / bucket / file URL),
it logs a warning and **silently falls back to local disk** rather than booting into a
half-broken storage config:

```ts
if (!s3Enabled) {
  const missing = Object.entries(s3Required).filter(([, value]) => !value).map(([name]) => name);
  console.warn(
    `STORAGE_DRIVER=s3 but S3 file storage is only partially configured - missing: ${missing.join(", ")}. Falling back to local file storage.`
  );
  return getLocalProviders();
}
```

Local disk storage (`@medusajs/medusa/file-local`) writes to `LOCAL_UPLOAD_DIR` (or
`<cwd>/static` if unset) and is explicitly ephemeral on Railway — anything uploaded there is
lost on the next deploy/restart. Don't rely on it beyond local dev.

**Media URLs are baked in at upload time.** Changing `S3_FILE_URL` after files were already
uploaded breaks every existing image URL — there is no code-side migration for this. See the
root README's "Updating an existing deployment" section before touching this variable in
production.

## 7. Redis: event bus, cache, workflow engine

`REDIS_URL` presence toggles three modules at once between Redis-backed and in-memory
implementations:

```ts
...(process.env.REDIS_URL ? {
  [Modules.EVENT_BUS]: { resolve: "@medusajs/medusa/event-bus-redis", options: { redisUrl: process.env.REDIS_URL } },
  [Modules.CACHE]: { resolve: "@medusajs/medusa/cache-redis", options: { redisUrl: process.env.REDIS_URL } },
  [Modules.WORKFLOW_ENGINE]: { resolve: "@medusajs/medusa/workflow-engine-redis", options: { redis: { url: process.env.REDIS_URL } } },
} : {
  [Modules.CACHE]: { resolve: "@medusajs/medusa/cache-inmemory" },
  [Modules.WORKFLOW_ENGINE]: { resolve: "@medusajs/medusa/workflow-engine-inmemory" },
})
```

In-memory is fine for local dev (`pnpm dev`) but wrong for a production/multi-instance
Railway deployment — with no `REDIS_URL`, `medusa-config.ts` prints an explicit boot-time
warning:

```ts
if (!process.env.REDIS_URL && process.env.NODE_ENV === "production") {
  console.warn(
    "\n⚠️  REDIS_URL nesetat în producție — event bus, cache și workflow engine rulează in-memory.\n" +
      "   Workflow-urile (factură, email, AWB) se pierd la restart. Setează REDIS_URL (ex. redis://localhost:6379).\n"
  );
}
```

Without Redis, long-running workflows (invoice generation, email, AWB/courier order
creation) are lost on every process restart, and process memory grows unbounded as
in-memory state accumulates. This is a hard requirement for a real production deployment,
not a nice-to-have.

## 8. Payment: there is no custom payment provider

This is worth stating explicitly because a reader skimming module names might assume
otherwise: **no Netopia, EuPlătesc, or PayU integration exists in this codebase.** The
Payment module is registered with an empty provider list:

```ts
[Modules.PAYMENT]: {
  resolve: "@medusajs/medusa/payment",
  options: {
    providers: [],
  },
},
```

Medusa's Payment module unconditionally auto-registers its built-in "system" provider
internally (with a hardcoded `id: "default"`) regardless of what's in `options.providers` —
this is why the storefront checks for `pp_system_default` rather than a named provider in
`constants.tsx`. In practice this means **cash-on-delivery ("plată la ramburs") is the only
payment method** the store currently supports. See `docs/decisions.md` for why a PayU
integration was removed rather than left disabled.

## 9. Auth

Three auth providers are wired into the core `auth` module: `emailpass` (always on),
`email-code` (this project's custom 6-digit-code verification provider, always on), and
`google` (conditionally registered only when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are
set). Admin users (`authMethodsPerActor.user`) are restricted to `emailpass` only — Google
login is customer-only. Without this restriction, Medusa would expose every registered
provider to every actor type, meaning `/auth/user/google` would be live and let anyone with
a Google account log into the Admin dashboard without a password.

## 10. Folder structure reference

```
backend/src/
  modules/     custom Medusa modules (see §2)
  workflows/   cross-module business logic + core-workflow hooks (see §4.1, §4.2)
  api/         admin/ + store/ HTTP routes (see §5)
  admin/       custom Admin dashboard pages/widgets/components
  links/       module links (see §3)
  subscribers/ event-bus subscribers (see §4.3)
  jobs/        scheduled jobs (see §4.4)
  scripts/     one-off/ops scripts (setup, migration helpers)
  lib/         shared utilities used by config/boot code (env assertion, storage config, ...)
  utils/       shared business-logic utilities (spending limit checks, approval status, ...)
  types/       shared TypeScript types

storefront/src/
  app/         Next.js App Router pages, [countryCode]-prefixed routing, middleware.ts
  lib/         data/ (server-side fetch per domain), util/, context/, hooks/, config.ts (SDK setup)
  modules/     UI organized by domain (cart, checkout, account, quotes, products, store, ...)
```

## 11. Storefront: region routing and data layer

`storefront/src/middleware.ts` handles country-code-prefixed routing (`/[countryCode]/...`):
it fetches Medusa regions on first request, caches the country→region map for 1 hour, and
redirects any URL missing a valid country prefix. It runs on the Edge runtime, so it uses
raw `fetch` against `NEXT_PUBLIC_MEDUSA_BACKEND_URL` rather than the Medusa JS SDK (the SDK
isn't Edge-runtime compatible). Region detection order:

1. URL prefix (`/ro/...`, `/en/...`)
2. `x-vercel-ip-country` / `cf-ipcountry` header (whichever the hosting/CDN layer sets)
3. `NEXT_PUBLIC_DEFAULT_REGION`
4. First available region returned by the backend

Server-side data fetching to the Medusa backend is centralized in `storefront/src/lib/
data/*.ts` — one file per domain (`cart.ts`, `companies.ts`, `quotes.ts`, `approvals.ts`,
`orders.ts`, etc.) — rather than scattered through components. The SDK client itself is
configured once in `storefront/src/lib/config.ts`. Feature UI is organized by domain under
`storefront/src/modules/{cart,checkout,account,quotes,products,store,...}`, each with
`components/` and `templates/` subfolders.

`NEXT_PUBLIC_MEDIA_HOSTNAME` (paired with the backend's bucket proxy, §6) controls where
product images are loaded from; legacy deployments can instead set
`NEXT_PUBLIC_MINIO_ENDPOINT`.

## Where to go next

- Custom B2B domain modules in depth: `docs/b2b-modules.md`
- Courier/fulfillment integration: `docs/fulfillment-colete-online.md`
- Invoicing: `docs/invoicing.md`
- Currency/FX: `docs/fx-rate.md`
- Auth providers, notifications, search: `docs/auth-and-notifications.md`
- Full custom API surface + OpenAPI spec: `docs/api-reference.md`
- Workflow catalogue with a worked example: `docs/workflows.md`
- Local dev setup: `docs/setup.md`
- Why things were built this way: `docs/decisions.md`

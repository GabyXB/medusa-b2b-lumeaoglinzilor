# Auth & Notifications

Four independent pieces of custom or conditionally-configured infrastructure: email-code
verification (a custom Medusa auth verification provider), Google OAuth (a conditionally
registered core Medusa provider), SMTP email notifications (a custom notification provider
replacing Medusa's default), and Meilisearch product search (an optional module with a
Postgres fallback). None of these depend on each other, but they're grouped here because
they're all "identity/communication" infrastructure and all follow the same shape: **safe to
run with the integration absent** — no crash, no broken checkout, just a degraded but working
fallback (emailpass-only login, no search highlighting, etc).

## 1. Email-code verification

**File:** `backend/src/modules/email-code-verification/service.ts`

Medusa's Auth module supports pluggable "verification providers" — the mechanism behind
password-reset links and (as used here) one-time login/confirmation codes. There is no
official Medusa plugin for OTP-over-email, so this project implements
`AuthTypes.IAuthVerificationProvider` directly, registered as `email-code`:

```ts
// backend/medusa-config.ts
verification: {
  providers: [
    {
      resolve: "./src/modules/email-code-verification",
      id: "email-code",
      options: { ttl_seconds: 600 },
    },
  ],
},
```

### How a code is generated, stored and verified

```ts
const generateCode = () =>
  crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

const hashCode = (code: string) =>
  crypto.createHash("sha256").update(code).digest("hex");
```

The **code itself is never persisted** — only its SHA-256 hash, in
`provider_metadata.code_hash` on Medusa's built-in `auth_verification` entity (accessed via the
injected `authVerificationService`). This means a leaked database dump doesn't expose live
codes, only hashes that would need to be brute-forced against a 6-digit keyspace (the TTL keeps
that keyspace small in practice — see below).

`request()` (called when a code is requested):
- Looks up an existing verification row for this `(auth_identity_id, entity_id, entity_type)`.
- If one exists and is **already verified**, returns it as-is (idempotent — a second "send me a
  code" click while already verified doesn't reset state).
- Otherwise generates a fresh code, hashes it, and either `update`s the existing row (resetting
  `verified_at` to `null`, so a previous verification doesn't leak into a new request) or
  `create`s a new one.
- Returns the **plaintext** code and an `expires_at` timestamp to the caller — this is the one
  place the plaintext exists, and it's the caller's job (a subscriber, see
  [auth-and-notifications → SMTP](#2-smtp-notifications) below) to email it, never persist it.

`confirm()` (called when the user submits a code):
```ts
const [verification] = await this.authVerificationService_.list(
  { provider_metadata: { code_hash: hashCode(data.code) } },
  {},
  sharedContext
);

if (!verification || verification.verified_at) {
  throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Verification code is invalid or already used");
}
```
Note the lookup is **by hash**, not by identity — so the code alone (hashed) is the lookup key.
Combined with the `code_provider` mismatch check and the expiry check below, this is a
reasonably tight verification path:

```ts
const expiresAt = new Date(verification.requested_at).getTime() + this.getTtlMs_();
if (expiresAt <= Date.now()) {
  throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Verification code has expired");
}
```

### TTL

`getTtlMs_()` reads `options_.ttl_seconds` (defaults to `600` = 10 minutes if not configured,
though `medusa-config.ts` always passes `600` explicitly). **Gotcha:** the TTL is computed at
`confirm()` time from `requested_at`, not stored as a separate `expires_at` column — so changing
`ttl_seconds` in config only affects verifications *requested after* the change; in-flight codes
keep whatever TTL was active when the `request()` call ran (irrelevant in practice since the
value is a static config constant, but relevant if this ever became runtime-configurable).

### email-code vs Google — different flows entirely

`email-code` is a **verification provider** plugged into the built-in `emailpass` auth flow (it
gates the confirmation step, e.g. for account/email confirmation) — it never issues a session
token by itself. `google` (below) is a full **auth provider** — it performs the entire
login/identity flow and hands back a session token directly. They don't share code paths; the
only thing they have in common is that they're both registered for the `customer` actor type,
not `user` (admin).

## 2. Google OAuth (customer login)

Not a custom module — a **conditionally registered** core Medusa provider
(`@medusajs/medusa/auth-google`). Registered only when both `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set:

```ts
// backend/medusa-config.ts
providers: [
  { resolve: "@medusajs/medusa/auth-emailpass", id: "emailpass" },
  // Google OAuth. Se înregistrează DOAR dacă GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET
  // sunt setate — fără ele, autentificarea rămâne 100% pe emailpass.
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [{
        resolve: "@medusajs/medusa/auth-google",
        id: "google",
        options: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackUrl: GOOGLE_CALLBACK_URL,
        },
      }]
    : []),
],
```

### Customer-only, deliberately — this is a documented security decision, not an oversight

```ts
// backend/medusa-config.ts
authMethodsPerActor: {
  user: ["emailpass"],
  customer: ["emailpass", "google"],
},
```

The comment above this block in the source is worth quoting directly, because it names the
exact vulnerability being avoided:

> Google OAuth e permis DOAR pentru clienți (storefront). Adminul (`user`) se autentifică
> exclusiv cu email/parolă — fără această restricție, Medusa expune orice provider tuturor
> actorilor, deci `/auth/user/google` ar fi activ (login de admin prin Google, fără parolă).
> Vezi tasks/16 + securitate §5.9.

Translation: without `authMethodsPerActor` scoping, registering the `google` provider makes it
available to *every* actor type Medusa knows about — including `/auth/user/google`, which would
let anyone with a Google account matching an admin's email bypass the admin password entirely.
`authMethodsPerActor` is the guard that keeps Google OAuth store-only.

### Callback URL

```ts
const GOOGLE_CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL ||
  (process.env.APP_MODE === "domain"
    ? "https://www.lumeaoglinzilor.com/ro/auth/google/callback"
    : "http://localhost:8000/ro/auth/google/callback");
```
`GOOGLE_CALLBACK_URL` env var takes priority (for non-standard deployments); otherwise it's
derived from `APP_MODE`. The storefront route handling this callback is
`storefront/src/app/[countryCode]/(main)/auth/google/callback/page.tsx`.

### Storefront flow

`storefront/src/lib/auth/google.ts` implements the two-step OAuth dance:

```ts
export async function getGoogleLoginLocation(): Promise<string | null> {
  try {
    const result = await sdk.auth.login("customer", "google", {})
    if (typeof result === "object" && result && "location" in result) {
      return (result as { location: string }).location
    }
    return null
  } catch {
    return null
  }
}
```
`getGoogleLoginLocation()` asks the backend for the Google consent-screen URL — if the backend
has no `google` provider registered (env vars absent), the SDK call fails and this returns
`null`, and the storefront's Google login button (`modules/account/components/google-login/`)
can hide itself. This is how the storefront stays correct without knowing at build time whether
Google OAuth is configured on the backend.

```ts
export async function completeGoogleCallback(
  query: Record<string, string>
): Promise<CallbackResult> {
  const raw = await sdk.auth.callback("customer", "google", query)
  let token = typeof raw === "string" ? raw : (raw as { token?: string }).token || ""
  if (!token) throw new Error("google-callback-no-token")

  let created = false, linked = false
  if (actorIdFromToken(token) === "") {
    // first login for this Google identity — link or create the customer
    const linkRes = await fetch(`${BACKEND_URL}/store/customers/google-link`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, /* ... */ },
    })
    // ... refresh token so it's bound to the customer actor
  }
  return { token, created, linked }
}
```

`completeGoogleCallback()`:
1. Exchanges the OAuth `code`/`state` query params for a Medusa token via `sdk.auth.callback`.
2. Decodes the JWT payload (`actorIdFromToken`) to check if the token is already bound to a
   customer actor. An **empty `actor_id`** means this is a brand-new Google identity with no
   linked customer yet.
3. In that case, calls a **custom backend route**, `POST /store/customers/google-link`, which
   either links this Google identity to an existing customer sharing the same
   (Google-verified) email, or creates a new customer. See `api-reference.md` for that route's
   request/response shape.
4. Refreshes the token (`POST /auth/token/refresh`) so subsequent requests carry a token bound
   to the actual customer actor, not just the raw auth identity.

### Env vars

| Var | Purpose |
|---|---|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth app credentials. Absent → Google login silently disabled, emailpass-only. |
| `GOOGLE_CALLBACK_URL` | Optional override; defaults to `<domain-or-localhost>/ro/auth/google/callback` based on `APP_MODE`. |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | Storefront-side, used by `google.ts` to call `/store/customers/google-link` and `/auth/token/refresh` directly (bypassing the SDK for these two calls). |

## 3. SMTP notifications

**Files:** `backend/src/modules/smtp-notifications/{service.ts,templates.ts,index.ts}`

Medusa's default notification provider requires a paid/hosted email service (Resend, SendGrid,
etc.) or a manual custom implementation — there's no first-party plain-SMTP provider, so this
project wrote one against `nodemailer`, registered as `smtp-notifications` and set as the
`email` channel's provider (see `medusa-config.ts` under `Modules.NOTIFICATION`).

### Sending

```ts
async send(
  notification: NotificationTypes.ProviderSendNotificationDTO
): Promise<NotificationTypes.ProviderSendNotificationResultsDTO> {
  const { subject, html } = renderTemplate(notification.template, notification.data ?? {});

  const attachments = notification.attachments?.length
    ? notification.attachments.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content, "base64"),
        contentType: a.content_type,
        cid: a.id,
      }))
    : undefined;

  await this.transporter_.sendMail({
    from: notification.from?.trim() || this.from_,
    to: notification.to,
    subject,
    html,
    text: htmlToText(html),   // plain-text alternative, not just cosmetic
    attachments,
  });
}
```

Two details worth calling out because they're easy to skip and both matter operationally:

- **`text: htmlToText(html)`** — a hand-rolled HTML→plain-text converter (regex-based, strips
  tags, converts `<a href>` to `text (url)`, collapses whitespace). The code comment explains
  why this isn't just cosmetic: mail clients penalize (spam-score) an email sent as HTML-only
  with no plain-text alternative.
- **Attachments map Medusa's base64 `content` DTO shape to Nodemailer's `Buffer` shape** — this
  is the mechanism that lets `order-placed` (below) attach a PDF invoice to the confirmation
  email.

Transport config:
```ts
this.transporter_ = nodemailer.createTransport({
  host: options.host,
  port: options.port,
  secure: options.secure ?? options.port === 465,   // implicit TLS on 465 if not set
  auth: { user: options.user, pass: options.pass },
});
```

### Templates

`templates.ts` defines six templates, each a pure function `(data) => { subject, html }`, all
in Romanian, sharing a common `wrapper()` (branded HTML shell) and `itemsTable()` helper:

| Template id | Used for |
|---|---|
| `verification-code` | The 6-digit email-code (see §1) — "expires in 10 minutes" text is hardcoded here, so if `ttl_seconds` in config ever changes, this string needs a matching edit (not derived from config). |
| `account-deleted` | Sent when a customer deletes their account; mentions data anonymization for legal/accounting retention. |
| `order-delivered` | Delivery confirmation. |
| `order-confirmation` | Order placed — includes an items/totals table and, when available, mentions the attached invoice PDF by number. |
| `awb-created` | Courier pickup notification — includes the AWB (waybill) number and a tracking-link button if `tracking_url` is present. |
| `reset-password` | Password reset — includes the reset link, or a fallback message if the URL failed to build (`safeUrl` guards against unsafe/malformed URLs). |

`renderTemplate()` throws `Unknown email template: ${template}` for anything not in the map —
this fails loudly rather than silently sending a blank email, which matters because template
ids are plain strings passed from subscribers (see below), not a compile-time-checked enum.

### Trigger points — how a notification actually gets sent

There's no central "send email" call site; each subscriber resolves the `notification` module
service directly and calls `createNotifications`. The most detailed example is
`order-placed.ts`, which chains **invoice generation → PDF attachment → email** in one
subscriber:

```ts
// backend/src/subscribers/order-placed.ts (excerpt)
export default async function handleOrderPlaced({ event: { data }, container }) {
  const notificationModuleService = container.resolve("notification");
  const invoiceService = container.resolve<InvoiceModuleService>(INVOICE_MODULE);

  const { result } = await generateInvoiceWorkflow(container).run({ input: { order_id: data.id } });
  const invoice = result.invoice;
  const pdfBase64 = result.pdf_base64;

  if (invoice.email_sent_at) return;          // idempotency guard

  await notificationModuleService.createNotifications({
    to: invoice.customer_email,
    channel: "email",
    template: "order-confirmation",
    idempotency_key: `order-confirmation-${data.id}`,
    data: { display_id: invoice.display_id, invoice_number: invoice.formatted_number, items, totals, /* ... */ },
    attachments: [{ content: pdfBase64, filename: `factura-${invoice.formatted_number}.pdf`, content_type: "application/pdf" }],
  });

  await invoiceService.updateInvoices({ id: invoice.id, email_sent_at: new Date() });
}

export const config: SubscriberConfig = { event: "order.placed" };
```

Notes on this flow (documented in the source's own comments, worth preserving here):
- **Fully wrapped in try/catch at every step** — invoice generation failure, AWB creation
  failure, and email-send failure are each caught and logged independently; none of them is
  allowed to roll back or block the sale itself. A failed email send just means the admin needs
  to resend manually.
- **Idempotent twice over**: `invoice.email_sent_at` guards against a re-emitted `order.placed`
  event double-sending the confirmation, and Medusa's own `idempotency_key` on
  `createNotifications` guards at the notification-module level too.
- This same subscriber also auto-creates the Colete Online AWB fulfillment
  (`autoCreateAwb`, wrapped in its own try/catch) — see
  [`fulfillment-colete-online.md`](fulfillment-colete-online.md) for that half of the flow.

Other subscribers following the same one-shot pattern:

| Subscriber | Event | Template used |
|---|---|---|
| `auth-verification-requested.ts` | verification code requested (§1) | `verification-code` |
| `auth-password-reset.ts` | password reset requested | `reset-password` |
| `order-fulfillment-created.ts` / `delivery-created.ts` | fulfillment/delivery lifecycle | `awb-created`, `order-delivered` |
| `workflows/customer/steps/send-account-deleted-email.ts` | account deletion workflow step (not a subscriber — a workflow step) | `account-deleted` |

### Env vars

| Var | Purpose |
|---|---|
| `SMTP_HOST`, `SMTP_PORT` | SMTP server address. |
| `SMTP_SECURE` | Force TLS; if unset, defaults to `true` only when `port === 465`. |
| `SMTP_USER`, `SMTP_PASS` | SMTP auth credentials. |
| `SMTP_FROM`, `SMTP_FROM_NAME` | From address / display name — combined into `"Name" <email>` if `SMTP_FROM_NAME` is set. |

**Gotcha:** there is no configured fallback if SMTP is unreachable or misconfigured — `send()`
throws a `MedusaError` on any transport failure, which the calling subscriber catches and logs,
but the email is simply never sent (no retry queue). For anything beyond a logged error, an
admin has to notice and resend manually.

## 4. Search (Meilisearch, with Postgres fallback)

**Files:** `backend/src/modules/search/{service.ts,client.ts,index.ts,reindex.ts,product-document.ts,settings.ts}`

A thin wrapper module over a Meilisearch product index — **no database model of its own**; the
index lives entirely inside Meilisearch. Conditionally registered:

```ts
// backend/medusa-config.ts
// MEILISEARCH_HOST + MEILISEARCH_API_KEY sunt setate — fără ele, storefront-ul
// cade pe fallback-ul Postgres `q` (vezi ruta /store/search, Faza B).
...(process.env.MEILISEARCH_HOST && process.env.MEILISEARCH_API_KEY
  ? { [SEARCH_MODULE]: { resolve: "./modules/search" } }
  : {}),
```

```ts
// backend/src/modules/search/client.ts
export const isSearchConfigured = (): boolean =>
  Boolean(process.env.MEILISEARCH_HOST && process.env.MEILISEARCH_API_KEY)
```

Every public method on `SearchModuleService` (`ensureIndex`, `upsertProducts`,
`removeProducts`, `clear`, `search`) starts with `if (!this.isEnabled()) return` (or an empty
result for `search`) — so the module is always safe to resolve and call even when Meilisearch
was never configured; it just becomes a no-op.

### Indexing — kept in sync by a subscriber, backed by a nightly full-rebuild job

```ts
// backend/src/subscribers/product-search-sync.ts
export default async function productSearchSync({ event: { name, data }, container }) {
  if (!isSearchConfigured()) return
  const search = container.resolve<SearchModuleService>(SEARCH_MODULE)
  try {
    if (name === "product.deleted") { await search.removeProducts([data.id]); return }
    const { data: products } = await query.graph({ entity: "product", fields: [...PRODUCT_GRAPH_FIELDS], filters: { id: data.id } })
    if (!products.length) { await search.removeProducts([data.id]); return }
    await search.upsertProducts(products)
  } catch (error) {
    logger.error(`[search] sync failed for ${name} (${data.id}): ...`)   // never thrown
  }
}
export const config: SubscriberConfig = { event: ["product.created", "product.updated", "product.deleted"] }
```

Only `published` products are actually indexed — `upsertProducts` filters by status and
**deletes** the doc for anything not published (so unpublishing a product removes it from
search without a separate code path).

`reindex.ts` provides `reindexAllProducts()` — a full paginated rebuild (`PAGE = 200` per
batch), used both by a manual script and, per its own doc comment, "the nightly safety-net job"
— i.e. incremental sync via the subscriber is the fast path, and a scheduled full reindex exists
to correct any drift (missed events, partial failures) rather than trusting the subscriber
alone.

### Search API and fallback

`GET /store/search?q=...&limit=&offset=` (`backend/src/api/store/search/route.ts`) is the only
public surface. It tries the Meilisearch-backed service first; **on any failure** (module not
registered, or a runtime Meilisearch error) it falls through to a Postgres `ILIKE` query:

```ts
if (service?.isEnabled()) {
  try {
    const result = await service.search(q, { limit, offset })
    return res.json(result)
  } catch (e) {
    logger.error(`[store/search] MeiliSearch a eșuat (q="${q}"): ${detail}`)
    // falls through to Postgres below
  }
}

// Fallback: no search provider, or Meilisearch is down.
const { data, metadata } = await query.graph({
  entity: "product",
  filters: { status: "published", title: { $ilike: `%${q}%` } },
  pagination: { skip: offset, take: limit, order: { created_at: "DESC" } },
})
```

**Gotcha, stated explicitly in the source comment:** the Postgres fallback is `title ILIKE`
only — no diacritics-aware matching (Meilisearch normalizes ă/â/î/ș/ț; Postgres `ILIKE` does
not), no typo tolerance, and it only matches the title field, not description/subtitle. This is
a deliberate "search still basically works" degradation, not equivalent search quality — worth
knowing before debugging why local dev search (no Meilisearch env vars set) behaves differently
from a Meilisearch-backed staging/prod environment.

### Env vars

| Var | Purpose |
|---|---|
| `MEILISEARCH_HOST` | e.g. `http://127.0.0.1:7700`. Absent → Postgres fallback, module not registered at all. |
| `MEILISEARCH_API_KEY` | Master key or an admin API key. |
| `MEILISEARCH_PRODUCT_INDEX` | Optional, defaults to `"products"`. |

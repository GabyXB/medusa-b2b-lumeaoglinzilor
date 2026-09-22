# Architecture Decision Records

Short-form ADRs for the technical trade-offs that shaped this codebase. Each entry: Context,
Decision, Consequences. Where the reasoning isn't stated explicitly in the code or repo
notes, that's called out rather than invented.

---

## ADR-1: Module links instead of foreign keys between custom and core modules

**Context.** Medusa v2's module system requires each module (core or custom) to own its own
data and never reach into another module's tables directly — this is what lets Medusa
modules be added, removed, or swapped independently, and it's the framework's own
architectural contract, not something specific to this project.

**Decision.** All relationships between this project's custom modules (`company`, `quote`,
`approval`, `invoice`, ...) and core Medusa modules (`cart`, `order`, `customer`, ...) — and
between the custom modules themselves — are expressed via `defineLink` in
`backend/src/links/*.ts`, never via a foreign-key column referencing another module's table.
See `docs/architecture.md` §3 for the full list and code examples.

**Consequences.** Reads that cross a link go through `query.graph()` instead of a plain SQL
join, which is a small amount of extra indirection to learn. In exchange: core Medusa
modules can be upgraded independently without the custom modules' migrations breaking, and
a custom module's migration history stays self-contained (e.g. dropping the `quote` module
entirely would never require an "are you sure" on a core `order` table). The one
non-standard variant, `quote-links.ts`'s use of `MedusaModule.setCustomLink()` with
`isReadOnlyLink: true`, trades link-table overhead for direct foreign-key reads on columns
the quote module already owns (`draft_order_id`, `cart_id`, etc.) — appropriate because
those relationships are read-only from the quote module's side.

---

## ADR-2: Colete Online as a single courier-aggregator integration, not per-courier APIs

**Context.** Romanian e-commerce shipping typically involves choosing among several courier
companies (Fan Courier, Cargus, Sameday, etc.), each with its own API, its own AWB
(waybill) format, and its own tracking/status webhook shape.

**Decision.** The project integrates with a single provider, **Colete Online**, as a Medusa
`AbstractFulfillmentProviderService` (`backend/src/modules/colete-online/`), rather than
building a separate fulfillment-provider module per courier.

**Consequences (inferred — not stated as an explicit rationale in the code or repo notes).**
One integration point means one API to authenticate against, one AWB-status polling job
(`sync-colete-online-order-status.ts`), and one error-handling/retry path to get right,
instead of N. The trade-off is a dependency on Colete Online as an aggregator layer:
whatever courier selection or pricing logic it exposes internally is opaque to this
codebase. If Colete Online's coverage or pricing becomes unsuitable, replacing it means
writing a new `AbstractFulfillmentProviderService` implementation from scratch (the module
boundary at least means that swap wouldn't touch order/cart logic elsewhere). **This
rationale is an inference from the code shape, not a documented decision** — no comment or
roadmap entry explains why Colete Online was chosen over direct courier integrations.

---

## ADR-3: No custom ANAF/SPV e-Factura integration — decided, not merely deferred

**Context.** Romanian tax law requires electronic invoicing (e-Factura) transmitted through
ANAF's SPV platform — B2B mandatory since 2024, B2C since January 1, 2025, with a 5-business-day
transmission deadline. `roadmap.md` (repo root) originally scoped this as "Faza 5" work:
build a custom module that either talks to the ANAF SPV API directly (OAuth2 + XML/UBL
signing) or wraps a third-party Romanian e-invoicing SDK.

**Decision (owner, 2026-09-21 — recorded in `de_vorbit_cu_contabilul.md` §3):** **No custom
SPV/ANAF integration will be built.** Instead, invoices exported to the company's SAGA C
accounting software (via task 08's CSV/XML export — see below) are transmitted to ANAF
using SAGA's own native e-Factura feature (Diverse → e-Factura menu: pulls invoices already
in "Ieșiri", generates the UBL XML, submits to SPV). The accountant needs to register a
qualified digital certificate with ANAF and generate an SPV access code from SAGA once.

**Consequences.** This is a real scope reduction versus the original roadmap plan — no
OAuth2/XML-signing/retry-queue code needs to be written or maintained in this repo for
e-Factura transmission itself. It does create an external dependency: e-Factura compliance
now depends on the accountant running SAGA's e-Factura flow correctly and on schedule
(within the 5-day legal window), which this codebase cannot verify or enforce. What *does*
still live in this repo is the internal PDF invoice + sequential numbering
(`backend/src/modules/invoice/`, see `docs/invoicing.md`) — invoices are never submitted to
SPV from this codebase, by design.

**A SAGA export layer was built, confirmed working, and then deliberately deleted.** Task
08 (Faza 2 and 4) shipped a full SAGA C export path: `saga-export.ts` (invoice XML),
`saga-articole-export.ts`/`saga-articole-csv.ts` (product catalog XML/CSV, the CSV path
confirmed via a real import into SAGA), an admin "Descarcă XML SAGA" button on the order
invoice widget, and a "Descarcă catalog SAGA" widget on the admin product list. In
`documentatie/37-eliminare-saga-export.md`, all of it was removed as the second of a
three-part owner-requested cleanup (PayU → SAGA export → Umami analytics, "as if it never
existed" — see ADR-4). The PDF invoice module itself (`allocateNumber`, the `order.placed`
subscriber, the PDF route) was explicitly left untouched. So the SAGA/e-Factura pipeline
described above is the *intended* target design, not something currently wired up in this
repo — a developer picking this up would need to rebuild the export step (the deleted code
is recoverable from `rollback/59-eliminare-saga-export/` if that's ever wanted again).
Several accounting-configuration questions (stock tracking mode, product account
classification, VAT edge cases, non-Romania customer county codes) remain open with the
accountant per `de_vorbit_cu_contabilul.md` — worth reading before assuming any of this
pipeline, PDF or SAGA, is production-ready end to end.

---

## ADR-4: No custom payment provider — PayU was removed, not left disabled

**Context.** `medusa-config.ts` registers the Payment module with `providers: []` and a
comment reading "PayU eliminat" (PayU removed).

**Decision.** Don't add a payment-provider entry back for the removed integration. The
in-repo comment gives a specific technical reason, not just "we don't need it anymore":

```ts
// Fără provider extern (PayU eliminat, §62): modulul Payment auto-
// înregistrează intern, necondiționat, provider-ul "system"/manual, cu
// `id: "default"` hardcodat (confirmat în
// @medusajs/payment/dist/loaders/providers.js — apelează
// registrationFn(SystemPaymentProvider, ..., { id: "default" }) mereu,
// în afara array-ului `options.providers`) — de-aia storefront-ul
// verifică deja `pp_system_default` (nu `pp_system_system`) în
// `constants.tsx`. E singura metodă de plată acum ("plată la ramburs").
// O intrare explicită pt el aici ar fi eronată (nu există pachet separat
// "@medusajs/medusa/payment-system" — a crăpat la boot la prima încercare).
```

Translated: there is no separate `@medusajs/medusa/payment-system` package to register —
attempting to add one crashed at boot on the first attempt, because Medusa's Payment module
already auto-registers the built-in system/manual provider internally regardless of
`options.providers`. The store's only payment method today is cash-on-delivery.

**Consequences.** Card payments (Netopia, EuPlătesc, or any other Romanian PSP) are not
available in the storefront checkout. Adding one back is a self-contained addition (a new
entry in the Payment module's `providers` array plus a storefront checkout step) — nothing
elsewhere in the codebase assumes cash-on-delivery is the only method, but nothing currently
implements card payment UI either. Why PayU specifically was removed (bug, cost, business
decision) is not recorded in-repo beyond "PayU eliminat, §62" — that section reference
points at `old_documentatie.md`/`documentatie/` history outside the scope of this survey.

---

## ADR-5: Custom SMTP notification provider instead of a Medusa notification plugin

**Context.** Medusa's core doesn't ship a first-party SMTP notification provider (most
official/community options integrate a specific transactional-email SaaS like SendGrid or
Resend).

**Decision.** `backend/src/modules/smtp-notifications/` implements
`AbstractNotificationProviderService` directly on top of `nodemailer`, with HTML email
templates in `templates.ts` and its own `html → text` conversion for the multipart-alternative
body (implemented rather than using a library, because mail clients penalize HTML-only
email for spam scoring — see the in-code comment on `htmlToText`).

**Consequences (inferred).** No dependency on a third-party ESP account/API key for basic
transactional email (password reset, order emails, verification codes) — just SMTP
credentials, which keeps the stack deployable against any mail provider (including a
self-hosted one) without code changes. The trade-off is owning deliverability concerns
(SPF/DKIM, bounce handling, the manual `htmlToText` fallback) that a managed ESP would
otherwise handle.

---

## ADR-6: Custom email-code auth-verification provider instead of Medusa's default flow

**Context.** Medusa's built-in auth flows generally use magic-link-style verification
tokens embedded in URLs.

**Decision.** `backend/src/modules/email-code-verification/` implements
`AuthTypes.IAuthVerificationProvider` to issue a 6-digit numeric code (`crypto.randomInt`),
hashed with SHA-256 before storage, with a configurable TTL (`ttl_seconds`, set to 600 in
`medusa-config.ts`) instead of a clickable link.

**Consequences (inferred).** A 6-digit code is easier to read and retype on mobile and
across devices (e.g. requested on desktop, entered from a phone's email app) than copying a
long tokenized URL, and it doesn't depend on the storefront's exact deployed domain/host
matching what's embedded in the link at send time — relevant here given the project already
has a domain-vs-localhost callback-URL switch for Google OAuth (`APP_MODE` in
`medusa-config.ts`). The trade-off is a slightly larger UI surface (a code-entry form
instead of "click the link") and the need to hash/compare codes server-side rather than
just validating an opaque token.

---

## ADR-7: Google OAuth restricted to customers, never to admin users

**Context.** Medusa's `authMethodsPerActor` config controls which auth providers are valid
for which actor type (`user` = Admin dashboard, `customer` = storefront).

**Decision.**

```ts
authMethodsPerActor: {
  user: ["emailpass"],
  customer: ["emailpass", "google"],
},
```

The in-code comment is explicit about why: "Google OAuth e permis DOAR pentru clienți
(storefront). Adminul (`user`) se autentifică exclusiv cu email/parolă — fără această
restricție, Medusa expune orice provider tuturor actorilor, deci /auth/user/google ar fi
activ (login de admin prin Google, fără parolă)." I.e., without this restriction, any
registered auth provider is valid for any actor type by default, which would silently make
Google login work for the Admin dashboard too — letting anyone with the right Google account
log in as an admin with no password.

**Consequences.** Admin access always requires a password (defense in depth against a
compromised/shared Google account granting dashboard access); customers get the convenience
of social login. This is flagged in the code as tied to `securitate §5.9` and `tasks/16`.

# Project Documentation

Technical documentation for this repo's custom engineering — the B2B modules, external
integrations, and workflows built on top of the Medusa B2B Starter, beyond what's already
covered by the top-level `README.md` (Railway deployment) and `CLAUDE.md` (agent/process
rules). Written for a developer joining the project who needs to understand what exists,
why, and how to work with it.

This documents the custom layer only — day-to-day process (`documentatie/`, `rollback/`,
`securitate/`, `tasks/`, in Romanian) stays where it is; see `docs/setup.md` for pointers.

## Contents

| Doc | Covers |
|---|---|
| [architecture.md](architecture.md) | Backend/storefront split, module pattern, module links, workflows/hooks, folder structure, storage & Redis toggles |
| [decisions.md](decisions.md) | ADRs — module links vs FKs, Colete Online, the e-Factura/SAGA history, PayU removal, custom SMTP/email-code providers, Google OAuth restriction |
| [b2b-modules.md](b2b-modules.md) | `company`, `approval`, `quote`, `contact-info`, `legal-page` — the core B2B domain modules |
| [fulfillment-colete-online.md](fulfillment-colete-online.md) | The `colete-online` courier-aggregator fulfillment provider — client, AWB lifecycle, known limitations (staging-only, no cancel) |
| [invoicing.md](invoicing.md) | The `invoice` module — PDF generation, race-free sequential numbering, and the removed SAGA export (what's still here vs what was deleted) |
| [fx-rate.md](fx-rate.md) | The `fx-rate` module — BNR rate fetching, markup, rounding, in-memory cache caveats |
| [auth-and-notifications.md](auth-and-notifications.md) | `email-code-verification`, Google OAuth, `smtp-notifications`, `search` (Meilisearch + Postgres fallback) |
| [workflows.md](workflows.md) | Custom workflow catalogue by domain, plus a full walkthrough of `validate-cart-completion` (approval gate + spending-limit check) |
| [api-reference.md](api-reference.md) + [openapi.yaml](openapi.yaml) | Every custom admin/store route: auth, params, request/response examples, and a machine-readable OpenAPI 3.0 spec |
| [setup.md](setup.md) | Local dev setup: prerequisites, env vars (names/purpose only, no secrets), running both services, testing each integration in dev, test suites |

## What this project does *not* have

Worth stating plainly, since the shape of a Medusa B2B store makes these easy to assume:

- **No card payment provider.** PayU was built, then fully removed by owner request
  (`documentatie/36`). Checkout only supports cash-on-delivery (`pp_system_default`).
- **No direct ANAF/SPV e-Factura integration**, and none is planned in this repo — see
  `decisions.md` ADR-3. Electronic invoicing is meant to happen via the accountant's SAGA
  software, not this codebase; the SAGA export step that would feed SAGA was itself removed
  (`documentatie/37`) and would need to be rebuilt before that pipeline works end to end.
- **No per-courier (Fan Courier/Cargus/Sameday) integrations** — one aggregator, Colete
  Online, and its production API path isn't implemented yet (staging only).

## Maintaining these docs

These files describe code, not process — update the relevant file(s) when the module,
route, or workflow they describe changes. This is separate from (and doesn't replace) this
repo's `documentatie/` + `rollback/` requirement in `CLAUDE.md` for tracking *why* a change
was made; `docs/` is the standing reference for *what exists now*.

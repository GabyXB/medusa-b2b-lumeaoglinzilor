# backend-glue — links, subscribers, jobs, scripts, lib, utils, types + `medusa-config.ts`

Tot ce leagă modulele custom de core Medusa și de infrastructură.

## `backend/medusa-config.ts`

Punctul central de configurare. Înregistrează modulele custom „normale" (company, quote, approval,
legal-page, contact-info, invoice, fx-rate, + `search` gated pe `MEILISEARCH_*`) + provider-ele
(smtp-notifications, email-code-verification, colete-online). Decide storage (S3 nou / MINIO legacy
/ local disk) prin `getFileStorageProviders()`.
Toggle Redis vs in-memory pentru event bus / cache / workflow engine (avertisment în producție fără `REDIS_URL`).
`authMethodsPerActor`: admin doar `emailpass`, customer `emailpass` + `google` (securitate task 16 / §5.9).

## `src/links/**` — module links (relații fără foreign keys)

| Fișier | Leagă |
|---|---|
| `links/company-carts.ts` | `Company` ↔ `Cart` (cart-ul aparține unei companii). |
| `links/order-company.ts` | `Order` ↔ `Company`. |
| `links/employee-customer.ts` | `Employee` ↔ `Customer`. |
| `links/company-customer-group.ts` | `Company` ↔ `CustomerGroup` (prețuri de grup). |
| `links/company-approval-setting.ts` | `Company` ↔ `ApprovalSettings`. |
| `links/cart-approvals.ts` | `Cart` ↔ `Approval`. |
| `links/cart-approval-status.ts` | `Cart` ↔ `ApprovalStatus` (status agregat). |
| `links/quote-links.ts` | `Quote` ↔ draft order / cart / customer. |
| `links/invoice-order.ts` | `Invoice` ↔ `Order`. |
| `links/README.md` | Notă starter. |

## `src/subscribers/**` — event handlers

| Fișier | Rol |
|---|---|
| `subscribers/order-placed.ts` | La `order.placed`: rulează `generateInvoiceWorkflow` + (opțional) auto-creare AWB Colete Online. Cea mai „grea" logică din subscribers. |
| `subscribers/order-fulfillment-created.ts` | La creare fulfillment cu provider Colete Online: trimite emailul AWB (subiect + antet "Comanda dvs. este pe drum!"), cu lista de produse/totaluri + factura PDF atașată (re-preluate idempotent via `generateInvoiceWorkflow`, factura fiind deja creată de `order-placed.ts`). |
| `subscribers/delivery-created.ts` | Trimite email „comanda a fost livrată" clientului. |
| `subscribers/auth-verification-requested.ts` | Trimite emailul cu codul de verificare (leagă `email-code-verification` de `smtp-notifications`). |
| `subscribers/auth-password-reset.ts` | Trimite emailul de resetare parolă (customer + user). |
| `subscribers/customer-deleted.ts` | Cleanup: șterge identitatea auth și link-urile la ștergerea unui customer. |
| `subscribers/user-deleted.ts` | Fallback pentru revocare token la ștergere admin (fix C.11) — doar pentru ștergeri care NU trec prin `DELETE /admin/users/:id` (ex. script custom pe `deleteUsersWorkflow` direct). Ruta standard e acoperită sincron de `api/middlewares/revoke-token-on-user-delete.ts`. |
| `subscribers/promotion-deleted.ts` | Curăță link-urile `cart_promotion` orfane după soft-delete de promoție (fix crash storefront, 2026-09-09). |
| `subscribers/product-search-sync.ts` | `product.{created,updated,deleted}` → resync produsul în indexul MeiliSearch (task 25). No-op fără config. |
| `subscribers/README.md` | Notă starter. |

## `src/jobs/**` — scheduled jobs

| Fișier | Rol |
|---|---|
| `jobs/sync-colete-online-order-status.ts` | Cron: interoghează statusul AWB la curier și marchează fulfillment-urile ca shipped/delivered în Medusa. |
| `jobs/reindex-search.ts` | Cron `0 3 * * *`: rebuild complet al indexului MeiliSearch (plasă de siguranță pt evenimente pierdute). No-op fără config. |
| `jobs/README.md` | Notă starter. |

## `src/scripts/**` — rulate manual (`medusa exec`) sau la build

| Fișier | Rol |
|---|---|
| `scripts/postBuild.js` | Rulat după `medusa build` (copiere assets / pași post-build). |
| `scripts/create-ro-region.ts` | Creează regiunea România (RON). |
| `scripts/add-ron-prices.ts` | Adaugă prețuri RON pe price set-uri existente. |
| `scripts/seed-legal-pages.ts` | Seed pagini legale implicite. |
| `scripts/setup-colete-online-shipping.ts` | Creează shipping options pentru provider-ul Colete Online. |
| `scripts/fix-inventory-item-titles.ts` | Backfill titluri inventory items. |
| `scripts/restore-inventory-items.ts` | Recreează inventory items lipsă pentru variante. |
| `scripts/cleanup-orphaned-cart-promotions.ts` | Varianta one-shot a fix-ului din `promotion-deleted` subscriber. |
| `scripts/reindex-search.ts` | Rebuild complet al indexului MeiliSearch. Rulează O DATĂ după prima configurare (`pnpm medusa exec ./src/scripts/reindex-search.ts`). |

## `src/migration-scripts/**`

| Fișier | Rol |
|---|---|
| `migration-scripts/initial-data-seed.ts` | Seed de date inițiale (rulat la primul boot pe Railway prin `init-backend`). |

## `src/lib/**`

| Fișier | Rol |
|---|---|
| `lib/storage-config.ts` | `getFileStorageProviders()` — alege S3 / MINIO / local disk după env; folosit de `medusa-config.ts`. |
| `lib/assert-env.ts` | `assertEnv()` — fail-fast la boot (din `medusa-config.ts`): variabile critice lipsă, secrete demo/scurte/identice. Securitate §5.1 / bug B1. |
| `lib/invoice-config.ts` | Config factură env-driven (`INVOICE_*`): date emitent, serie, TVA, format număr. |
| `lib/romanian-counties.ts` | Listă statică județe RO. |
| `lib/ensure-emailpass-identity.ts` | Helper: creează/asigură o identitate auth `emailpass` pentru un customer (folosit de rutele set/change parolă/email). |
| `lib/password-policy.ts` | Regula unică de parolă (min 8 + o cifră) — `isValidPassword()`, `PASSWORD_ERROR_RO`. Folosită de `api/auth/middlewares.ts`, `api/admin/customers/validators.ts` și widget-ul Admin `customer-account-actions-widget.tsx`. Mirror pe storefront: `storefront/src/lib/util/password-policy.ts`. §53. |
| `lib/revoked-admin-token.ts` | Prefix cheie cache (`revoked-admin-auth:`) + TTL (86400s = `jwtExpiresIn` implicit) pentru fix-ul de revocare token la ștergere admin (C.11). Folosit de `api/middlewares/revoked-admin-token.ts` + `revoke-token-on-user-delete.ts` + `subscribers/user-deleted.ts`. |
| `lib/email-contact-info.ts` | `getEmailContactInfo(container)` — citește `contact_details` (modulul `contact-info`) direct via query.graph, pentru footer-ul emailurilor tranzacționale. Fail-open (null la eroare). Folosit de toate subscriberele care trimit email + `send-account-deleted-email.ts`. |

## `src/utils/**`

| Fișier | Rol |
|---|---|
| `utils/check-spending-limit.ts` | Verifică dacă un cart depășește limita de cheltuieli a angajatului (folosit în hooks). |
| `utils/get-cart-approval-status.ts` | Calculează starea de aprobare a unui cart din aprobările asociate. |

## `src/types/**`

| Fișier | Rol |
|---|---|
| `types/index.ts` | Barrel export. |
| `types/{approval,company,quote}/{http,module,query,service,index}.ts` | Tipuri partajate per domeniu: payload HTTP, DTO modul, forme de query, semnături service. |
| `types/shipping-options/{http,index}.ts` | Tipuri pentru shipping options (checkout). |

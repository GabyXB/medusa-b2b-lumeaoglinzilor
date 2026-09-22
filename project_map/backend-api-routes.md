# backend-api-routes — `backend/src/api/**`

Rute HTTP Medusa (file-based routing). Convenție per domeniu: `route.ts` (handlere GET/POST/...),
`middlewares.ts` (auth/scoping), `validators.ts` (zod), `query-config.ts` (câmpuri permise la `?fields=`).
Segmentele `[id]` / `[handle]` = parametri de cale.

## Nivel rădăcină

| Fișier | Rol |
|---|---|
| `api/middlewares.ts` | Agregă middleware-urile admin + store + `authPasswordMiddlewares` într-un singur `defineMiddlewares`. |
| `api/auth/middlewares.ts` | `authPasswordMiddlewares` — `validateAndTransformBody` (regulă min 8 + cifră, `lib/password-policy.ts`) atașat pe matcherele rutelor CORE Medusa `/auth/customer/emailpass/{register,update}`. Nu un provider custom (override `emailpass` nefiabil, `medusajs/medusa#8542`) — middleware pe matcher e pattern-ul documentat oficial. §53. |
| `api/middlewares/ensure-role.ts` | Autorizare B2B fail-closed (securitate §5.3–5.4): `ensureCompanyAccess({requireAdmin?,allowBootstrap?})` — actorul e angajat (opt. admin) al firmei din `:id`, prin link employee↔customer, sursă `employee.is_admin`; `ensureCompanyAdmin()` — actorul e admin într-o firmă (`GET /store/approvals` listă); `ensureApprovalCompanyAccess()` — `POST /store/approvals/:id`, rezolvă approval→cart→company; `ensureRole()` = alias deprecated. |
| `api/middlewares/ensure-quote-owner.ts` | `ensureQuoteOwner()` — `/store/quotes/:id*`: oferta trebuie să aibă `customer_id` == actorul autentificat (fail-closed). Securitate §5.4 / Faza 3.1. |
| `api/middlewares/revoked-admin-token.ts` + `revoke-token-on-user-delete.ts` | Revocare instant a JWT-ului la ștergere admin (fix C.11, `task_owner/02`). `ensureTokenNotRevoked()` — pe orice `/admin/*`, verifică `auth_identity_id`-ul tokenului contra unei liste negre în cache Redis (`Modules.CACHE`), `401` dacă revocat, fail-open dacă cache indisponibil. `revokeTokenOnUserDelete()` — pe `DELETE /admin/users/:id`, scrie revocarea înainte de ștergere (sincron, evită race-ul cu `removeUserAccountWorkflow`). Chei/TTL în `lib/revoked-admin-token.ts`. |
| `api/README.md` | Notă din starter. |
| `api/key-exchange/route.ts` | **Railway glue**: expune publishable API key al store-ului ca storefront-ul să-l ia la boot. |
| `api/admin-csp-report/route.ts` | Colector CSP Report-Only pentru Admin (A.1, `planificare_2.md`). La rădăcină, nu sub `/admin`, ca să nu ceară autentificare. |

## admin — `api/admin/**`

| Fișier | Rol |
|---|---|
| `admin/middlewares.ts` | Middleware la nivel de admin (montează sub-middleware pe domenii). Global pe `/admin/*`: `ensureTokenNotRevoked()`. Pe `DELETE /admin/users/:id`: `revokeTokenOnUserDelete()`. |
| `admin/companies/route.ts`, `[id]/route.ts` | CRUD companii (listă/creare, get/update/delete). |
| `admin/companies/[id]/employees/route.ts`, `[employeeId]/route.ts` | CRUD angajați ai unei companii. |
| `admin/companies/[id]/approval-settings/route.ts` | GET/POST setări de aprobare per companie. |
| `admin/companies/[id]/customer-group/route.ts`, `[customerGroupId]/route.ts` | Leagă/dezleagă compania de un customer group (prețuri de grup). |
| `admin/companies/{middlewares,query-config,validators}.ts` | Scoping + câmpuri + scheme companii. |
| `admin/approvals/route.ts`, `[id]/route.ts` | Listă aprobări + acțiune approve/reject (admin-level). |
| `admin/approvals/{middlewares,query-config,validators}.ts` | idem pentru aprobări. |
| `admin/quotes/route.ts`, `[id]/route.ts` | Listă/detaliu oferte (admin). |
| `admin/quotes/[id]/send/route.ts` | Merchant trimite oferta către client. |
| `admin/quotes/[id]/reject/route.ts` | Merchant respinge cererea de ofertă. |
| `admin/quotes/[id]/messages/route.ts` | Postează mesaj pe firul ofertei. |
| `admin/quotes/{middlewares,query-config,validators}.ts` | idem oferte. |
| `admin/customers/[id]/company/route.ts` | Asociază un customer existent unei companii (din Admin). |
| `admin/customers/middlewares.ts` + `validators.ts` | `adminCustomersMiddlewares`: `authenticate("user")` + `validateAndTransformBody` pe `set-password` / `change-email`. Scheme Zod `.strict()`: parolă min 8 + o cifră (`lib/password-policy.ts`, max 200 anti-DoS), email `.email()` + normalizare (Faza 3.3 / §53). |
| `admin/customers/[id]/change-email/route.ts` | Schimbă emailul unui customer + sincronizează identitatea auth. Body prin `req.validatedBody`. |
| `admin/customers/[id]/set-password/route.ts` | Setează parolă pentru customer (creează identitate emailpass). Respinge parolă == email + parolă compromisă HIBP (`lib/hibp.ts`). |
| `admin/customers/[id]/send-reset-password/route.ts` | Declanșează emailul de resetare parolă pentru customer. |
| `admin/contact-info/route.ts` + `{middlewares,validators}.ts` | GET/POST date de contact magazin. |
| `admin/legal-pages/route.ts`, `[handle]/route.ts` + `{middlewares,validators}.ts` | CRUD pagini legale. |
| `admin/fx-rate/convert/route.ts` + `validators.ts` | Convertește o sumă între valute la curs BNR (folosit de butonul „Preț automat"). |
| `admin/orders/[id]/invoice/route.ts` | Generează/descarcă PDF factură pentru o comandă; regenerare la nevoie. |
| `admin/products/[id]/variants/inventory-items/batch/route.ts` | Batch link/unlink inventory items la variante (folosit de tool-urile de stoc din Admin). |

## store — `api/store/**`

| Fișier | Rol |
|---|---|
| `store/middlewares.ts` | Middleware la nivel de store (montează sub-middleware pe domenii). |
| `store/companies/route.ts`, `[id]/route.ts` | Compania clientului logat (GET/POST update). `DELETE` eliminat (securitate §5.4 — doar din Admin). |
| `store/companies/[id]/employees/route.ts`, `[employeeId]/route.ts` | Gestiune angajați de către company-admin. |
| `store/companies/[id]/approval-settings/route.ts` | Citește/scrie setările de aprobare (company-admin). |
| `store/companies/{middlewares,query-config,validators}.ts` | Scoping: doar propria companie. |
| `store/approvals/route.ts`, `[id]/route.ts` + `{middlewares,query-config,validators}.ts` | Listă/acțiune aprobări la nivel de client (approve/reject cart). |
| `store/quotes/route.ts`, `[id]/route.ts` | Client: creează cerere de ofertă / listă / detaliu. |
| `store/quotes/[id]/accept/route.ts`, `reject/route.ts` | Client acceptă/respinge oferta. |
| `store/quotes/[id]/preview/route.ts` | Preview order-ul rezultat din ofertă înainte de acceptare. |
| `store/quotes/[id]/messages/route.ts` | Mesaj pe firul ofertei (client). |
| `store/quotes/{middlewares,query-config,validators}.ts` | idem oferte store. |
| `store/carts/[id]/approvals/route.ts` | Starea de aprobare a unui cart. |
| `store/carts/[id]/line-items/bulk/route.ts` | Adăugare bulk de linii în cart (bulk order / cart-to-CSV invers). |
| `store/carts/{middlewares,query-config,validators}.ts` | Scoping cart + scheme. |
| `store/customers/middlewares.ts` | Middleware customers store. |
| `store/customers/google-link/route.ts` | Leagă un cont Google de un customer existent (account linking). |
| `store/customers/me/verification-status/route.ts` | Spune dacă emailul clientului e verificat (gating UI). |
| `store/contact-info/route.ts` | Date de contact publice (pentru pagina Contact / footer). |
| `store/legal-pages/[handle]/route.ts` | Conținut pagină legală publică. |
| `store/campaigns/active/route.ts` | Campania activă (banner homepage). |
| `store/search/route.ts` | `GET ?q=&limit=&offset=` — proxy public către modulul `search` (MeiliSearch, task 25 Faza B); fallback Postgres `title $ilike %q%` când modulul e off. Întoarce hit-uri „ușoare" (id/handle/title/thumbnail), fără preț. |
| `store/colete-online/counties/route.ts`, `cities/route.ts` + `middlewares.ts` | Județe/orașe din API-ul curierului (dropdown checkout). |
| `store/free-shipping/prices/route.ts`, `utils.ts`, `validators.ts`, `middlewares.ts` | Calcul prag/valoare transport gratuit pentru nudge-ul din cart. `authenticate` cu `allowUnauthenticated` + un client logat poate cere doar propriul `cart_id` (403 altfel — Faza 3.4). |
| `store/orders/[id]/shipping-info/route.ts` + `middlewares.ts` | Info livrare + AWB/tracking pentru pagina de comandă. |

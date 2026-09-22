# backend-modules — `backend/src/modules/**`

Module custom Medusa. Fiecare are `index.ts` (`Module(...)` sau `ModuleProvider(...)` + constanta cu numele),
`service.ts`, de obicei `models/` + `migrations/`. Modulele B2B sunt izolate de core Medusa; relațiile trec
prin `src/links/*.ts` (vezi `backend-glue.md`). Toate sunt înregistrate în `backend/medusa-config.ts`.

## company — companii, angajați, limite de cheltuieli (B2B starter)

| Fișier | Rol |
|---|---|
| `company/index.ts` | `COMPANY_MODULE = "company"`; înregistrează `CompanyModuleService`. |
| `company/service.ts` | `MedusaService({ Company, Employee })` — CRUD generat, fără logică custom. |
| `company/models/company.ts` | Model `Company` (nume, date fiscale, adresă, `spending_limit_reset_frequency`, valută). |
| `company/models/employee.ts` | Model `Employee` (link către customer, `spending_limit`, `is_admin`, `raw_permissions`). |
| `company/models/index.ts` | Re-export modele. |
| `company/types/common.ts`, `types/mutations.ts` | Tipuri interne modul (DTO create/update). |
| `company/migrations/*` | Migrări schema company/employee (`Migration2024*`, `Migration20250107*`, `Migration20260825145937.ts`). `.snapshot-*.json` = snapshot-uri MikroORM. |

## quote — oferte / request-for-quote / order editing (B2B starter)

| Fișier | Rol |
|---|---|
| `quote/index.ts` | `QUOTE_MODULE = "quote"`. |
| `quote/service.ts` | `MedusaService({ Quote, Message })` — fără logică custom (logica e în workflows). |
| `quote/models/quote.ts` | Model `Quote` (status, draft order asociat, customer, company). |
| `quote/models/message.ts` | Model `Message` — fir de mesaje pe ofertă (customer ↔ merchant). |
| `quote/models/index.ts` | Re-export. |
| `quote/migrations/*` | `Migration20241010104109.ts`, `Migration20250107125203.ts` + snapshots. |

## approval — fluxuri de aprobare (companie + admin) (B2B starter)

| Fișier | Rol |
|---|---|
| `approval/index.ts` | `APPROVAL_MODULE = "approval"`. |
| `approval/service.ts` | `MedusaService({ Approval, ApprovalSettings, ApprovalStatus })` + helper-e de status. |
| `approval/models/approval.ts` | O cerere de aprobare pe un cart (tip: admin / company-admin, status, handled_by). |
| `approval/models/approval-settings.ts` | Setări per companie: `requires_admin_approval`, `requires_sales_manager_approval`. |
| `approval/models/approval-status.ts` | Status agregat de aprobare per cart (cache al stării). |
| `approval/models/index.ts` | Re-export. |
| `approval/migrations/*` | `Migration20250107..20250130` + `.snapshot-b2b-debug.json`. |

## invoice — facturare PDF (custom, task 08 Faza 1)

| Fișier | Rol |
|---|---|
| `invoice/index.ts` | `INVOICE_MODULE = "invoice"`. |
| `invoice/service.ts` | `MedusaService({ Invoice, InvoiceCounter })` + numerotare atomică (`@InjectManager`/`@MedusaContext`) — alocă următorul număr de factură pe serie. |
| `invoice/models/invoice.ts` | Model `Invoice` (număr, serie, order_id, total, path fișier stocat, date emitent/client). |
| `invoice/models/invoice-counter.ts` | Contor secvențial per serie/an. |
| `invoice/models/index.ts` | Re-export. |
| `invoice/pdf.ts` | Generare PDF cu pdfkit (layout factură RO, TVA, font DejaVu embed). |
| `invoice/assets/dejavu-sans.ts`, `dejavu-sans-bold.ts` | Font DejaVu Sans base64 (diacritice RO în PDF). |
| `invoice/assets/README.md` | Note despre sursa/licfor font. |
| `invoice/migrations/Migration20260827160000.ts` | Schema invoice + invoice_counter. |

Related: `src/workflows/invoice/`, `src/subscribers/order-placed.ts`, `src/lib/invoice-config.ts`, `src/api/admin/orders/[id]/invoice/route.ts`, widget `order-invoice-widget.tsx`.

## fx-rate — cursuri valutare BNR pentru prețuri multi-valută (custom, task 12)

| Fișier | Rol |
|---|---|
| `fx-rate/index.ts` | `FX_RATE_MODULE = "fx_rate"`. |
| `fx-rate/service.ts` | Fetch curs BNR + cache in-process (1 zi) + `FX_MARKUP = 0.02` (adaos risc valutar); convertește sume. |
| `fx-rate/bnr-client.ts` | Client HTTP pentru feed-ul XML BNR; parsează ratele. |
| `fx-rate/rounding.ts` | `roundMerchantFavoring` — rotunjire în favoarea comerciantului. |
| `fx-rate/currencies.ts` | Lista valutelor suportate. |
| `fx-rate/__tests__/bnr-client.unit.spec.ts`, `rounding.unit.spec.ts` | Teste unitare. |

Related: `src/api/admin/fx-rate/convert/route.ts`, `src/admin/lib/auto-price-injector.ts` (butonul „⇄ Preț automat").

## colete-online — curier RO (AWB, tracking) — fulfillment provider (custom)

| Fișier | Rol |
|---|---|
| `colete-online/index.ts` | `ModuleProvider(Modules.FULFILLMENT, ...)` + `createColeteOnlineClient(container)` helper. |
| `colete-online/client.ts` | Client HTTP API Colete Online (creare AWB, tracking, orașe/județe). |
| `colete-online/fulfillment-service.ts` | `AbstractFulfillmentProviderService` — opțiuni livrare, creare/anulare fulfillment, documente AWB. |
| `colete-online/status.ts` | `classifyColeteOnlineStatus` — mapează statusurile curierului în stări Medusa (shipped/delivered). |

Related: `src/jobs/sync-colete-online-order-status.ts`, `src/subscribers/order-fulfillment-created.ts`, `src/subscribers/delivery-created.ts`, `src/api/store/colete-online/*`, `src/scripts/setup-colete-online-shipping.ts`, widget `order-courier-widget.tsx`.

## search — căutare produse full-text (MeiliSearch) (custom, task 25)

| Fișier | Rol |
|---|---|
| `search/index.ts` | `SEARCH_MODULE = "search"`; re-exportă `isSearchConfigured`. Înregistrat în `medusa-config.ts` DOAR dacă `MEILISEARCH_HOST` + `MEILISEARCH_API_KEY` sunt setate. |
| `search/client.ts` | Client MeiliSearch lazy (dynamic `import()` — pachetul e ESM, backend-ul CJS); `isSearchConfigured()` = check env. |
| `search/settings.ts` | `PRODUCT_INDEX` + `PRODUCT_INDEX_SETTINGS` — searchable (titlu, descriere, colecție, categorii, tag-uri, SKU), filterable (`status`, `category_ids`, `collection_id`, `option_shape` — pregătit pentru task 5), sortable, typo-tolerance. |
| `search/product-document.ts` | `PRODUCT_GRAPH_FIELDS` + `toProductDocument()` — mapează un produs (din `query.graph`) în doc plat pentru index; extrage `option_shape` din opțiunea „Formă"/„Shape". |
| `search/service.ts` | `SearchModuleService` (fără model): `isEnabled`, `ensureIndex`, `upsertProducts` (doar `published`), `removeProducts`, `clear`, `search(q, {limit,offset,filter})`. |
| `search/reindex.ts` | `reindexAllProducts(container)` — rebuild complet paginat; folosit de script + job. |

Related: `src/subscribers/product-search-sync.ts`, `src/jobs/reindex-search.ts`, `src/scripts/reindex-search.ts`, `docker-compose.yml` (serviciu `meilisearch`), `src/api/store/search/route.ts` (rută publică), storefront `lib/data/search.ts` + `app/[countryCode]/(main)/search/page.tsx` + `modules/layout/components/search-bar/`. Faza B DONE 2026-09-10. Faza C (autocomplete) = TODO. Fără migrare (fără model).

## smtp-notifications — email transacțional (Nodemailer) — notification provider (custom)

| Fișier | Rol |
|---|---|
| `smtp-notifications/index.ts` | `ModuleProvider(Modules.NOTIFICATION, ...)`. |
| `smtp-notifications/service.ts` | `AbstractNotificationProviderService` peste Nodemailer (transport SMTP Brevo, `from` cu nume afișat din `SMTP_FROM_NAME`, `text` plain-text auto-generat din html, atașamente — ex. PDF factură). |
| `smtp-notifications/templates.ts` | `renderTemplate` + șabloane HTML email, design „Vitrina" (culori/font din `storefront/tailwind.config.js`): antet închis + card deschis + footer cu date de contact (`contact_info`, vezi `lib/email-contact-info.ts` în `backend-glue.md`). Șabloane: confirmare comandă, AWB („Comanda dvs. este pe drum!" — include produse/totaluri + factură atașată), resetare parolă, verificare, livrare, cont șters. |

## email-code-verification — cod de verificare email la înregistrare — auth provider (custom)

| Fișier | Rol |
|---|---|
| `email-code-verification/index.ts` | `ModuleProvider(Modules.AUTH, ...)`. |
| `email-code-verification/service.ts` | Provider auth care emite/validează cod numeric (hash + expirare); emite event de „verification requested". |

Related: `src/subscribers/auth-verification-requested.ts`, `src/api/store/customers/me/verification-status/route.ts`, storefront `verify-email-pending`.

## contact-info — date de contact ale magazinului editabile din Admin (custom)

| Fișier | Rol |
|---|---|
| `contact-info/index.ts` | `CONTACT_INFO_MODULE = "contactInfo"`. |
| `contact-info/service.ts` | `MedusaService({ ContactDetails })`. |
| `contact-info/models/contact-info.ts` | Model singleton cu telefon, email, adresă, program, rețele sociale. |
| `contact-info/migrations/Migration20260908150000.ts` | Schema. |

Related: `src/workflows/contact-info/`, `src/api/{admin,store}/contact-info/*`, admin route `contact-info/page.tsx`, storefront `modules/contact`.

## legal-page — pagini legale (Termeni, Confidențialitate) editabile din Admin (custom)

| Fișier | Rol |
|---|---|
| `legal-page/index.ts` | `LEGAL_PAGE_MODULE = "legalPage"`. |
| `legal-page/service.ts` | `MedusaService({ LegalPage })`. |
| `legal-page/models/legal-page.ts` | Model (handle, titlu, conținut HTML/MD, updated_at). |
| `legal-page/migrations/Migration20260827120000.ts` | Schema. |

Handle-uri folosite: `terms`, `gdpr`, `cookies` (modelul e handle-agnostic — un handle nou cere doar intrare în `seed-legal-pages.ts` + label în admin `page.tsx`).

Related: `src/workflows/legal-page/`, `src/api/{admin,store}/legal-pages/*`, admin route `legal-pages/page.tsx`, `src/scripts/seed-legal-pages.ts`, storefront `modules/legal` + rute `privacy-policy`/`terms-of-sale`/`cookie-policy`.

## Alte

| Fișier | Rol |
|---|---|
| `modules/README.md` | Notă din starter despre pattern-ul de modul. |

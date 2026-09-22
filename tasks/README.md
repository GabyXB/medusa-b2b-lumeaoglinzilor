# Tasks — backlog de decizie

Fiecare fișier = un task independent, needeschis încă. Alege pe care le facem;
la fiecare urmează procesul normal: roadmap + aprobare înainte de editări, ROLLBACK înainte de cod.

**Grupuri de lucru active (foldere):**
- `task_2026-09-09/` — buton „preț automat" inline lângă câmpurile de preț (reimplementare task 12 pasul c) + analiză consolidare regiune România (decizie owner necesară) + rollback esențial. Vezi `task_2026-09-09/README.md`.

| # | Fișier | Task | Zonă |
|---|--------|------|------|
| 01 | `01-stoc-vizibil-website.md` | Stoc vizibil pe storefront — **IMPLEMENTAT, de verificat live** | storefront |
| 02 | `02-cautare-specifica-categorie.md` | Căutare/filtre specifice categoriei — **IMPLEMENTAT + confirmat** | storefront |
| 03 | `03-buton-oferta-popup.md` | Traducere flux Oferte (pop-up-uri + `/account/quotes`) — **IMPLEMENTAT, de verificat** | storefront |
| 04 | `04-validare-date-input.md` | Validare formulare (telefon internațional, email, cod poștal, CUI) — **IMPLEMENTAT, de verificat live** | storefront |
| 05 | `05-pagini-legale-termeni-gdpr.md` | Pagini Termeni & Condiții + GDPR | storefront/backend |
| 06 | `06-livrare-confirmata-manual.md` | Livrare manuală în admin: email + 2 stări (verde/mov) | backend + admin |
| 07 | `07-plan-securitate.md` | Plan de verificare securitate — **PLAN LIVRAT** (`SECURITATE.md`); implementare P0/P1/P2 TODO | doc |
| 08 | `08-generare-factura-comanda.md` | Factură PDF + export SAGA la finalul comenzii — **Faza 1 IMPLEMENTATĂ**; Faza 2 (export XML SAGA per comandă) **IMPLEMENTATĂ 2026-09-21, verificată prin import real**; Faza 3 (e-Factura ANAF) **ANULATĂ ca integrare proprie** — contabilul o face din SAGA C nativ; Faza 4 (export catalog produse SAGA, CSV) **IMPLEMENTATĂ 2026-09-21, verificată prin import real** | backend + admin + storefront |
| 09 | `09-checkout-email-awb.md` | Email confirmare + factură; AWB automat + email #2; factură & AWB vizibile în storefront — **IMPLEMENTAT, de verificat live** | backend + storefront |
| 10 | `10-google-auth.md` | Login cu Google (`@medusajs/medusa/auth-google`) + linking cont + fix rute admin — **IMPLEMENTAT ȘI FUNCȚIONAL** (verificat live) | backend + storefront |
| 11 | `11-footer-contact-public.md` | Footer links (Facebook, Instagram, adresă/Maps, telefon, email, program) + pagină `/contact` editabilă din Admin — **IMPLEMENTAT (2026-09-08)**, de verificat live | storefront + backend |
| 12 | `12-pret-automat-multi-valuta.md` | Buton „preț automat" la creare produs: curs valutar BNR + rotunjire în favoarea comerciantului — **IMPLEMENTAT (2026-09-09)**: modul `fx-rate` + `POST /admin/products/:id/auto-price` + widget-card (§27) + buton inline în grila de prețuri prin injecție DOM (§28, `GET /admin/fx-rate/convert`) — **verificat live 2026-09-09, închis**. Lanțul vechi (POST + workflow + widget-card) șters. | admin + backend |
| 13 | `13-register-tip-client.md` | Register fizică/juridică — **DONE** (2026-09-14, corectat din PARKED stale): flux complet cu creare automată Company+Employee, IBAN opțional + plătitor TVA, corelare CUI/Reg.Com. cu factura | storefront + backend |
| 14 | `14-bug-client-orders-eroare.md` | **BUG FIXAT ȘI VERIFICAT** (2026-09-07) — clientul persoană fizică nu-și vedea comenzile (`retrieveCompany(undefined)`) | storefront |
| 15 | `15-bug-curier-posta-romana-admin.md` | **BUG FIXAT ȘI VERIFICAT** (2026-09-07) — AWB/curier greșit: `colete_online_service_id` pierdut în `validateFulfillmentData` | backend |
| 16 | `16-remove-google-auth-admin.md` | **DONE ȘI VERIFICAT** (2026-09-07) — `authMethodsPerActor` lipsea, Google era activ și pe `/auth/user/*`; acum admin = doar emailpass | backend |
| 17 | `17-analytics-admin.md` | Analytics self-host **Umami** în Admin + tracking storefront — **IMPLEMENTAT (2026-09-07)**, de verificat live (`testare.md` §3). Docker + nginx `analytics.localhost`, pagină + widget Admin, SSO din sesiunea admin. Doc: `documentatie/10-analytics-umami.md` §22 | admin + infra + storefront |
| 18 | `18-termeni-gdpr-editabil-admin.md` | T&C + GDPR din `.md`, editabile din Admin — extinde task 05 — **infra DONE**; conținut nou (T&C/GDPR/Cookies, RO) redactat de Claude 2026-09-15, de completat cu date firmă + de lipit în Admin | backend + admin |
| 19 | `19-search-autocomplete-judet-oras.md` | Autocomplete județ + oraș + Bloc/Scară/Etaj/Apartament + cod poștal — **IMPLEMENTAT (2026-09-08)**, de verificat live. Doc: `documentatie/11-autocomplete-adresa-cod-postal.md` §23 | storefront + backend |
| 20 | `20-promotii-campanii-vouchere.md` | Promoții / campanii / vouchere — coduri, reduceri automate și reducere per produs erau deja funcționale; **banner campanie homepage IMPLEMENTAT (2026-09-08)**, de verificat live. Doc: `documentatie/12-promotii-campanii-banner.md` §24 | storefront + admin |
| 21 | `21-optimistic-ui-ssr.md` | Optimistic UI + verificare SSR — **COMPLET (2026-09-10)**. Partea 1 (optimistic cart/promo) implementată; Partea 2 (SSR) verificată (doc §29): prod = `next start` compilat, scripturile locale pornesc `next dev`. Wishlist exclus (owner). Doc: `documentatie/17-ssr-optimistic-ui.md` | storefront |
| 22 | `22-seo-performanta.md` | Checklist SEO/perf: meta, sitemap, robots, 404, alt text, footer links, copyright, mobile... | storefront |
| 23 | `23-subdomenii-email-crm.md` | Migrare pe domeniu propriu — **FĂCUTĂ**. Email — **DECIS (2026-09-14)**: Gmail normal (`lumeaoglinzilor@gmail.com`) pentru uman + relay Brevo pentru automate din Medusa; niciun mail self-hosted. De implementat: cont Brevo + `.env` + test live. CRM rămâne TODO, separat | infra/doc |
| 24 | `24-functii-cont-neimplementate.md` | Implementare funcții „Contul meu" — Partea A (schimbare parolă) **DONE**; Partea B (invită angajat) **MUTATĂ** în `posibil_todo/invite-employee-b2b.md` (task 30) | storefront + backend |
| 25 | `25-cautare-produse-meilisearch.md` | Căutare produse (MeiliSearch) — **DONE** (Faza A infra + B rută/nav storefront + C autocomplete, toate implementate și verificate live 2026-09-10, vezi `documentatie/18-cautare-produse-meilisearch.md`) | backend + infra + storefront |
| 26 | `26-dropdown-judet-oras-register-juridica.md` | Dropdown județ/oraș la register persoană juridică (reuse task 19) — **DONE (2026-09-12)**, `checkout` neatins, `company_country` neschimbat | storefront |
| 27 | `27-buton-email-gresit-cod-verificare.md` | Buton „email greșit?" + țară pe pagina de cod (după register) — **DONE (2026-09-12)**, verificat live cu email real | storefront |
| 28 | `28-redesign-pagina-profil.md` | Redesign pagina de profil / cont client (`/impeccable`) | storefront (design) |
| 29 | `29-stergere-cont-gdpr.md` | Ștergere cont self-service (GDPR art. 17) — **DONE (2026-09-12)**, verificat live end-to-end (inclusiv ștergere companie când era admin) | storefront + backend |
| 30 | `30-eliminare-invite-employees.md` | Eliminare secțiune „Invite Employees" din storefront — **DONE (2026-09-12)**, plan mutat în `posibil_todo/invite-employee-b2b.md` | storefront |
| 31 | `31-poarta-pin-prelansare.md` | Poartă PIN pre-lansare storefront (`SITE_ACCESS_ENABLED`/`SITE_ACCESS_PIN`) — **DONE (2026-09-12)**, activată live pe domeniul real (`SITE_ACCESS_ENABLED=true`) | storefront |
| 32 | `32-idor-employee-employee-id.md` | **P0 SECURITATE — DONE (2026-09-12)** — IDOR pe angajați firmă fixat (4 atacuri blocate, verificat live) + protecție „ultimul admin" (nu se poate șterge/retrograda, la nivel de workflow) | backend |
| 33 | `33-bimi-logo-email.md` | BIMI — logo lângă emailurile automate (Gmail/Yahoo/Apple Mail) — blocat pe logo (owner) + decizie DMARC `p=quarantine`/`reject` (acum `p=none`) | infra/doc |
| 34 | `34-payu-cee-payment-provider.md` | Payment provider PayU CEE/Europe (România, OpenPayU) — **PLAN LIVRAT** (research complet: 84 pagini docs + 2 implementări de referință). Prerequisite: cont PayU + shop RON + POS REST API (taxă de activare, sumă nepublicată — cere ofertă comercială PayU). Implementare TODO, de confirmat plan | backend |
| 35 | `35-bug-brave-culori-imagini.md` | **BUG TODO** — pe Brave, culorile accent (bej) apar albe și imaginile de produs nu se încarcă; pe Chrome e ok. Neinvestigat. | storefront |
| 36 | `36-unealta-vezi-pe-perete.md` | Rework unealtă "vezi pe peretele tău": decupare poză pe fundal alb, lățime+înălțime perete, 4 scenarii cameră (SVG), mărime legată de varianta selectată — **A+B+C IMPLEMENTAT (2026-09-22), D decupare fundal amânat**, separat de task 28, deblochează implementarea PDP fără el | storefront |

Securitate (nu tasks separate): folderul `securitate/` (split din `old_SECURITATE.md`, cuprins
în `securitate/README.md`, §18 = „Mapare puncte cerute → status") + `testare.md` la rădăcină
(testare funcțională + testare securitate) — vezi task 07.

Status (2026-09-08): 14 + 15 FIXATE ȘI VERIFICATE. 16 DONE ȘI VERIFICAT. 13 PARKED.
04, 08 Faza 1, 09 (Partea 1+2), 11, 17, 19, 20 (banner) implementate, de verificat live.
08 Faza 2 (export SAGA facturi) și Faza 4 (export catalog produse SAGA, CSV) implementate și
verificate 2026-09-21. 08 Faza 3 (e-Factura ANAF) anulată ca integrare proprie (contabil, din
SAGA nativ). Restul `TODO`.

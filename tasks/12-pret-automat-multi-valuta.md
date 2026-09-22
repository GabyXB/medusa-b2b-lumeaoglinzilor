# 12 — Buton „preț automat" multi-valută la creare produs

Status: DONE — modulul `fx-rate` (§27) + buton inline „⇄ Preț automat" în grila
de prețuri per variantă (§28, `tasks/task_2026-09-09/01`), verificat live
2026-09-09. Prima iterație (rută POST + workflow + widget-card) **ștearsă** la
cererea owner-ului — vezi §27.2. Butonul umple doar golurile, fără popup;
merge la creare + editare preț variantă.

## Răspunsuri primite (owner, 2026-09-08)
1. Sursă curs: **BNR**, confirmat.
2. Monede active: **RON, EUR, USD**.
3. Markup: **+2%** peste cursul BNR.
4. Rotunjire: **în favoarea comerciantului** (în sus, pas 0.25), confirmat.
5. UI: buton pe toate ecranele produsului, indiferent de limbă.
6. Conversia se aplică pe **prețul cu TVA inclus** (prețul salvat, exact cum
   e stocat azi — nicio schimbare de tratament TVA față de `critici_remediation`).

**IMPORTANT — precizare owner (2026-09-08, mesaj ulterior):** butonul trebuie
să completeze automat celelalte monede pornind de la **UN SINGUR preț deja
introdus de comerciant într-un input existent** (câmpul de preț per variantă
din Admin) — NU dintr-un input separat/duplicat într-un widget calculator.
Design-ul din pasul (b) de mai jos respectă deja asta: `computeAutoPriceProposals`
citește prețul existent salvat pe variantă (din price set), nu cere un
amount re-tastat. Rămâne de respectat strict și în widget (pasul c).

## Progres

### Pasul (a) — DONE: modulul `fx-rate`
`backend/src/modules/fx-rate/`:
- `rounding.ts` — `roundMerchantFavoring(amount, step=0.25)`, pe cenți întregi
  (evită erori de virgulă mobilă). Acoperă exemplele din task (12.11→12.25 etc).
- `bnr-client.ts` — fetch + parse XML BNR, regex pe `<Rate currency="..." multiplier="...">valoare</Rate>`,
  fără dependență nouă de parser XML.
  **URL corect, verificat live: `https://curs.bnr.ro/nbrfxrates.xml`**
  (NU `www.bnr.ro/nbrfxrates.xml` — acela redirectează acum spre homepage HTML,
  ar fi picat silențios). `fetchBnrRates` aruncă eroare explicită dacă
  răspunsul are 0 tag-uri `<Rate>` (cache gol tăcut = bug greu de depistat).
- `service.ts` — `FxRateService`: cache in-memory 24h, `convert(amount, from, to, step)`
  pivotează prin RON, aplică markup-ul `FX_MARKUP = 0.02`, rotunjește la final.
- `index.ts` — modul Medusa înregistrat ca `fx_rate` (fără model/persistență —
  doar serviciu). Wired în `backend/medusa-config.ts` (import + intrare în `modules`).
- Teste: `__tests__/rounding.unit.spec.ts` (7 teste) + `__tests__/bnr-client.unit.spec.ts`
  (2 teste, cu fragment XML real BNR ca fixture) — toate trec.
- Verificat: `tsc --noEmit` curat, `TEST_TYPE=unit pnpm jest src/modules/fx-rate` → 9/9.

### Pasul (b) — DONE: rute API admin
`backend/src/workflows/product/`:
- `steps/compute-auto-price-proposals.ts` — **read-only**. Pentru un produs,
  citește prețurile curente ale fiecărei variante (query.graph pe entity
  `variant`, fields `price_set.id`, `prices.id/currency_code/amount`), și
  pentru moneda sursă găsită deja completată, calculează prin `FxRateService`
  conversiile pentru celelalte 2 monede din `AUTO_PRICE_CURRENCIES = ["ron","eur","usd"]`.
  Raportează și `existing_price_id`/`existing_amount` per monedă țintă (pentru
  idempotență). Variantele fără preț în moneda sursă ies cu `proposals: []`.
- `steps/apply-auto-prices.ts` — **scrie efectiv**, step Medusa cu compensare.
  **Notă tehnică importantă**: `IPricingModuleService` NU expune
  `updatePrices`/`createPrices`/`deletePrices` generice (doar `PriceSet` are
  CRUD generat expus; `Price` are doar `addPrices`/`removePrices` publice —
  confirmat citind `pricing-module.d.ts`, tsc a prins asta când am presupus
  greșit inițial). Deci "update" pe un preț existent = `removePrices([id])` +
  `addPrices(...)`, nu update in-place. Compensarea reface simetric (remove
  prețul nou creat + re-`addPrices` cu suma veche).
  Idempotență (cerința din task): sare peste o monedă cu `existing_price_id`
  setat, DECÂT dacă `force: true`.
- `workflows/auto-price-product.ts` + `index.ts` — wrapper workflow (dă compensare/rollback gratis din workflow engine).

`backend/src/api/admin/products/[id]/auto-price/`:
- `route.ts` — `POST /admin/products/:id/auto-price`, body `{ source_currency, confirm?, force? }`.
  - Fără `confirm: true` → doar preview (rulează `computeAutoPriceProposals` direct, nimic scris).
  - Cu `confirm: true` → rulează `autoPriceProductWorkflow` (scrie, cu `force` opțional).
- `validators.ts` — zod, `source_currency` enum din `AUTO_PRICE_CURRENCIES`.
- `middlewares.ts` — doar `validateAndTransformBody` (autentificarea de admin
  e deja aplicată global pe tot `/admin/*` de loader-ul Medusa — verificat în
  `node_modules/@medusajs/framework/dist/http/router.js` — deci NU mai trebuie
  `authenticate()` explicit ca la `contact-info`).
  Înregistrat în `backend/src/api/admin/middlewares.ts`.
- Verificat: `tsc --noEmit` curat pe tot backend-ul. NU s-a rulat un test de
  integrare HTTP (are nevoie de DB live) — de făcut la primul test manual.

### Pasul (c) — DONE: widget admin UI
`backend/src/admin/widgets/product-auto-price-widget.tsx`, zonă `product.details`
(sub „Stoc", tiparul din `product-stock-widget.tsx`). Nu cere un input de preț
nou — respectă precizarea owner-ului:
- dropdown „Monedă sursă" (RON/EUR/USD) = moneda deja completată în grid-ul nativ;
- „Previzualizează" → `POST /admin/products/:id/auto-price` fără `confirm` → tabel
  per variantă: preț sursă detectat + prețuri propuse pentru celelalte 2 monede,
  cu marcaj „are preț manual — se sare";
- switch „Suprascrie prețurile manuale" → `force: true` (arată și „înlocuiește X");
- „Aplică" → `POST` cu `confirm: true` → toast „X aplicate, Y sărite" +
  `queryClient.invalidateQueries()` (grid-ul nativ se reîmprospătează; poate
  cere și un refresh de pagină);
- dacă nicio variantă n-are preț în moneda sursă (produs nesalvat / fără
  `price_set`): mesaj explicit, butonul „Aplică" nu apare.
Verificat: `tsc --noEmit` curat pe backend. Testare manuală pe DB live: TODO.

### Pasul (c) v2 — DONE (cod): buton inline în grila de prețuri
Cerere owner revizuită (2026-09-09, cu screenshot): butonul trebuie să fie în
bara grilei de prețuri per variantă („lângă View"), să meargă la creare produs
înainte de salvare. Widget-card-ul de mai sus nu acoperă asta (doar produse
salvate).
Implementat prin injecție DOM: `backend/src/admin/widgets/auto-price-injector-widget.tsx`
(`zone: topbar`) + `backend/src/admin/lib/auto-price-injector.ts` (`MutationObserver`
→ buton „⇄ Preț automat" în bară) + `GET /admin/fx-rate/convert`
(`backend/src/api/admin/fx-rate/convert/route.ts` — subfolderul `convert/` e
obligatoriu: în Medusa calea rutei = calea folderului).
Sursă = prima celulă de preț completată pe rând (RON→EUR→USD); completează
celelalte 2 monede; confirmare la suprascriere; curs BNR +2% +rotunjire 0.25.
Coloanele `Price Europe`/`Price România` — owner le ascunde manual din „View"
(nu prin cod). Regiune: opțiunea A, nu se schimbă nimic (vezi
`tasks/task_2026-09-09/02`).
Doc: `documentatie/16-buton-pret-automat-inline.md` §28 (+ checklist upgrade
Medusa + plan B). `tsc --noEmit` curat. Testare manuală live: TODO.

Plan inițial (păstrat ca referință):
`backend/src/admin/widgets/product-auto-price-widget.tsx`, zonă `product.details`
(ca `product-stock-widget.tsx`). **De regândit exact CUM citește widget-ul
prețul deja introdus** — Admin-ul Medusa gestionează prețurile per variantă
într-un grid/drawer nativ (nu neapărat ușor de „citit" direct din DOM sau de
injectat un buton lângă un rând anume). Variante de explorat la reluare:
- widget separat lângă grid, care citește prețul curent al variantei via
  SDK (`sdk.admin.product.retrieve` cu `variants.prices`, cum face deja
  `product-stock-widget.tsx` pentru stock) — NU printr-un input nou, ci
  arătând "am detectat X RON la varianta Y, aplic la EUR/USD?".
  Cere alegerea monedei sursă (dropdown) + apel POST fără `confirm` (preview)
  → afișare propuneri → buton „Aplică" → POST cu `confirm: true`.
- variantă mai ambițioasă (mai fidelă cerinței „lângă butonul de view"):
  injecție directă în UI-ul nativ de prețuri — de investigat dacă e fezabil
  cu zonele de widget disponibile în acest Medusa (2.17.2) sau dacă necesită
  un patch/wrapper mai complex.
- De adăugat și în storefront/documentatie o notă că butonul funcționează
  doar pe produse deja salvate (are nevoie de `price_set.id` existent) — nu
  în mijlocul wizard-ului de creare, înainte de primul save.

## Cerință

## Cerință
La crearea unui produs în Admin, completarea unui singur preț într-o monedă să poată
completa automat restul monedelor, printr-un buton „preț automat" lângă butonul de view,
care ia cursul valutar curent.
- Rotunjire automată „la virgule în favoarea comerciantului" — ex: rezultat `12.11` →
  `12.25`; `12.30` → `12.50`; `12.60` → `12.75`; `12.80` → `13.00` (rotunjire în sus la
  pasul de 0.25).

## De clarificat înainte de plan
- Sursa cursului valutar: BNR (XML oficial, gratuit, o dată/zi) vs. un API commercial?
  Recomandare: **BNR** (`https://www.bnr.ro/nbrfxrates.xml`) pentru RON; pentru perechi
  fără RON se derivă prin RON.
- Monedele active în store (RON, EUR, USD, ...?) — de citit din region/store config.
- Adaos/markup peste cursul pur (ex: +2% pentru risc valutar)? Da/nu, cât.
- Pasul de rotunjire fix `0.25` sau configurabil? Se aplică pe toate monedele sau doar RON?
- Buton pe pagina de editare variantă / listă de prețuri — care UI exact („lângă butonul de view")?
  De confirmat cu screenshot.
- Prețuri cu/fără TVA — se aplică conversia pe prețul stocat (vezi tratarea TVA din `critici_remediation`).

## Zone probabile de atins
- Backend: modul/serviciu mic `fx-rate` (fetch + cache BNR, scheduled job zilnic) SAU
  workflow on-demand apelat din admin.
- API route admin: `src/api/admin/fx-rate/route.ts` (GET curs) + eventual
  `POST /admin/products/:id/auto-price` (calcul + set price set).
- Admin UI: widget / injection zone pe pagina produs (skill `building-admin-dashboard-customizations`).
- Utilitar rotunjire „în favoarea comerciantului" (funcție pură + teste unit).

## Note
- Medusa nu are conversie valutară automată nativă — fiecare `currency_code` are preț manual.
- De păstrat idempotent: butonul nu suprascrie o monedă deja completată manual decât la confirmare.

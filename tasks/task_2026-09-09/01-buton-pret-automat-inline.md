# 01 — Buton „preț automat" inline, în grila de prețuri per variantă

## Context

Backend-ul task-ului 12 e gata (modul `fx-rate` + `POST /admin/products/:id/auto-price`,
vezi `documentatie/15-pret-automat-multi-valuta.md`). Widget-ul-card
(`backend/src/admin/widgets/product-auto-price-widget.tsx`) există dar **nu e
unde vrea owner-ul**: apare doar pe pagina unui produs deja salvat, jos de tot.

**Cerința owner (2026-09-09, cu screenshot):** buton în bara grilei de prețuri
(lângă „View"), în wizard-ul de creare produs → pasul **Variants**. Când
completezi **un singur** input de preț (RON / EUR / USD), butonul completează
celelalte două. Trebuie să meargă **înainte de salvarea produsului**.

## Ecranul țintă (din screenshot)

`panel.localhost/app/products/create` → pas **Variants**. Grila are coloanele:
`Default option · Title · SKU · Managed inventory · Allow backorder ·
Price RON · Price EUR · Price USD · Price Europe · Price România`.
Bara de sus: butoanele **View** (config coloane) și **Shortcuts**.

Aceeași componentă („DataGrid") e folosită și pe `/products/:id/prices`
(editare prețuri produs existent) — butonul se montează pe ambele.

## Cum e construită grila (verificat în `@medusajs/dashboard` 2.17.2)

- `createDataGridPriceColumns({ currencies, regions, ... })` — coloane pe
  **monedă** (`id: currency_prices.<code>`) + pe **regiune** (`id: region_prices.<region_id>`).
- Fiecare celulă randează un `CurrencyInput` (`react-currency-input-field`),
  **mereu prezent în DOM**, cu atribut `data-field="<rhf_path>"` și
  `data-cell-id`.
- Celula ține un `localValue` în state și **comite în react-hook-form abia la
  `blur`** (`onBlur` → `onChange(localValue, value)`).
- `DataGridQueryTool` intern caută inputuri prin `[data-cell-id="..."]` /
  `[data-field="..."]` — folosim aceleași selectoare.
- Un widget de extensie e într-un alt React root → **nu** are acces la contextul
  `react-hook-form` al formularului. Deci scrierea se face prin DOM.

## Decizii owner (2026-09-09)

| Temă | Decizie |
|---|---|
| Coloane `Price Europe` / `Price România` (preț pe regiune) | **Ascunse din grilă.** Medusa folosește automat prețul pe monedă pentru fiecare regiune (România→RON, Europe→EUR). Butonul lucrează doar cu RON/EUR/USD. |
| Declanșare | **Buton în bară** („Preț automat", lângă „View"). Fără meniu de monedă. |
| Moneda sursă | **Prima celulă de preț completată** pe rândul variantei (ordine: RON → EUR → USD). |
| Suprascriere | Dacă găsește celule țintă deja completate → **cere confirmare** (`Prompt` din `@medusajs/ui`) înainte să le rescrie. Altfel completează direct. |
| Curs | **BNR + 2% markup + rotunjire în sus 0.25** — exact `FxRateService.convert()` existent, pe orice direcție. |

## Pași de implementare

### 1. Endpoint de conversie fără produs
`GET /admin/fx-rate?from=ron&to=eur&amount=123.45` →
`{ from, to, amount, converted, rate }`. Folosește `FxRateService.convert()`.
- `backend/src/api/admin/fx-rate/route.ts` + `validators.ts` (zod: `from`/`to`
  enum `ron|eur|usd`, `amount` număr pozitiv).
- Înregistrare în `backend/src/api/admin/middlewares.ts` (doar
  `validateAndTransformQuery`; auth admin e globală).
- (Opțional) `GET /admin/fx-rate/rates` → toate cursurile o dată, ca butonul să
  facă un singur fetch și să convertească local. **Preferat** pentru viteză.

### 2. Widget injector
`backend/src/admin/widgets/auto-price-injector-widget.tsx` — `zone: "topbar"`,
randează `null`, rulează `useAutoPriceInjector()` din
`backend/src/admin/lib/auto-price-injector.ts`.

Hook-ul:
- `useLocation()` (react-router e în dashboard) — activ doar pe
  `/products/create` și `/products/:id/prices`.
- `MutationObserver` pe `document.body`, debounce ~150ms.
- **Ascunde coloanele de regiune:** injectează un `<style id="auto-price-hide-region">`
  o singură dată:
  `[data-field*="region_prices."], [data-field^="region_prices."] { ... }` —
  la implementare verifică selectorul exact pentru `th`+`td` (id-ul coloanei e
  `region_prices.<reg_...>`; dacă `<th>` nu are `data-field`, ascunde pe index
  de coloană calculat din headerele „Price Europe/România" sau din nr. de
  regiuni). Fallback robust: `GET /admin/regions`, ia id-urile, ascunde
  `[data-field$=".<regId>"]` + coloana lor.
- **Injectează butonul:** găsește bara cu „View" / „Shortcuts", pune după „View"
  un `<button>` „⇄ Preț automat" (stil `@medusajs/ui` `Button size="small"
  variant="secondary"`). Guard `data-auto-price-btn="1"`.

### 3. Logica la click
Pentru fiecare rând de variantă din grilă:
1. Determină celulele RON/EUR/USD după `data-field` (paths din react-hook-form:
   `variants.<i>.prices.<currency>` la creare — **de confirmat exact la
   implementare** citind `data-field` live).
2. Sursă = prima celulă cu valoare (ordine RON, EUR, USD). Parsează numărul
   (separator „.", fără separator de mii — config-ul grilei).
3. Dacă nicio celulă completată → skip rândul (sau toast „completează un preț").
4. Calculează celelalte 2 valori (din `/admin/fx-rate/rates` + markup + rotunjire
   locală identică cu `rounding.ts`, SAU câte un `GET /admin/fx-rate`).
5. Dacă vreo celulă țintă are deja valoare → adună într-o listă „conflicte".
6. După ce s-au strâns toate rândurile: dacă există conflicte → `Prompt`
   („N prețuri sunt deja completate. Le suprascrii?"). Nu → completează doar
   golurile. Da → completează tot (mai puțin sursa).
7. **Scrie în celulă:**
   ```js
   const setter = Object.getOwnPropertyDescriptor(
     window.HTMLInputElement.prototype, "value"
   ).set;
   input.focus();
   setter.call(input, String(value));
   input.dispatchEvent(new Event("input", { bubbles: true }));
   input.dispatchEvent(new Event("blur", { bubbles: true }));
   ```
   `react-currency-input-field` are logica lui de caret/format — **de testat
   live** că preia valoarea și că `blur` comite în formular. Dacă nu merge
   direct: simulează focus pe celulă (click pe wrapper) apoi setează.
8. `toast.success` cu „X prețuri completate pe Y variante".

### 4. Edge cases
- Curs BNR indisponibil → toast eroare, nu scrie nimic.
- Grila re-randează după scriere → observer nu reinjectează la infinit
  (guard `data-*` + `node.isConnected`).
- Variante multiple (produs cu opțiuni) → butonul le parcurge pe toate.
- Utilizatorul schimbă pasul wizard-ului / pleacă de pe pagină → observer se
  curăță (`return () => observer.disconnect()` în hook).

### 5. Verificare
- `tsc --noEmit` pe backend.
- Manual: creare produs cu 1 și cu mai multe variante; completează doar RON →
  buton → EUR/USD apar; salvează → prețurile chiar se persistă.
- Manual: `/products/:id/prices` — același comportament.
- Coloanele `Price Europe` / `Price România` nu mai apar.

## Widget-ul-card existent

De confirmat cu owner: îl **ștergem** (`product-auto-price-widget.tsx`) sau îl
păstrăm ca rezervă. Recomandare: păstrat până butonul inline e testat live pe
Railway/producție, apoi decizie.

## Documentație de reimplementare (obligatorie — cerință owner)

`documentatie/16-buton-pret-automat-inline.md` (§28), cu:
1. **Contract backend stabil** (nu depinde de UI): `GET /admin/fx-rate`,
   `GET /admin/fx-rate/rates`, `POST /admin/products/:id/auto-price`,
   `FxRateService.convert()` — semnături + shape-uri.
2. **Punctele de injecție DOM**: rutele, selectorul barei cu „View", selectorul
   celulelor (`[data-field]`, `[data-cell-id]`), formatul `data-field` per ecran
   — cu un **snapshot HTML redus** din versiunea curentă a grilei, ca referință
   de diff la upgrade.
3. Trucul `nativeInputValueSetter` + `input`/`blur` (cod complet).
4. Selectorul de ascundere a coloanelor de regiune + fallback prin `/admin/regions`.
5. **Checklist upgrade Medusa**: pași concreți de verificat că grila încă expune
   `data-field` / `data-cell-id` și că `createDataGridPriceColumns` încă
   folosește `currency_prices.` / `region_prices.`.
6. **Plan B**: dacă injecția devine imposibilă → (a) widget-card
   `product.details` (există deja), (b) pagină admin dedicată
   `/products/:id/auto-price` cu `defineRouteConfig` (nu depinde de DOM nativ).
7. Fișiere atinse + intrări `middlewares` de refăcut + intrare `ROLLBACK.md`.

## Fișiere (estimare)

| Fișier | Acțiune |
|---|---|
| `backend/src/api/admin/fx-rate/route.ts` | nou |
| `backend/src/api/admin/fx-rate/validators.ts` | nou |
| `backend/src/api/admin/middlewares.ts` | edit (+1-2 înregistrări) |
| `backend/src/admin/widgets/auto-price-injector-widget.tsx` | nou |
| `backend/src/admin/lib/auto-price-injector.ts` | nou |
| `backend/src/admin/widgets/product-auto-price-widget.tsx` | păstrat (decizie ulterioară) |
| `documentatie/16-buton-pret-automat-inline.md` | nou |
| `documentatie/README.md` | edit (cuprins §28) |
| `ROLLBACK.md` | edit (secțiune nouă) |
| `tasks/12-pret-automat-multi-valuta.md` | edit (pasul c rescris) |

Peste 1 fișier → outline confirmat înainte de scriere (regula `CLAUDE.md`).

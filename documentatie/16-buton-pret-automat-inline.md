# §28 — Buton „preț automat" inline în grila de prețuri (task 12, pasul c v2)

Data: 2026-09-09. Task: `tasks/12-pret-automat-multi-valuta.md` +
`tasks/task_2026-09-09/01-buton-pret-automat-inline.md`. Continuă §27.

## Ce face

În bara grilei de prețuri per variantă apare butonul **„⇄ Preț automat"** lângă
„View". Rute acoperite:
- wizard creare produs → pas **Variants** (`/products/create`)
- editare prețuri toate variantele (`/products/:id/prices`)
- editare prețuri o singură variantă (`/products/:id/variants/:variantId/prices`)

La click, pentru fiecare rând de variantă:
- **rând gol** (nicio monedă) → ignorat;
- **rând deja complet prețuit** (toate 3 monedele) → **lăsat neatins**, fără
  popup (așa nu se ating variantele la care nu lucrezi);
- **rând parțial** (are cel puțin o monedă completată și cel puțin una goală) →
  sursă = **prima celulă completată** (ordine RON → EUR → USD), și
  **suprascrie toate celelalte monede de pe rând** (goale ȘI deja completate)
  din cursul BNR (+2% markup, rotunjire în sus 0.25).

Deci: pui prețul principal pe varianta la care lucrezi, apeși butonul, restul
monedelor de pe acel rând se aliniază la el. Fără popup. Ca să recalculezi un
rând deja complet (ex. ai schimbat RON-ul), ștergi întâi o celulă din el, apoi
buton.

Istoric decizie: v1 „doar goluri + confirmare la suprascriere" → owner a cerut
scoaterea popup-ului (deranja pt. variante la care nu lucra) → apoi a cerut
suprascriere efectivă pe rândul activ. Comportamentul de mai sus le împacă pe
amândouă.

Coloanele de preț pe regiune (`Price Europe` / `Price România`) **nu** sunt
atinse de buton — owner-ul le ascunde manual din „View". Medusa folosește
oricum prețul pe monedă pentru fiecare regiune (România→RON, Europe→EUR), deci
pot rămâne goale (vezi `regions_ron_vs_eur` / task 02).

## Fișiere

| Fișier | Rol |
|---|---|
| `backend/src/api/admin/fx-rate/validators.ts` | zod: `from` (ron/eur/usd) + `amount` |
| `backend/src/api/admin/fx-rate/convert/route.ts` | `GET /admin/fx-rate/convert?from=&amount=` → `{ from, amount, results: {ron,eur,usd} }`. **Calea rutei = calea folderului** — de aceea `route.ts` e în subfolderul `convert/`, nu direct în `fx-rate/`. Validare inline; auth admin e globală pe `/admin/*` (fără middleware dedicat). 400 param invalizi, 502 dacă BNR pică. Logează `[fx-rate/convert] ...`. |
| `backend/src/admin/lib/auto-price-injector.ts` | logica: `MutationObserver`, `injectButton()`, `run()`, `setInputValue()`, `isPriceGridRoute()` |
| `backend/src/admin/widgets/auto-price-injector-widget.tsx` | widget `zone: "topbar"`, randează `null`, cheamă `useAutoPriceInjector()` |
| `backend/src/modules/fx-rate/currencies.ts` | `AUTO_PRICE_CURRENCIES` + `AutoPriceCurrency` (mutat aici din `workflows/product` la ștergerea lanțului vechi) |

Nu s-a atins `backend/src/api/admin/middlewares.ts` (ruta GET nu are nevoie de
middleware — validează singură, auth e globală).

## Contract backend (STABIL — de refolosit la orice reimplementare UI)

- `GET /admin/fx-rate/convert?from=<ron|eur|usd>&amount=<număr>0`
  → `200 { from, amount, results: { ron: number, eur: number, usd: number } }`
  → `400` parametri invalizi, `502` curs BNR indisponibil.
- `FxRateService.convert(amount, from, to, step=0.25)` — pivot RON, `FX_MARKUP=0.02`,
  `roundMerchantFavoring`.

(Ruta `POST /admin/products/:id/auto-price` + workflow-ul + widget-card-ul §27 au
fost **șterse** pe 2026-09-09 — vezi §27.2. Butonul inline nu depinde de ele.)

## Puncte de injecție DOM (verificat în `@medusajs/dashboard` 2.17.2)

Componenta: „DataGrid" (`chunk-EKFNZ5JS.mjs`), folosită de:
- create wizard: `product-create-5K2APTCY.mjs` — field name
  `variants.<originalIndex>.prices.<cod>`
- editare prețuri: `product-prices-TRDOQCOK.mjs` — field name
  `variants.<rowIndex>.prices.<cod>`

Atribute stabile pe **fiecare `<input>` de celulă** (`inputAttributes` din
`getCellMetadata`):
- `data-field` = calea react-hook-form (ex. `variants.0.prices.eur`,
  `variants.0.prices.reg_01...` pentru regiuni)
- `data-cell-id` = `"<row>:<col>"`, `data-row`, `data-col`

Celula (`DataGridCurrencyCell` → `Inner2`):
- randează un `CurrencyInput` (`react-currency-input-field`), **mereu în DOM**,
  cu `tabIndex: -1`, acoperit de un overlay de selecție;
- ține `localValue` în `useState`; **comite în react-hook-form la `blur`**
  (`onBlur` → `onChange(localValue, value)`);
- format afișat: `decimalSeparator: "."`, `disableGroupSeparators: true`
  (deci `parseFloat(raw.replace(",", "."))`).

Bara grilei (`DataGridRoot`, sub-componenta cu „View"/„Shortcuts"):
`div.bg-ui-bg-base.flex.items-center.justify-between.border-b.p-4`
- primul copil `div.flex.items-center.gap-x-2` = grupul din stânga (butonul
  „View" = `DropdownMenu.Trigger` cu iconița `Adjustments`)
- grila propriu-zisă: `div[role="grid"].text-ui-fg-subtle.grid`

### Trucul de scriere în celulă

```js
const setter = Object.getOwnPropertyDescriptor(
  window.HTMLInputElement.prototype, "value"
).set;
input.focus();
setter.call(input, String(value));
input.dispatchEvent(new Event("input", { bubbles: true }));
input.blur(); // => react-hook-form primește valoarea
```

## Checklist la upgrade Medusa (dacă butonul nu mai merge)

1. Deschide `/products/create` → Variants, inspectează un input de preț:
   - mai are `data-field="variants.<i>.prices.<cod>"`? Dacă s-a schimbat prefixul
     sau formatul → actualizează `PRICE_FIELD_RE` din `auto-price-injector.ts`.
   - mai are `data-cell-id`? (folosit doar ca fallback de identificare)
2. Bara grilei mai are clasele
   `bg-ui-bg-base flex items-center justify-between border-b p-4`? Dacă nu →
   actualizează selectorul din `injectButton()`. Fallback rapid: montează butonul
   într-un `div` fix `position:absolute` peste colțul din dreapta-sus al
   `div[role="grid"]`.
3. `react-currency-input-field` mai preia valoarea la `input` event + comite la
   `blur`? Testează manual; dacă nu, încearcă `input.dispatchEvent(new
   InputEvent("input",{bubbles:true,data:String(value)}))` sau simulează tastare.
4. `createDataGridPriceColumns` mai folosește id-uri `currency_prices.` /
   `region_prices.`? (relevant dacă owner cere din nou ascunderea coloanelor de
   regiune prin cod).

## Plan B (dacă injecția DOM devine imposibilă la un upgrade Medusa)

Ambele variante depind doar de contractul stabil `GET /admin/fx-rate/convert` +
`FxRateService` (rămân), nu de DOM-ul nativ:

1. **Widget-card** în zona `product.details` — citește prețurile variantei via
   `sdk.admin.product.retrieve(id, { fields: "variants.prices.*" })`, dropdown
   monedă sursă, buton „Aplică" care scrie prin
   `POST /admin/products/:id/prices` (ruta nativă Medusa de update prețuri) sau
   printr-o rută custom nouă. Funcționează doar pe produse salvate.
   (A existat un asemenea widget — `product-auto-price-widget.tsx` — șters pe
   2026-09-09; se poate reface din istoricul §27.2 + acest doc.)
2. **Pagină admin dedicată** cu `defineRouteConfig` (ex. tab „Preț automat" pe
   produs) — UI propriu, nu depinde de grila nativă.

## Verificare la implementare

- `tsc --noEmit` curat pe backend ✓ (2026-09-09)
- ✓ **Verificat live (2026-09-09):** creare produs (Price RON → buton → EUR/USD)
  + suprascriere pe rând parțial (EUR/USD greșite manual → recalculate din RON).
- De verificat pe îndelete: multi-variantă (fiecare rând tratat independent);
  `/products/:id/prices` + `/products/:id/variants/:vid/prices`; persistența după
  save; rând parțial → celelalte monede suprascrise; rând deja complet = neatins
  fără popup; eroare BNR (fără net → toast).

### Capcană rezolvată la implementare
`route.ts` trebuie în subfolderul `convert/` (`fx-rate/convert/route.ts`), NU
direct în `fx-rate/`. În Medusa **calea rutei = calea folderului**: `fx-rate/route.ts`
înregistra `GET /admin/fx-rate`, iar UI cheamă `/admin/fx-rate/convert` → 404
(„Cannot GET"), fără log în backend (404-urile nu se logează).

## Rollback

`ROLLBACK.md` → „§28". Fără git — ștergi: `backend/src/admin/lib/auto-price-injector.ts`,
`backend/src/admin/widgets/auto-price-injector-widget.tsx`,
`backend/src/api/admin/fx-rate/` (folder). Grila revine la comportamentul nativ.
Modulul `fx-rate` (§27) e independent — rămâne.

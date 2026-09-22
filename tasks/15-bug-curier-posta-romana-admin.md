# 15 — BUG: admin afișează mereu „Poșta Română" indiferent de curierul ales

Status: **FIXAT ȘI VERIFICAT** (2026-09-07 — user a confirmat live). Vezi `ROLLBACK.md` „Bug 15".

## Cauză (confirmată prin analiză cod)
`backend/src/modules/colete-online/fulfillment-service.ts`:
- Opțiunea per curier are `data: { colete_online_service_id }` → ajunge la provider ca `optionData`.
- `validateFulfillmentData(optionData, data, ...)` returna `{ ...data, colete_online_package }` —
  **arunca `optionData.colete_online_service_id`**.
- `calculatePrice` primește `optionData` → prețurile per curier în storefront sunt corecte.
- `createFulfillment(data, ...)` primește doar `data` (fără id) → `extractServiceIds(data) = []`
  → `buildOrderBody` trimite `selectionType: "bestPrice"` → Colete Online alege cel mai ieftin
  curier (de regulă Poșta Română). Acela ajunge în `fulfillment.data.courierName`, afișat de
  cardul custom „Curier" (`order-courier-widget.tsx`). Factura folosea `shipping_method.name` → corectă.
- Nu era doar afișare: **AWB-ul real se genera pe alt curier**.

## Fix aplicat (1 fișier, doar backend)
`validateFulfillmentData` propagă `colete_online_service_id` din `optionData` în datele
salvate pe shipping method → `createFulfillment` îl găsește → `directId` la Colete Online.

**Limitare:** comenzile create înainte de fix rămân pe bestPrice (nu au id-ul salvat).

## De verificat live
- [ ] Comandă nouă, curier ≠ Poșta Română la checkout → creează fulfillment în admin →
      cardul „Curier" arată curierul ales; AWB în contul Colete Online e pe acel curier.
- [ ] Prețurile per curier în checkout neschimbate.
- [ ] `cd backend && npx tsc --noEmit` fără erori.

---
## (istoric) Ipoteze investigate

## Simptom
La checkout se poate alege orice curier, dar în Admin panel comanda arată mereu
„Poșta Română" ca metodă de livrare. Pe **factură** curierul apare corect.

## Ipoteze
- Factura corectă ⇒ `shipping_method.shipping_option_id` / numele real e salvat pe comandă;
  deci problema e la **afișare în admin** sau la un **fallback hardcodat**.
- Posibil: widget/coloană custom în admin care citește greșit metoda (ia prima
  `shipping_option` din listă, sau un default din config).
- Posibil: toate `shipping_option`-urile folosesc același `provider_id`
  (`manual`/`posta-romana`) și admin afișează provider-ul, nu numele opțiunii.
- Posibil: seed / fulfillment set creează o singură opțiune reală + restul „fantomă".

## De aflat în investigație
- În Admin, unde apare textul: lista comenzi, pagina comenzii (secțiunea Fulfillment/Shipping),
  sau un widget custom B2B?
- Valoarea reală în DB: `order.shipping_methods[].name` + `.shipping_option_id` + `.data`.
- Codul care randează acel string (căutare „Poșta Română" / „Posta" în `backend/src`).
- Cum se creează shipping options (seed, admin, fulfillment provider custom pentru curieri RO).

## Zone probabile
- `backend/src/admin/widgets/*` sau `routes/*` legate de order/fulfillment
- `backend/src/api/admin/orders/*` — `fields` pe shipping_methods
- seed / fulfillment provider (Colete Online / Sameday / etc. — vezi task 09 AWB)
- `backend/src/modules/*` dacă există provider de fulfillment custom

## Livrabil pas 1
Raport: locul afișării, valoarea reală în DB vs. cea afișată, cauză, fix propus (1 fișier).

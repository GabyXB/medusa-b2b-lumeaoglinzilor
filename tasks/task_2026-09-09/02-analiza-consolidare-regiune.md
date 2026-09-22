# 02 — Analiză: se poate „muta" România în regiunea Europe?

## Ce a cerut owner-ul

> „Probabil am făcut regiunea România ca să am acel `/ro` în link. Am văzut că
> în regiuni am Europe unde pot adăuga România, hai să facem acest fix ca să nu
> am altă regiune."

## Concluzie scurtă — ⚠️ NU se face merge-ul

**O regiune Medusa are exact o monedă.** „Europe" are `currency_code: "eur"`.
Dacă adaugi țara `ro` în regiunea Europe, **orice client din România primește
prețuri, coș, checkout, comenzi și facturi în EUR**, nu în RON. Se pierde tot
ce înseamnă „preț în RON" — exact opusul a ce vrei.

Regiunea separată „România" (`currency_code: "ron"`) **nu e o greșeală** — e
condiția necesară ca România să aibă prețuri în RON. Nu există „preț RON pentru
România" fără o regiune RON.

## De ce `/ro` funcționează oricum

Middleware-ul storefront (`storefront/src/middleware.ts`) construiește o hartă
`cod_țară → regiune` din `GET /store/regions` și prefixează URL-ul cu codul
**țării**, nu al regiunii. `/ro` merge atâta timp cât țara `ro` e alocată
*unei* regiuni — nu contează numele sau numărul regiunilor. Acum `ro` e în
regiunea „România". Dacă ar fi în „Europe", `/ro` ar merge la fel — dar în EUR.

`NEXT_PUBLIC_DEFAULT_REGION=ro` (`storefront/.env.local`) e tot un **cod de
țară**, nu un id de regiune — neafectat.

## Starea actuală (verificat în cod)

| Element | Sursă | Cuplaj cu regiunea? |
|---|---|---|
| Regiuni | seed `initial-data-seed.ts` → „Europe" (eur, 7 țări UE). Script `create-ro-region.ts` → „România" (ron, țara RO) + tax region RO 19% + `ron` în `store.supported_currencies`. | — |
| Prețuri produse RON | `add-ron-prices.ts` → prețuri pe **`currency_code: "ron"`** (nu pe `region_id`). | ❌ **Nu.** Ștergerea regiunii România NU atinge prețurile RON. |
| Prețuri produse EUR/USD | seed → `currency_code` eur/usd. | ❌ Nu. |
| Shipping — Colete Online | `setup-colete-online-shipping.ts` → fulfillment set + service zone **geo** (`country_code: "ro"`), opțiuni `price_type: "calculated"`. | ❌ **Nu.** Zona de serviciu e pe țară, nu pe regiune. |
| Shipping — demo „Standard/Express" | seed → prețuri cu `currency_code` eur/usd **ȘI** `region_id: <Europe>`. | ⚠️ **Da**, dar doar pe regiunea Europe. Nu există opțiuni demo cu `region_id: <România>`. |
| Sales channels | seed → „Default Sales Channel". | ❌ Nu (sales channel nu se leagă de regiune). |
| Stock location / depozit | seed → „European Warehouse" (DK); pt. RO există un stock location cu `address.country_code: "ro"` (folosit de `setup-colete-online-shipping.ts`). | ❌ Nu (stock location ↔ sales channel + fulfillment set, nu regiune). |
| Tax region RO | `create-ro-region.ts` → `tax_region` pe `country_code: "ro"`. | ❌ Independentă de entitatea `region` (e pe țară). Rămâne validă oricum. |
| Plăți | ambele regiuni: `payment_providers: ["pp_system_default"]`. | ⚠️ Providerii se activează **per regiune**. O regiune nouă/alta = de reconfigurat providerii pe ea. |
| Admin — creare comandă / companie | `order-create-form.tsx`, `company-form.tsx`, `hooks/regions.tsx` | doar selectează o regiune existentă; nu se strică structural, dar comenzile/companiile deja legate de regiunea „România" ar rămâne orfane dacă o ștergi. |
| Comenzi existente | fiecare comandă are `region_id`. | ⚠️ Ștergerea regiunii „România" lasă comenzile istorice cu `region_id` invalid. |

## Opțiuni reale

### Opțiunea A — nu schimba nimic (recomandat)
2 regiuni: România (RON) + Europe (EUR). E setarea minimă corectă, nu un „mizerie".
Fiecare regiune = o monedă. `/ro` merge. Zero risc.
**De făcut:** nimic. Eventual doar documentăm în `documentatie/` de ce există 2
regiuni, ca să nu mai pară o greșeală data viitoare.

### Opțiunea B — vinzi DOAR în România: șterge regiunea „Europe"
Dacă nu vinzi către consumatori din UE în EUR, „Europe" + cele 7 țări demo +
opțiunile demo „Standard/Express" (cu `region_id` pe Europe) pot fi șterse.
Rămâi cu o singură regiune: România.
**Impact / pași:**
1. Rollback esential (task 03) — dump regiuni, shipping options, tax regions,
   `store.supported_currencies`, listă comenzi cu `region_id` = Europe.
2. Verifică: există comenzi reale pe regiunea Europe? Dacă da — **nu șterge**
   (istoricul rămâne rupt), doar dezactiveaz-o (scoate țările din ea).
3. Șterge opțiunile de shipping demo „Standard Shipping" / „Express Shipping"
   (au preț cu `region_id` Europe) — oricum nu se folosesc, livrarea reală e
   Colete Online.
4. Șterge regiunea „Europe" din Admin (Settings → Regions).
5. Decizie separată: scoți `eur`/`usd` din `store.supported_currencies`? (dacă
   nu mai ai nicio regiune pe ele). Prețurile eur/usd de pe produse rămân în DB,
   inofensive.
6. Storefront: `NEXT_PUBLIC_DEFAULT_REGION=ro` rămâne. Restart storefront (cache
   regiuni 1h) — vezi `storefront_region_cache`.
7. Script idempotent nou `backend/src/scripts/remove-europe-region.ts` +
   documentație + `ROLLBACK.md`.

### Opțiunea C — te deranjează doar inputul „Preț ROMANIA" din formular
Acel input e **prețul pe regiune** (apare pentru fiecare regiune existentă, pe
lângă prețul pe monedă). Nu se poate ascunde fără să ștergi regiunea. Soluție
fără cod: **îl lași gol**, completezi doar prețurile pe monedă (RON/EUR/USD).
Medusa folosește prețul pe monedă când nu există preț pe regiune.
Butonul de la task 01 oricum completează monedele, nu regiunea (MVP).

## Ce trebuie să decidă owner-ul

1. A, B sau C?
2. Dacă B: există comenzi reale pe regiunea „Europe" pe care nu vrei să le rupi?
3. Dacă B: scoatem și `eur`/`usd` din monedele suportate, sau le lăsăm pentru
   extindere ulterioară?

**Până la răspuns — nu se atinge nicio regiune.**

# 03 — Rollback esențial (de completat ÎNAINTE de orice modificare la regiuni)

Cerință owner explicită: „înainte să începi bug-fixul cu regiunea, fă un
rollback esențial cu toate detaliile ca să putem da revert oricând safely".

Proiectul **nu are git** (vezi `no_git_repo`), deci singura plasă de siguranță
= dump de date + backup fișiere + pași de revert scriși. Nimic din task 02 nu
se atinge până acest fișier nu e completat cu date reale și confirmat.

## A. Ce se capturează (dump DB, înainte de modificare)

Rulează pe DB-ul țintă și salvează output-ul în
`rollback/task_2026-09-09-regiune/db-snapshot.json` (script one-off
`backend/src/scripts/snapshot-regions.ts`, doar citire, `query.graph`):

- [ ] `region` — toate: `id, name, currency_code, automatic_taxes,
      countries.iso_2, payment_providers.id`
- [ ] `tax_region` — `id, country_code, parent_id, provider_id,
      tax_rates.rate/name/code`
- [ ] `store` — `id, supported_currencies.currency_code/is_default,
      default_region_id, default_sales_channel_id`
- [ ] `shipping_option` — `id, name, price_type, provider_id, service_zone_id,
      prices.amount/currency_code/region_id, rules`
- [ ] `service_zone` + `fulfillment_set` + `stock_location` (`id, name,
      geo_zones.country_code`, linkuri)
- [ ] `sales_channel` — `id, name`
- [ ] `order` — `count` + listă `id, display_id, region_id, currency_code,
      created_at` **grupat pe `region_id`** (ca să știm dacă ștergerea unei
      regiuni rupe comenzi reale)
- [ ] `cart` deschise cu `region_id` pe regiunea vizată (opțional)
- [ ] `price` cu `region_id` != null (prețuri pe regiune, nu pe monedă) —
      `id, amount, currency_code, region_id, price_set_id`

## B. Backup fișiere

`rollback/task_2026-09-09-regiune/` — copie a fișierelor înainte de editare:
- [ ] `backend/src/scripts/create-ro-region.ts`
- [ ] `backend/src/scripts/add-ron-prices.ts`
- [ ] `backend/src/scripts/setup-colete-online-shipping.ts`
- [ ] `backend/src/migration-scripts/initial-data-seed.ts`
- [ ] `storefront/.env.local` (linia `NEXT_PUBLIC_DEFAULT_REGION`)
- [ ] orice fișier nou care rezultă din task 02

## C. Pași de revert (se completează după ce se decide A/B/C în task 02)

### Dacă s-a ales opțiunea B (șters „Europe")

1. Recreează regiunea din snapshot:
   `createRegionsWorkflow` cu `name: "Europe", currency_code: "eur",
   countries: [<din snapshot>], payment_providers: [<din snapshot>]`.
2. Recreează opțiunile de shipping demo șterse (`Standard/Express`) din snapshot
   (`createShippingOptionsWorkflow`, inclusiv prețul cu `region_id` — folosind
   noul id de regiune).
3. Dacă s-au scos `eur`/`usd` din `store.supported_currencies` — re-adaugă din
   snapshot (`storeModuleService.updateStores`).
4. Restart backend + storefront (cache regiuni 1h).
5. Verifică `GET /store/regions` conține din nou Europe; storefront `/de`, `/fr`
   etc. redirecționează corect.

### Dacă s-a ales opțiunea A sau C

Nu se atinge nimic în DB — nu e nevoie de revert de date. Se revin doar
eventualele fișiere de documentație.

## D. Scriptul de revert

De scris: `backend/src/scripts/restore-regions-from-snapshot.ts` — citește
`rollback/task_2026-09-09-regiune/db-snapshot.json` și reface regiuni +
shipping options + supported_currencies. Idempotent (skip ce există deja).

## E. Intrare în ROLLBACK.md

După finalizare, adaugă la `ROLLBACK.md` secțiunea:
`# Rollback: task_2026-09-09 — consolidare regiune România`
cu: ce s-a schimbat, calea snapshot-ului, comanda de rulare a scriptului de
restore, și lista fișierelor din `rollback/task_2026-09-09-regiune/`.

## Checklist de gate (toate bifate înainte de a atinge regiuni)

- [ ] `db-snapshot.json` generat și verificat (are date, nu e gol)
- [ ] Știm câte comenzi reale sunt pe fiecare regiune
- [ ] Backup fișiere făcut în `rollback/task_2026-09-09-regiune/`
- [ ] Scriptul de restore scris și testat că parsează snapshot-ul
- [ ] Owner a confirmat opțiunea (A/B/C) din task 02
- [ ] Pașii de revert de mai sus completați pentru opțiunea aleasă

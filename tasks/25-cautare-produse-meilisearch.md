# Task 25 — Căutare produse (MeiliSearch)

**Zonă:** backend + infra + storefront
**Problemă:** searchbar-ul din nav și din `store` sunt input-uri `disabled` hardcodat.
Starter-ul B2B livrează căutarea dezactivată (upstream așteaptă un plugin de search).
Nu există rută de rezultate, nici provider.

## Decizie

MeiliSearch self-hosted (container Docker), motor full-text insensibil la diacritice
(rezolvă „oglinda" vs „oglindă" nativ). Modul custom `search` care înfășoară clientul
oficial `meilisearch` (pattern identic cu `fx-rate` / `colete-online` — serviciu peste
un client extern, fără model). Alternativa (plugin terț) — respinsă: API neverificabil.

## Faze

### Faza A — infra + indexare (backend) ✅ IMPLEMENTAT 2026-09-10

- `docker-compose.yml`: serviciu `meilisearch` (v1.12, port `127.0.0.1:7700`, volum
  `meilisearch-data`) + `pnpm meili:{up,down,logs}`.
- `.env` rădăcină: `MEILI_MASTER_KEY`. `backend/.env`: `MEILISEARCH_HOST` /
  `MEILISEARCH_API_KEY` / `MEILISEARCH_PRODUCT_INDEX`.
- `backend/src/modules/search/` — `index.ts` (`SEARCH_MODULE`), `client.ts` (client lazy,
  dynamic import — pachetul e ESM), `settings.ts` (searchable / filterable — inclusiv
  `option_shape` pentru task 5 / sortable), `product-document.ts` (`query.graph` → doc
  plat), `service.ts` (`ensureIndex`, `upsertProducts`, `removeProducts`, `search`),
  `reindex.ts` (rebuild complet, paginat).
- `backend/medusa-config.ts`: modulul se înregistrează DOAR dacă `MEILISEARCH_HOST` +
  `MEILISEARCH_API_KEY` sunt setate.
- `backend/src/subscribers/product-search-sync.ts` — `product.{created,updated,deleted}`
  → resync în index (no-op fără config; erorile doar logate).
- `backend/src/scripts/reindex-search.ts` — `pnpm medusa exec ./src/scripts/reindex-search.ts`
  (rulează O DATĂ după prima configurare).
- `backend/src/jobs/reindex-search.ts` — rebuild nightly (cron `0 3 * * *`), plasă de
  siguranță pentru evenimente pierdute.
- Fără migrare (modulul nu are model).

### Faza B — rezultate + nav (storefront) — ✅ IMPLEMENTAT 2026-09-10

Doc complet: `documentatie/18-cautare-produse-meilisearch.md` (§30). Rollback: `rollback/task-25-faza-b/`.

- ✅ `backend/src/api/store/search/route.ts` — GET `q` (+ `limit`/`offset`), proxy către
  modulul `search` (cheia rămâne pe server). Fallback Postgres `title $ilike %q%` când
  modulul e off. Verificat live.
- ✅ `storefront/src/lib/data/search.ts` — `searchProducts(q, {limit, offset})`, `.catch` → gol.
- ✅ `storefront/src/app/[countryCode]/(main)/search/page.tsx` — `?q=&page=`, SSR
  (`force-dynamic`, `robots: noindex`). Id-uri Meili (ordine = relevanță) → hidratare
  `listProducts({ id })` pt. preț/regiune → reordonare → grila `ProductPreview` + `Pagination`.
- ✅ `storefront/src/modules/layout/components/search-bar/index.tsx` (client) — submit →
  `/{countryCode}/search?q=`. Prop `variant: "nav" | "panel"`.
- ✅ i18n `messages/{ro,en}/shop.json` — namespace `Search`.
- ✅ Integrare UI: `nav/index.tsx` (desktop), `mobile-menu.tsx` (panou),
  `search-in-results/index.tsx` — input-urile `disabled` înlocuite cu `<SearchBar>`.
- ✅ Test live: query gol / diacritice („oglindă" → 2) / parțial („laptop" → 4).

### Faza C — autocomplete dropdown — ✅ IMPLEMENTAT 2026-09-10

- ✅ `storefront/src/modules/layout/components/search-bar/suggestions.tsx` (nou) —
  listbox: max 6 produse (thumbnail + titlu) + rând „Vezi toate rezultatele pentru «q»".
- ✅ `search-bar/index.tsx` — fetch debounce 250ms → server action `searchProducts(q, {limit:6})`
  (fără endpoint nou), guard anti-race, navigare tastatură (↑/↓/Enter/Esc), ARIA combobox.
- ✅ i18n `Search.{suggestionsLabel,seeAllResults,noSuggestions,searching}`.
- ✅ `npx tsc --noEmit` + `next lint` curat. Dropdown testat interactiv de owner
  (2026-09-10): sugestii la tastare, Enter/click → PDP, „Vezi toate" → `/search`.

## Rollback

`ROLLBACK.md` → „...Faza A / Faza B / Faza C" + `rollback/task-25-search-meilisearch/`,
`rollback/task-25-faza-b/`, `rollback/task-25-faza-c/`.

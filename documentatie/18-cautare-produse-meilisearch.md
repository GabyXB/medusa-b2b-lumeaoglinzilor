# §30 — Căutare produse (MeiliSearch) — task 25

Starter-ul B2B livrează căutarea **dezactivată**: input-urile din nav și din pagina
`store` erau `disabled` hardcodat, fără rută de rezultate și fără provider (upstream
așteaptă un plugin de search). Task 25 adaugă căutare full-text reală, insensibilă la
diacritice („oglinda" ↔ „oglindă").

Împărțit în faze:

- **Faza A** — infra + indexare (backend). Vezi `ROLLBACK.md` → „Faza A".
- **Faza B** — rută publică + pagina `/search` + bara din nav.
- **Faza C** — dropdown de autocomplete în bara de căutare.

---

## Faza A — recapitulare (implementat 2026-09-10)

- **Provider:** MeiliSearch self-hosted — container Docker `medusa-meilisearch`
  (`docker-compose.yml`, port `127.0.0.1:7700`, volum `meilisearch-data`),
  `pnpm meili:{up,down,logs}`.
- **Modul custom `search`** (`backend/src/modules/search/`) — tipar identic cu `fx-rate`:
  serviciu peste un client extern, fără model de date (indexul trăiește în MeiliSearch).
  `client.ts` folosește `import("meilisearch")` dinamic (pachetul e ESM, backend-ul CJS).
  Se înregistrează în `medusa-config.ts` **doar** dacă `MEILISEARCH_HOST` +
  `MEILISEARCH_API_KEY` sunt setate.
- **Sync:** `subscribers/product-search-sync.ts` (`product.{created,updated,deleted}`),
  `jobs/reindex-search.ts` (rebuild nightly, `0 3 * * *`), `scripts/reindex-search.ts`
  (rulat o dată după prima configurare: `pnpm medusa exec ./src/scripts/reindex-search.ts`).
- `settings.ts` declară `searchableAttributes` (title, subtitle, categorii, taguri, SKU,
  descriere — în ordinea greutății), `filterableAttributes` (inclusiv `option_shape`,
  rezervat pentru filtrul „Alege din vitrină", task 5) și `typoTolerance`.

---

## Faza B — cod

### 1. Rută publică — `backend/src/api/store/search/route.ts` (nou)

`GET /store/search?q=&limit=&offset=` → proxy către modulul `search`. Cheia API rămâne
pe server; storefront-ul primește doar hit-uri „ușoare" (id/handle/title/thumbnail).
E sub middleware-ul standard `/store` (necesită `x-publishable-api-key` — SDK-ul îl
atașează automat).

```ts
const q = (req.query.q ?? "").toString().trim()
const limit = clamp(parseInt((req.query.limit ?? "12").toString(), 10), 1, 100)
const offset = clamp(parseInt((req.query.offset ?? "0").toString(), 10), 0, 10_000)

if (!q) return res.json({ query: "", hits: [], estimatedTotalHits: 0, limit, offset })

// 1. Calea normală — modulul `search`
let service: SearchModuleService | undefined
try { service = req.scope.resolve<SearchModuleService>(SEARCH_MODULE) } catch { /* nregistrat */ }

if (service?.isEnabled()) {
  try {
    return res.json(await service.search(q, { limit, offset }))
  } catch (e) {
    logger.error(`[store/search] MeiliSearch a eșuat (q="${q}"): ${...}`)
    // cădem pe fallback-ul Postgres
  }
}

// 2. Fallback Postgres — fără provider sau Meili indisponibil
const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
const { data, metadata } = await query.graph({
  entity: "product",
  fields: ["id", "handle", "title", "subtitle", "thumbnail", "status",
           "collection.id", "collection.title", "categories.id", "categories.handle"],
  filters: { status: "published", title: { $ilike: `%${q}%` } },
  pagination: { skip: offset, take: limit, order: { created_at: "DESC" } },
})
```

Fallback-ul degradează grațios: căutare simplă `ILIKE` pe titlu, **fără** insensibilitate
la diacritice. În mod normal nu se atinge (modulul e activ).

### 2. Data layer storefront — `storefront/src/lib/data/search.ts` (nou)

```ts
export const searchProducts = async (
  q: string,
  { limit = 12, offset = 0 } = {}
): Promise<ProductSearchResult> => {
  const query = q.trim()
  const fallback = { query, hits: [], estimatedTotalHits: 0, limit, offset }
  if (!query) return fallback

  return sdk.client
    .fetch<ProductSearchResult>("/store/search", {
      method: "GET",
      query: { q: query, limit, offset },
      next: { ...(await getCacheOptions("search")) },
    })
    .catch(() => fallback)   // căutarea nu trebuie să dea crash pe pagină
}
```

### 3. Pagina de rezultate — `storefront/src/app/[countryCode]/(main)/search/page.tsx` (nou)

- `?q=` + `?page=`, SSR, `export const dynamic = "force-dynamic"`, `robots: { index: false }`.
- Fără `q` → doar bara de căutare + hint (`Search.emptyHint`).
- Cu `q`: `searchProducts` întoarce id-uri **în ordinea relevanței** → hidratăm cu
  `listProducts({ queryParams: { id: ids } })` ca să obținem preț/stoc pe regiunea
  curentă → reordonăm produsele după lista de id-uri → randăm aceeași grilă
  `ProductPreview` ca în `store`, cu `Pagination` (bazată pe `estimatedTotalHits`).

```tsx
const ids = hits.map((h) => h.id)
const { response: { products } } = await listProducts({
  pageParam: 1,
  queryParams: { id: ids, limit: ids.length } as HttpTypes.StoreProductParams,
  countryCode,
})
const byId = new Map(products.map((p) => [p.id, p]))
const ordered = ids.map((id) => byId.get(id)).filter(Boolean)   // relevanța din Meili
```

De ce două cereri: indexul Meili nu ține prețuri (variază pe regiune/customer group);
`/store/products` face calculul corect. Același tipar ca `getProductsById`.

### 4. Bara de căutare — `storefront/src/modules/layout/components/search-bar/index.tsx` (nou)

Client component. Submit → `router.push('/{countryCode}/search?q=...')`. Prop
`variant`: `"nav"` (bara întunecată „street" din header) / `"panel"` (meniu mobil,
pagina de rezultate). Pe `/search` prefills din `?q=`.

```tsx
const submit = (e) => {
  e.preventDefault()
  const q = value.trim()
  if (!q) return
  onNavigate?.()                      // închide meniul mobil
  router.push(`/${countryCode}/search?q=${encodeURIComponent(q)}`)
}
```

### 5. i18n — `storefront/messages/{ro,en}/shop.json`

Namespace nou `Search` (kicker, placeholder, `titleFor`, `resultsCount` cu `plural`,
`noResults`, `emptyHint`, meta).

---

## Integrare în UI (fișiere modificate)

Cele trei input-uri `disabled` din starter au fost înlocuite cu `<SearchBar>`:

- `layout/templates/nav/index.tsx` — desktop: `<SearchBar variant="nav" className="mr-2 hidden small:block max-w-[16rem]" />`.
- `layout/components/mobile-menu/mobile-menu.tsx` — bloc `<SearchBar variant="panel" onNavigate={() => setIsOpen(false)} />` sus în panou (închide meniul la submit).
- `store/components/refinement-list/search-in-results/index.tsx` — rescris ca wrapper peste `<SearchBar variant="panel" />` (trimite la `/search`, nu mai restrânge pe `listName`).

Backup pre-modificare: `rollback/task-25-faza-b/{nav.index.tsx,mobile-menu.tsx,search-in-results.index.tsx}`.

---

## Verificare (live, 2026-09-10)

Backend:
```
GET /store/search?q=laptop&limit=3   → 200, hit "16\" Ultra-Slim AI Laptop" primul
GET /store/search?q=oglinda          → 200, prinde "Oglindă" (insensibil la diacritice)
GET /store/search?q=                 → 200, { hits: [], estimatedTotalHits: 0 }
```

Storefront:
```
GET /ro/search?q=laptop   → „Rezultate pentru „laptop"", 4 produse în grilă
GET /ro/search?q=oglindă  → 2 produse (diacritice din URL OK)
GET /ro/search            → titlu „Căutare" + hint, fără grilă
```

`npx tsc --noEmit` — curat în `backend/` și `storefront/`.

---

---

## Faza C — autocomplete dropdown — cod

Dropdown de sugestii sub `<SearchBar>`, pe măsură ce scrii. **Fără rută/endpoint nou**:
reutilizează server action-ul `searchProducts` (fișierul `lib/data/search.ts` are
`"use server"`, deci exporturile lui sunt callable direct din client) cu `limit: 6`.

### `search-bar/suggestions.tsx` (nou)

Listbox: max 6 rânduri produs (thumbnail `<img>` + titlu) + un rând-footer „Vezi toate
rezultatele pentru «q»". `onMouseDown` cu `preventDefault` (nu `onClick`) — se declanșează
înainte de `blur`-ul inputului, altfel dropdown-ul s-ar închide înainte de navigare.
Stări separate „Se caută…" / „Nicio sugestie".

### `search-bar/index.tsx` (modificat)

```tsx
// debounce 250ms + guard anti-race
useEffect(() => {
  const q = value.trim()
  if (q.length < MIN_CHARS) { setResults([]); setOpen(false); return }
  setLoading(true); setOpen(true)
  const h = setTimeout(async () => {
    latestQuery.current = q
    const res = await searchProducts(q, { limit: SUGGEST_LIMIT })
    if (latestQuery.current !== q) return        // răspuns stale — ignoră
    setResults(res.hits); setLoading(false)
  }, DEBOUNCE_MS)
  return () => clearTimeout(h)
}, [value])
```

- Tastatură: `↓`/`↑` mută `activeIndex` (ultimul index = rândul „Vezi toate"), `Enter`
  pe un rând → PDP `/{cc}/products/{handle}` sau `/search`, `Enter` fără selecție →
  submit normal, `Esc` închide.
- ARIA: input `role="combobox"` + `aria-expanded` / `aria-controls` / `aria-autocomplete="list"`
  / `aria-activedescendant`; `<ul role="listbox">`, rânduri `role="option"` + `aria-selected`.
- Închidere: `Esc`, `blur` (cu delay 120 ms), schimbarea rutei.
- Identic pentru `variant` „nav" și „panel" (doar culorile diferă).

### i18n

`Search.{suggestionsLabel, seeAllResults ({query}), noSuggestions, searching}` în
`messages/{ro,en}/shop.json`.

Culoarea dropdown-ului (nav) folosește paleta existentă `street-*` (dusk chrome):
`bg-street-900` panou, `bg-street-800` rând activ, `border-street-line`. O încercare
de recolorare în albastru mai deschis (`dusk-*`) a fost făcută și **retrasă** pe
2026-09-10 (owner).

### Verificare

`npx tsc --noEmit` + `next lint` curat; paginile randează (home + `/search` → 200).
Dropdown-ul de autocomplete — testat interactiv de owner pe 2026-09-10: sugestiile apar
la tastare, click / Enter pe un rând deschide PDP-ul, rândul „Vezi toate rezultatele"
duce la `/search`. OK.

---

## Rollback

`ROLLBACK.md` → „Căutare produse — MeiliSearch, Faza B (Task 25)" + „...Faza C (Task 25)".
Fișiere noi (revert = ștergere): ruta, `lib/data/search.ts`, pagina `/search`,
`components/search-bar/{index,suggestions}.tsx`. Fișiere modificate cu backup în
`rollback/task-25-faza-b/` + `rollback/task-25-faza-c/`: `shop.{ro,en}.json`,
cele 3 fișiere de integrare UI, `search-bar/index.tsx`.

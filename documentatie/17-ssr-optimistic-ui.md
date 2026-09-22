# 29. Optimistic UI + verificare SSR în producție (task 21)

Task 21 are două părți. **Partea 1 (Optimistic UI)** era deja implementată — vezi
mai jos inventarul + `ROLLBACK.md` (intrarea „task 21, Partea 1", codul de promoție).
**Partea 2 (SSR)** e o verificare, nu cod: se confirmă că storefront-ul, în producție,
e servit **compilat / randat pe server**, nu „compilat la vizitator". Rezultatul
verificării + recomandările sunt mai jos.

Wishlist / favorite: **nu se implementează în task 21** (decizie owner, 2026-09-10).
Nu există în cod (0 fișiere) și ar cere un modul backend + link — rămâne task separat.

---

## 29.1 Partea 1 — Optimistic UI (stare curentă, fără cod nou)

Mecanism ales: **`useOptimistic` + Server Actions + rollback**, centralizat în
`storefront/src/lib/context/cart-context.tsx` (`CartProvider`). Proiectul **nu**
folosește React Query — nu se introduce pentru asta.

Tipar comun în fiecare handler: salvează `structuredClone(prev)` → `setOptimisticCart(...)`
(UI reacționează instant) → `await <serverAction>()` → la `.catch` face
`setOptimisticCart(prevCart)` (rollback) + `toast.error(...)`.

| Acțiune | Handler | Optimistic | Note |
|---|---|---|---|
| Add to cart | `handleOptimisticAddToCart` (via `addToCartEventBus`) | DA | inserează line item „fantomă" (`__optimistic__-<variantId>`), recalculează subtotal; blochează dacă coșul e „pending approval" |
| Șterge line item | `handleDeleteItem` | DA | folosit de `DeleteButton` / `item-full` |
| Update cantitate ± / input | `handleUpdateCartQuantity` | DA | `item-full/index.tsx` (`+`/`-` + `<Input type=number>`); pe id optimist încă nesincronizat sare apelul la server |
| Golire coș | `handleEmptyCart` | DA | |
| Aplică cod promo | `handleAddPromotionCode` | DA | adăugat în task 21 Partea 1 (§ ROLLBACK); id optimist `__optimistic__-promotion-<code>` |
| Șterge cod promo | `handleRemovePromotionCode` | DA | idem |

Acțiuni **fără** optimistic UI (candidate viitoare, neincluse acum):

- Adrese cont (`account/@dashboard/addresses`) — add/edit/delete adresă.
- Flux Oferte (quote) — accept/reject/mesaj.
- Note pe line item (`AddNoteButton`).
- Wishlist — nu există (vezi mai sus).

Acestea folosesc `revalidatePath`/`revalidateTag` clasic (round-trip vizibil). Dacă
se dorește optimistic și aici, se extinde același tipar — task separat, cu roadmap
propriu.

---

## 29.2 Partea 2 — SSR / build în producție

### Cum e conceput (lanțul de comenzi)

`storefront/package.json`:

| Script | Rulează | Efect |
|---|---|---|
| `pnpm build` | `await-backend` → `launch-storefront build` → **`next build`** | compilează O SINGURĂ DATĂ tot bundle-ul (server + client), în `.next/` |
| `pnpm start` | `launch-storefront start` → **`next start -p 8000`** | pornește serverul Node care servește build-ul din `.next/`; randează HTML pe server la fiecare cerere |
| `pnpm dev` | `await-backend` → `launch-storefront dev` → **`next dev -p 8000`** | server de dezvoltare: compilează fiecare rută **la prima vizită**, build React de development, fără minificare |

`launch-storefront` = `medusajs-launch-utils/src/storefrontLauncher.js`. Nu adaugă
nimic legat de randare — doar așteaptă backend-ul, aduce cheia publishable prin
`/key-exchange` dacă lipsește, apoi deleagă la `next build` / `next start` / `next dev`.

`next.config.js`: fără `output: "standalone"`, fără `output: "export"`. Deci `next start`
este serverul standard Node de producție (SSR + Route Handlers + optimizare imagini
`sharp`). `reactStrictMode: true`, `typescript.ignoreBuildErrors: true` (build-ul nu
pică pe erori TS — de reținut la verificare).

### Static vs dynamic — ce se întâmplă efectiv

`src/app/[countryCode]/(main)/layout.tsx` face pe **fiecare** request:

```
const customer = await retrieveCustomer()          // → getAuthHeaders() → await cookies()
const cart     = await retrieveCartForRegion(...)   // → citește cookie-ul de coș
```

Citirea `cookies()` în layout **forțează randare dinamică** pentru toate rutele de
sub `(main)` (și analog pentru `(checkout)`). Concret: în `next build` practic
**toate** paginile ies `ƒ (Dynamic) — server-rendered on demand`, nu `○ (Static)`.

Asta este **corect și intenționat** pentru un magazin B2B:

- Prețurile depind de compania clientului (tag de cache `products` este per-vizitator,
  vezi comentariul din `src/lib/data/cookies.ts` → `PUBLIC_CACHE_TAGS`).
- Coșul, aprobările, limita de cheltuială sunt per-sesiune.

Datele **100% publice** sunt totuși cache-uite partajat între vizitatori (tag-uri
neprefixate cu `_medusa_cache_id`): `regions`, `collections`, `categories`,
`campaigns`. Restul (`carts`, `customers`, `products`, `orders`, `quotes`,
`approvals`...) se prefixează cu `_medusa_cache_id` → cache per-vizitator, invalidat
prin `revalidateTag` la mutații (masiv în `src/lib/data/cart.ts`).

Rute cu `dynamicParams = true` fără `generateStaticParams` (`products/[handle]`,
`collections/[handle]`, `categories/[...category]`, `store`): oricum dinamice din
cauza layout-ului; parametrul e redundant azi dar inofensiv.

### Concluzia verificării

- **În producție (`pnpm build` + `pnpm start`): vizitatorul NU compilează nimic.**
  Primește HTML randat pe server dintr-un bundle deja compilat. „Se compilează la
  vizitator" este imposibil în acest mod.
- **Singurul scenariu care produce simptomul** (compilare la prima vizită, lent,
  bundle mare de development) este rularea cu **`next dev`**. Scripturile actuale de
  pornire locală (`hard-restart.ps1`, `soft-restart.ps1`) și nota din `docker-compose.yml`
  pornesc `pnpm dev` pentru storefront — deci **azi, pe mediul local/self-host,
  storefront-ul rulează în dev mode**, nu compilat.

### Recomandare — cum se rulează COMPILAT (manual)

Nu s-a adăugat script de restart (decizie owner). Pornire manuală a storefront-ului
în mod producție:

```bash
cd storefront
pnpm build      # necesită backend-ul pornit (aduce cheia publishable prin /key-exchange)
pnpm start      # next start -p 8000 — servește build-ul, randare pe server
```

De verificat după pornire:

- La `pnpm build`, în tabelul de rute Next: coloana tip = `ƒ` pe paginile de magazin
  (așteptat), fără erori de build (atenție: erorile TS sunt suprimate de config).
- `NODE_ENV` = `production` în procesul `next start` (setat automat de `next start`).
- Prima vizită pe o rută nouă e **instant** (fără „Compiling /..." în log) — spre
  deosebire de `next dev`.
- `.next/` prezent și populat înainte de `pnpm start` (altfel `next start` refuză
  să pornească).

### Recomandări viitoare (neimplementate — necesită roadmap separat)

1. **`generateStaticParams` + ISR** pe `products/[handle]` și `collections/[handle]`
   pentru varianta needeschisă (vizitator neautentificat, preț „catalog"): ar permite
   HTML pre-randat + `revalidate` periodic. Blocaj actual: layout-ul `(main)` citește
   `cookies()` → ar trebui izolat pe segmente (ex. sub-layout fără cookie pentru
   zonele publice) ca ISR-ul să aibă efect.
2. **Script `prod-restart.ps1`** dacă owner-ul se răzgândește: geamăn cu
   `hard-restart.ps1` dar `pnpm build` + `pnpm start` pentru storefront, fără
   ștergerea `.next`.
3. Curățare `dynamicParams = true` redundant, după ce se clarifică (1).

---

## 29.3 Fișiere atinse

Doar documentație / index. **Fără modificări de cod** în task 21 Partea 2.

| Fișier | Modificare |
|---|---|
| `documentatie/17-ssr-optimistic-ui.md` | acest fișier (nou, §29) |
| `documentatie/README.md` | + rând §29 în ambele tabele |
| `tasks/21-optimistic-ui-ssr.md` | status → verificat (Partea 2) / done (Partea 1) |
| `tasks/README.md` | linie status task 21 |
| `ROLLBACK.md` | notă: Partea 2 = doc, fără revert de cod |

Backup fișiere modificate: `rollback/task21-ssr-verificare/`.

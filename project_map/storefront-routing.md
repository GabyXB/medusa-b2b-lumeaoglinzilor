# storefront-routing — `storefront/src/app/**` + middleware + i18n + SEO

Next.js 15.5 App Router. Toate paginile publice sunt sub `[countryCode]/` (prefix de țară impus de
middleware). Route groups: `(main)` = layout cu nav/footer, `(checkout)` = layout minimal.
`account/` folosește parallel routes `@dashboard` (logat) / `@login` (nelogat).

## Rădăcină rutare

| Fișier | Rol |
|---|---|
| `middleware.ts` | Edge middleware: mapează țară→regiune (cache 1h in-memory), redirect dacă lipsește prefixul de țară. Detectare: URL → header IP (`x-vercel-ip-country`/`cf-ipcountry`) → `NEXT_PUBLIC_DEFAULT_REGION` → prima regiune. Folosește `fetch` brut, nu SDK. Cookie `_medusa_cache_id` = `httpOnly`+`sameSite=lax`+`secure` (prod). Rezilient la backend jos (try/catch pe regiuni → `next()`, nu 500 global) — securitate B7. |
| `app/layout.tsx` | Root layout (html/body, providers globali, font). |
| `app/not-found.tsx` | 404 global (fără country code). |
| `app/robots.ts` | Generează `robots.txt`. |
| `app/sitemap.ts` | Generează `sitemap.xml` (produse, categorii, colecții, pagini statice). |
| `app/api/healthcheck/route.ts` | Endpoint healthcheck pentru Railway/monitorizare. |

## `[countryCode]/(main)/**` — magazin public

| Fișier | Rol |
|---|---|
| `(main)/layout.tsx` | Layout cu nav + footer + mega menu; fetch regiuni/categorii. |
| `(main)/page.tsx` | Homepage (hero, campanie, vitrine categorii, produse featured, benzi B2B/trust). |
| `(main)/not-found.tsx` | 404 în contextul țării. |
| `(main)/store/page.tsx` | Listing magazin cu filtre/faceted search + paginare. |
| `(main)/search/page.tsx` | Rezultate căutare produse (`?q=&page=`, task 25 Faza B). SSR `force-dynamic`, `robots: noindex`. Id-uri din `/store/search` (MeiliSearch, ordine = relevanță) → hidratare `listProducts({ id })` pt. preț/regiune → grila `ProductPreview` + `Pagination`. |
| `(main)/categories/[...category]/page.tsx` | Pagină categorie (catch-all pentru ierarhie). |
| `(main)/collections/[handle]/page.tsx` | Pagină colecție. |
| `(main)/products/[handle]/page.tsx` | PDP — detaliu produs (galerie, buy box, variante, related). |
| `(main)/cart/page.tsx` + `loading.tsx` + `not-found.tsx` | Pagina coș. |
| `(main)/order/confirmed/[id]/page.tsx` + `loading.tsx` | Confirmare comandă. |
| `(main)/contact/page.tsx` | Pagina Contact (consumă `contact-info`). |
| `(main)/privacy-policy/page.tsx`, `terms-of-sale/page.tsx`, `cookie-policy/page.tsx` | Pagini legale (consumă `legal-pages`, handle `gdpr` / `terms` / `cookies`). |
| `(main)/cookie-settings/page.tsx` | Editor preferințe cookie (`<CookieSettingsPanel>`); `robots: noindex`. |
| `(main)/reset-password/page.tsx` | Formular resetare parolă (din link email). |
| `(main)/auth/google/callback/page.tsx` | Landing pentru callback-ul OAuth Google (linking/login). |

### `account/` (parallel routes)

| Fișier | Rol |
|---|---|
| `account/layout.tsx` | Alege slotul `@dashboard` vs `@login` după starea de autentificare. |
| `account/@login/page.tsx` | Ecran login/register/forgot. |
| `account/@dashboard/layout.tsx` + `page.tsx` + `loading.tsx` | Shell dashboard cont + overview. |
| `account/@dashboard/profile/`, `addresses/`, `orders/`, `orders/details/[id]/` | Secțiuni cont (profil, adrese, comenzi + detaliu). |
| `account/@dashboard/company/page.tsx` | Gestiune companie + angajați (company-admin). |
| `account/@dashboard/approvals/page.tsx` | Aprobări (cereri de la angajați / status). |
| `account/@dashboard/quotes/page.tsx` + `loading.tsx` + `details/[id]/page.tsx` | Listă + detaliu oferte. |
| `account/@dashboard/quotes/components/*` | UI ofertă în context cont: `quote-details`, `quote-messages`, `quotes-overview`, `quote-status-badge`, `quote-table`. |

## `[countryCode]/(checkout)/**`

| Fișier | Rol |
|---|---|
| `(checkout)/layout.tsx` | Layout minimal (fără nav/footer). |
| `(checkout)/checkout/page.tsx` | Pagina de checkout (adresă, livrare, plată, review). |
| `(checkout)/not-found.tsx` | 404 în flux checkout. |

## i18n

| Fișier | Rol |
|---|---|
| `i18n/locales.ts` | Lista limbilor + configurare `next-intl`. |
| `i18n/request.ts` | Încarcă mesajele per request (server). |

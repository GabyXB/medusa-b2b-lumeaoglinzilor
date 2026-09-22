# storefront-data-layer — `storefront/src/lib/**`

Tot ce nu e UI: fetch server-side către Medusa, helper-e, context React, config. Fișierele din `data/`
sunt `"use server"` și folosesc `sdk` din `config.ts` + headere/cache din `cookies.ts`.

## `lib/config.ts` & branding

| Fișier | Rol |
|---|---|
| `config.ts` | Configurează o singură dată clientul Medusa JS SDK (`sdk`) — backend URL, publishable key. |
| `site-config.ts` | `STORE_NAME` din `NEXT_PUBLIC_STORE_NAME` (branding într-un singur loc). |
| `constants.tsx` | Constante partajate (metode de plată → label/icon, etc.). |

## `lib/data/**` — un fișier per domeniu

| Fișier | Rol |
|---|---|
| `data/cookies.ts` | Headere auth (`getAuthHeaders`), cache tags/options Next, set/clear token & cart id în cookies. Bază pentru toate celelalte. |
| `data/regions.ts` | `listRegions`, `getRegion(countryCode)` — cu cache; folosit de middleware & pagini. |
| `data/cart.ts` | Retrieve/create/update cart, `getOrSetCart`, add/update/delete line items, aplicare promo, set adrese/shipping. Fișierul central de checkout. |
| `data/cart-event-bus.ts` | Event bus client pentru „add to cart" (deschide drawer-ul, animații). |
| `data/customer.ts` | `retrieveCustomer` (tип B2B cu company), status verificare email, resend/confirm cod verificare, update profil. |
| `data/companies.ts` | CRUD companie + angajați din storefront (company-admin). |
| `data/approvals.ts` | Listă/retrieve/update aprobări + `startApprovalFlow(approvalId, cartId)`. |
| `data/quotes.ts` | `createQuote`, `fetchQuotes`, `fetchQuote`, `fetchQuotePreview`, accept/reject, mesaje. |
| `data/orders.ts` | `retrieveOrder`, `listOrders`, `getOrderShippingInfo` (AWB/tracking). |
| `data/products.ts` | `getProductByHandle`, `listProducts`, `listProductsWithSort`, `getProductsById`. |
| `data/catalog.ts` | Filtre pe atribute: `listCategoryAttributeFilters`, `searchProductsByAttributes` (store cu faceted filtering). |
| `data/categories.ts` | `listCategories`, `getCategoryByHandle`. |
| `data/collections.ts` | `retrieveCollection`, `listCollections`, `getCollectionByHandle`. |
| `data/product-options.ts` | `listGlobalProductOptions` — opțiuni globale pentru filtre. |
| `data/campaigns.ts` | `getActiveCampaign` — banner homepage. |
| `data/search.ts` | `searchProducts(q, {limit, offset})` — apelează `GET /store/search` (task 25 Faza B); `.catch` → rezultat gol. Întoarce hit-uri „ușoare"; pagina `/search` le hidratează cu `listProducts({ id })`. |
| `data/contact.ts` | `getContactInfo` — date de contact magazin (footer / pagina Contact). |
| `data/legal.ts` | `getLegalPage(handle)` — conținut pagini legale. |
| `data/fulfillment.ts` | `listCartShippingMethods`, `listCartFreeShippingPrices` (nudge transport gratuit). |
| `data/payment.ts` | `listCartPaymentMethods(regionId)`. |
| `data/locale.ts` | `setLocale` — persistă limba în cookie. |
| `data/romania-locations.ts` | `ROMANIA_COUNTIES`, `getCitiesForProvince`, `getPostalCodeForCity` — combobox județ/oraș + autofill cod poștal la checkout (task 19). Consumă `ro-postal-codes.json`. |
| `data/ro-postal-codes.json` | Dataset coduri poștale per localitate (generat din `localitati-master`). |

## `lib/util/**` — helper-e pure

| Fișier | Rol |
|---|---|
| `util/money.ts`, `get-product-price.ts`, `get-precentage-diff.ts` | Formatare preț, calcul preț variantă/reducere. |
| `util/get-checkout-step.ts` | Determină pasul curent de checkout din starea cart-ului. |
| `util/check-spending-limit.ts`, `get-cart-approval-status.ts`, `map-approvals-by-cart-id.ts` | Oglinda pe frontend a regulilor B2B de limită/aprobare. |
| `util/attribute-filter-query.ts`, `option-value-query.ts`, `sort-products.ts` | Construire/parsare query params pentru store filtering & sort. |
| `util/address.ts`, `compare-addresses.ts` | Normalizare/comparare adrese. |
| `util/diacritics.ts` | `normalizeForSearch` — strip diacritice RO pentru căutare/matching. |
| `util/convert-cart-to-csv.ts` | Export cart → CSV (bulk order B2B). |
| `util/cookie-consent.ts` | Primitive consimțământ cookie: tipuri, `parseConsent`/`serializeConsent` (pure), `getClientConsent`/`writeClientConsent` (client). Cookie `mo_cookie_consent`, versionat (`CONSENT_VERSION`), 12 luni. `layout.tsx` îl citește server-side inline via `next/headers`. |
| `util/inventory.ts`, `validation.ts`, `metadata.ts`, `env.ts`, `medusa-error.ts`, `isEmpty.ts`, `repeat.ts` | Utilitare mărunte (stoc, validare form, metadata SEO, env guard, mapare erori Medusa). |
| `util/password-policy.ts` | Regula unică de parolă (min 8 + o cifră), UX-only — mirror al `backend/src/lib/password-policy.ts`. Folosit de `util/validation.ts` (`validatePassword`) și `lib/data/customer.ts` (pre-check în `signup`/`resetPassword`). Enforcement real e pe backend (`api/auth/middlewares.ts`). §53. |

## `lib/context/**` & `lib/hooks/**`

| Fișier | Rol |
|---|---|
| `context/cart-context.tsx` | Provider client cu starea cart-ului + acțiuni optimiste. |
| `context/modal-context.tsx` | Provider pentru modale globale. |
| `hooks/use-in-view.tsx` | IntersectionObserver hook (lazy / animații). |
| `hooks/use-toggle-state.tsx` | Toggle boolean reutilizabil (drawer-e, accordion). |

## `lib/auth/**`

| Fișier | Rol |
|---|---|
| `auth/google.ts` | `getGoogleLoginLocation` (URL OAuth), decode token, flux de callback/linking Google (task 10). |

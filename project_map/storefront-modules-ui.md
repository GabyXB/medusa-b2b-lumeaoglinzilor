# storefront-modules-ui — `storefront/src/modules/**` + styles + types

UI pe domenii. Convenție: `<domain>/components/<name>/index.tsx` (unitate UI) + `<domain>/templates/*`
(compun componente într-o pagină). Paginile din `app/**` importă mai ales `templates/`.

> Design în curs: redesign „Vitrina" (dusk-shopfront: street/lamp/brass tokens, font Marcellus) — vezi memoria `redesign_storefront_vitrina`. Homepage e primul refăcut.

## account/ — cont client & B2B

| Fișier / grup | Rol |
|---|---|
| `templates/account-layout.tsx`, `login-template.tsx` | Shell-ul paginii de cont / pagina de login. |
| `components/login/`, `register/`, `forgot-password/`, `reset-password-form/` | Formulare autentificare. |
| `components/google-login/` | Buton „Continuă cu Google" + inițiere OAuth. |
| `components/verify-email-pending/` | Ecran „verifică-ți emailul" + reintroducere cod. |
| `components/account-nav/`, `account-button/`, `account-info/`, `overview/` | Navigație + antet + overview dashboard. |
| `components/profile-card/`, `security-card/` | Editare date personale / parolă & securitate. |
| `components/address-book/`, `address-card/{add-address,edit-address-modal}` | Gestiune adrese (combobox județ/oraș RO); câmpuri identice cu checkout (`street`+`street_number` separate, telefon obligatoriu, `validateAddress()`) — §54. |
| `components/company-card/`, `employees-card/{index,employee,employee-wrapper}`, `invite-employee-card/` | Gestiune companie & angajați (company-admin). |
| `components/approval-settings-card/` | Setări de aprobare ale companiei. |
| `components/approval-card/`, `approval-card-actions/`, `pending-customer-approvals/`, `approval-requests-admin-list/{pending,approved,rejected}-list` | Fluxul de aprobări (listă + acțiuni approve/reject). |
| `components/order-card/`, `order-overview/` | Istoric comenzi. |
| `components/quote-card/` | Card ofertă în overview cont. |
| `components/previously-purchased/{index,product}` | „Cumpărate anterior" (reorder rapid B2B). |
| `components/resource-pagination/` | Paginare pentru listele din cont. |

## cart/

| Fișier / grup | Rol |
|---|---|
| `templates/{index,items,preview,summary}.tsx` | Pagina coș + listă linii + preview (drawer) + rezumat totaluri. |
| `components/cart-drawer/`, `cart-button/` | Drawer coș + buton în nav cu badge. |
| `components/item-full/`, `item-preview/` | Rând linie coș (pagină vs drawer). |
| `components/cart-totals/`, `applied-promotions/` | Totaluri + promoții aplicate. |
| `components/approval-status-banner/` | Banner „acest coș necesită aprobare". |
| `components/add-note-button/`, `cart-to-csv-button/`, `sign-in-prompt/`, `empty-cart-message/` | Acțiuni auxiliare coș (notă, export CSV, prompt login, coș gol). |

## checkout/

| Fișier / grup | Rol |
|---|---|
| `templates/checkout-form/`, `checkout-summary/` | Formularul principal + rezumatul lateral. |
| `components/contact-details{,-form}/`, `shipping-address{,-form}/`, `billing-address{,-form}/` | Secțiuni date contact / livrare / facturare. |
| `components/country-select/{index,romania-select}`, `province-select/`, `city-select/` | Selectoare țară/județ/oraș (RO cu combobox + autofill cod poștal). |
| `components/address-select/` | Alegere adresă salvată. |
| `components/company{,-form}/` | Câmpuri companie la checkout (B2B). |
| `components/shipping/` | Alegere metodă de livrare. |
| `components/payment/`, `payment-container/`, `payment-button/`, `payment-wrapper/{index,stripe-wrapper}`, `payment-test/` | Selecție + inițiere plată (Stripe wrapper + provider de test). |
| `components/promotion-code/` | Aplicare cod promoțional. |
| `components/review/`, `submit-button/`, `checkout-totals/`, `error-message/` | Pas review + submit + totaluri + erori. |

## products/ — PDP & preview

| Fișier / grup | Rol |
|---|---|
| `templates/{index,product-info,product-actions-wrapper}/` | Layout PDP + bloc info + wrapper acțiuni. |
| `components/image-gallery/`, `thumbnail/` | Galerie imagini produs. |
| `components/product-actions/{index,option-select,mobile-actions}` | Buy box: selecție variantă + add to cart (+ bară mobilă). |
| `components/product-price/`, `product-preview/{index,price,preview-add-to-cart}` | Preț PDP + card produs în grile. |
| `components/product-variants-table/`, `bulk-table-quantity/` | Tabel variante cu cantități (comandă bulk B2B). |
| `components/product-tabs/{index,accordion}`, `product-facts/` | Taburi descriere / specificații. |
| `components/product-dimensions/{index,wall-tool,room-scenes,use-mirror-size,wall-fit}` | `index` = linia de dimensiuni din coloana de cumpărare; `wall-tool` = secțiunea lată „vezi pe peretele tău" (task 36): scene SVG la scară fixă, 4 camere, siluetă 170 cm, mărimea variantei selectate; `wall-fit.check.mjs` = verificare (`node`). |
| `components/selected-variant/` | Context client: varianta aleasă în `product-actions` → citită de `product-dimensions`. |
| `components/product-sticky-bar/` | Bară sticky cu preț + add to cart la scroll. |
| `components/related-products/` | Produse similare. |

## store/ — listing & filtre

| Fișier / grup | Rol |
|---|---|
| `templates/{index,paginated-products}.tsx` | Layout store + grilă paginată. |
| `components/refinement-list/{index,category-list,attribute-filter,options-picker,search-in-results,sort-products}` | Panou de filtre faceted (categorii, atribute, opțiuni, sortare). `search-in-results` = wrapper peste `<SearchBar>` → trimite la `/search` (task 25 Faza B; înainte era input `disabled`). |
| `components/pagination/`, `store-breadcrumb/` | Paginare + breadcrumb. |

## home/

| Fișier | Rol |
|---|---|
| `components/hero/` | Hero homepage. |
| `components/campaign-banner/` | Banner campanie activă. |
| `components/category-vitrine/` | Vitrine categorii. |
| `components/featured-products/{index,product-rail}` | Rând produse featured. |
| `components/b2b-band/`, `trust-strip/` | Benzi valoare B2B / încredere. `b2b-band` = pitch de onboarding „deschide cont de firmă"; se randează `null` pentru orice customer logat (verifică `retrieveCustomer`), vizibil doar anonimilor. |

## layout/ — chrome global

| Fișier | Rol |
|---|---|
| `templates/{index,nav,footer}/` | Header, footer, wrapper layout. `nav` randează `<SearchBar variant="nav">` (task 25 Faza B). |
| `components/mega-menu/{index,mega-menu}`, `mobile-menu/{index,mobile-menu}` | Meniu categorii desktop + mobil. `mobile-menu` include `<SearchBar variant="panel">` sus în panou. |
| `components/search-bar/{index,suggestions}` | Bară de căutare produse (client, task 25). `index` — submit → `/{countryCode}/search?q=` (Faza B), prop `variant: "nav" \| "panel"`, prefills din `?q=` pe `/search`. `suggestions` — dropdown de autocomplete (Faza C): debounce 250ms + guard anti-race pe server action-ul `searchProducts` (limit 6, fără endpoint), navigare tastatură, ARIA combobox. Folosită de nav, mobile-menu, `refinement-list/search-in-results`. |
| `components/language-switcher/` | Comutator limbă. |
| `components/cart-mismatch-banner/` | Avertizează când cart-ul aparține altei regiuni/companii. |

## order/ — pagini post-cumpărare

| Fișier | Rol |
|---|---|
| `templates/order-completed-template.tsx`, `order-details-template.tsx` | Confirmare + detaliu comandă. |
| `components/order-details/`, `order-summary/`, `items/`, `item/{index,item-unit-price,item-total-price}` | Rezumat + linii comandă. |
| `components/shipping-details/`, `billing-details/`, `payment-details/` | Blocuri adrese/plată. |
| `components/order-invoice-awb/` | Descărcare factură PDF + AWB/tracking. |
| `components/track-purchase/`, `help/` | Tracking colet + ajutor. |

## Domenii mici

| Fișier | Rol |
|---|---|
| `categories/templates/`, `categories/category-breadcrumb/` | Pagina categorie + breadcrumb. |
| `collections/templates/`, `collections/collection-breadcrumb/` | Pagina colecție + breadcrumb. |
| `contact/templates/contact-template.tsx` | Pagina Contact. |
| `legal/templates/legal-page-template.tsx` | Randare pagină legală. |
| `quotes/components/request-quote-prompt/`, `request-quote-confirmation/`, `request-quote-empty-cart-prompt/` | CTA „cere ofertă" (nav + coș): 3 stări — logat+produse (confirmare), logat+coș gol (popup „adaugă produse"), delogat (popup pași login/cont) — §55. |
| `shipping/components/free-shipping-price-nudge/` | „Mai adaugă X lei pentru transport gratuit". |

## common/, skeletons/ — pattern-uri (nu fișier cu fișier)

| Grup | Rol |
|---|---|
| `common/components/**` | Primitive UI reutilizabile: `button`, `input`, `checkbox`, `radio`, `native-select`, `combobox`, `modal`, `prompt-modal`, `divider`/`ornament-divider`, `thumbnail`, `line-item-price`/`line-item-options`, `localized-client-link`, `interactive-link`, `amount-cell`, `cart-totals`, `delete-button`. Stilizare + comportament, fără logică de business. |
| `common/components/cookie-consent/**` | Infra consimțământ cookie: `provider.tsx` (context client + `router.refresh()` la schimbare), `banner.tsx` (banner prima vizită: Acceptă tot / Respinge tot / Personalizează), `category-toggles.tsx` (necesare blocat / marketing), `settings-panel.tsx` (folosit de `/cookie-settings`), `index.ts` barrel. Montat în `app/layout.tsx`. |
| `common/icons/**` | ~35 componente SVG icon (one-off). Doar markup. |
| `skeletons/components/**`, `skeletons/templates/**` | Placeholder-e de loading pentru fiecare zonă majoră (cart, order, product grid, mega menu, etc.). Doar UI. |

## styles/ & types/

| Fișier | Rol |
|---|---|
| `styles/globals.css` | Tailwind base + tokeni tema „Vitrina" + stiluri globale. |
| `types/index.ts`, `global.ts`, `icon.ts` | Tipuri partajate storefront. |
| `types/{approval,company,quote}/{http,module,query,index}.ts`, `types/shipping-option/{http,index}.ts` | Tipuri per domeniu B2B (oglinda celor din backend). |

# 22 — SEO & Performanță (checklist)

Status: ÎN LUCRU (2026-09-10) — task-umbrelă; se bifează pe rând.

## Cerință
Set de îmbunătățiri SEO + performanță + curățenie storefront.

## Sub-checklist
### SEO / metadata
- [x] Meta titles + descriptions per pagină (homepage, listing, PDP, categorie, cont, legal)
      — via `generateMetadata` Next; template + fallback. **(2026-09-10)** template
      `%s | Lumea Oglinzilor` în `app/layout.tsx`; home/store/PDP/categorie/colecție
      actualizate; paginile `account/*` + `reset-password` trecute pe RO + `noindex`.
- [x] `sitemap.xml` — generat (`app/sitemap.ts`) din regiuni × produse × categorii + colecții. **(2026-09-10)**
- [x] `robots.txt` — `app/robots.ts` (permite public, blochează `/account`, `/checkout`,
      `/cart`, `/auth`, `/reset-password`, `/order/`, `/api/`). **(2026-09-10)**
- [x] `llm.txt` — **DONE (2026-09-14)**. `storefront/src/app/llms.txt/route.ts` — markdown
      static (llmstxt.org): descriere magazin + linkuri `/store`, `/contact`, politici +
      referință spre `sitemap.xml` (deliberat nu duplică sitemap-ul). Momentan blocat de
      poarta PIN pre-lansare, la fel ca `robots.txt`/`sitemap.xml` — normal.
- [x] Alt text la imagini (produse: din titlu/variantă; decorative: `alt=""`). **(2026-09-10)**
      `Thumbnail` primește `alt`; grila + PDP folosesc titlul produsului; copiile
      decorative rămân `alt=""`.
- [x] Canonical URLs + `hreflang` pentru rutele `[countryCode]`. **(2026-09-10)**
      canonical absolut self + `x-default` → `/ro` (helper `lib/util/metadata.ts`).
      Matrice `hreflang` completă pe țări: **exclusă deliberat** (limba e cookie,
      `[countryCode]` = regiune, nu limbă).
- [x] Open Graph / Twitter cards de bază. **(2026-09-10)** în `app/layout.tsx` +
      imagini auto (`opengraph-image.jpg` / `twitter-image.jpg`); PDP are OG/Twitter cu imaginea produsului.
- [~] Fix page titles (titluri corecte/unice) + fix footer links + fix broken links.
      **(2026-09-10)** titluri: gata (template + per pagină). Footer links: verificate,
      toate rezolvă la rute reale. „Broken links" în general: se re-verifică pe domeniul de producție.
- [x] Custom 404 page (`app/not-found.tsx`) — brandată. **(deja existentă — „Vitrina")**
- [x] Copyright year în footer — dinamic (`new Date().getFullYear()`). **(deja implementat)**

### Performanță
- [x] Compresie imagini + `next/image` peste tot (dimensiuni, `sizes`, lazy). **(2026-09-10)**
      `next/image` era deja peste tot (zero `<img>`); compresia Next e on by default;
      `sizes` corectate în `Thumbnail` + `ImageGallery`.
- [x] Link previews `og:image`/`twitter:image`: **FIX (2026-09-21)** — ieșeau `http://localhost:8000/...`; helper `pageSocial()` (documentatie §59, rollback 55). De testat cu Sharing Debugger după restart pe producție.
- [ ] Verificare page load speed (Lighthouse) — după ieșirea în producție.
- [~] Verificare mobile-friendly / responsive. **(2026-09-14)** testat live (Chrome, 500px
      lățime, sub breakpoint `small:`): homepage/store/PDP/cart — fără probleme vizuale
      găsite. Re-testare completă (toate paginile + telefon real) după ieșirea în producție.
- [x] Remove horizontal scroll (overflow pe mobil). **DONE (2026-09-14)** — testat live
      (Chrome) pe homepage/`/store`/PDP/`/cart` la 500px: zero overflow real (scanare JS
      pe toate elementele). `Thumbnail` are variante cu lățime fixă (180/290/440px) dar
      nefolosite nicăieri în cod — risc teoretic, nu cale de cod reală. Detalii:
      `rollback/34-llms-txt-seo-audit.md`. Notă: fereastra Chrome desktop nu a putut
      coborî sub ~500px prin tool-ul folosit — recomandat un test suplimentar pe telefon
      real/DevTools la 375px înainte de „GO", ca precauție (nu s-a găsit motiv de bug).
- [x] Add mobile menu (dacă lipsește / e incomplet). **(2026-09-10)** `mobile-menu/` nou —
      buton ☰ `small:hidden`, panou lateral cu Produse + categorii/subcategorii +
      linkuri legale + comutator limbă. (De verificat vizual pe telefon.)

### Curățenie UI
- [x] Remove placeholder text (Lorem/„TODO"/text demo Medusa starter). **(2026-09-10)**
      audit complet: zero Lorem / text demo. Reparat: 8 toast-uri de eroare pe coș
      scrise în engleză → traduse RO/EN; `aria-label` hardcodat → `STORE_NAME`;
      meta „Medusa Store" → RO.
- [~] Remove unused nav / linkuri către pagini inexistente. **(2026-09-10)** footer +
      nav verificate — toate link-urile rezolvă la rute reale. De re-verificat după
      ce se completează catalogul.
- [x] Success messages (unde trebuie) + error messages (unde trebuie) — toast consistent.
      **(2026-09-10)** coșul: erori traduse + toast de succes la eliminare produs /
      golire coș / aplicare-eliminare cod promoțional. (Fără toast la „adăugat în coș" —
      sertarul coșului se deschide oricum.)

## Task-uri desprinse
- `24-functii-cont-neimplementate.md` — butoanele „Schimbă parola" / „Invită angajat"
  care afișează doar toast „Neimplementat".

## Itemi suplimentari din `ramas.md` (sesiunea 2026-09-10, notați 2026-09-11)
Sub-puncte ale acestui task, neincluse încă în checklist-ul de mai sus:
- **General metadata** — `<title>` template, `description`, OG/Twitter, canonical, favicon
  set complet. Parțial deja acoperit mai sus (OG/Twitter cards de bază, canonical).
  **Audit făcut (2026-09-14):** `description` pe rutele publice dinamice — OK, nimic de
  completat. Favicon set (apple-touch-icon, PNG-uri, manifest) — **blocat**: nu există
  niciun asset de brand real în repo (`favicon.ico`/`logo.svg` sunt leftover-uri generice
  din starter-ul Medusa, nefolosite/nereprezentative); identitatea „Vitrina" e tipografică,
  fără logomark. Necesită un asset real din direcția vizuală (task 28) înainte de a genera
  favicon set — nu s-a inventat o siglă din nimic.
- **Link previews (`og:image`/`twitter:image` 1200×630)** — PDP are deja OG cu imaginea
  produsului (vezi rândul „Open Graph / Twitter cards"); de verificat homepage/categorie
  (imagine generică) și test real în WhatsApp/Facebook/Slack/iMessage.
- **Audit „cât de ușor ajunge clientul pe un produs"** — audit UX de navigare (pași de la
  homepage la PDP, descoperibilitate search/categorii/filtre/breadcrumb). Nu e checklist
  tehnic ca restul, ci livrabil de tip notă de audit + listă de îmbunătățiri (candidat
  pentru `/impeccable`); se leagă de task 28 (redesign profil) și memoria
  `critici_remediation` (P1: search, cart rail).

## Note
- „Broken links / page speed / mobile" se re-verifică serios abia pe domeniul de producție.
- Se corelează cu task 11 (footer links) și task 21 (SSR).

## Zone atinse
- `storefront/src/app/**` — `sitemap.ts`, `robots.ts`, `generateMetadata`, `layout.tsx`
- `storefront/src/lib/util/metadata.ts` (nou)
- `storefront/src/modules/layout/components/mobile-menu/**` (nou)
- `storefront/src/modules/layout/templates/nav/index.tsx`
- `storefront/src/modules/products/components/{thumbnail,image-gallery,product-preview,product-sticky-bar}/**`
- `storefront/src/lib/context/cart-context.tsx`
- `storefront/messages/{ro,en}/{common,cart-checkout}.json`
- `reload_sitemap.md` (rădăcină) — checklist pentru pagini noi de adăugat în sitemap

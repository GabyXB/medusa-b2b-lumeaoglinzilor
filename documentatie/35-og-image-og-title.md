# 35 — Link previews (OG/Twitter): imagine cu URL corect + titlu per pagină

## §59 Fix `og:image` = `http://localhost:8000/...` + `og:title` generic (task 22)

**Simptom (găsit la verificarea „link previews", task 22):** pe `www.lumeaoglinzilor.com`
(și local, pe `www.localhost`) tag-urile erau
`og:image = http://localhost:8000/opengraph-image.jpg?443c03a007878a5d` (idem
`twitter:image`) → WhatsApp/Facebook/Slack/iMessage nu puteau descărca imaginea, deci
preview fără poză. În plus `og:title` era „Lumea Oglinzilor" pe `/store`, categorii,
colecții (moștenit din layout).

**Cauză:** imaginile din convenția de fișiere `app/opengraph-image.jpg` /
`twitter-image.jpg` sunt rezolvate de Next cu fallback `http://localhost:PORT`, nu cu
`metadataBase` (care era corect: canonical-ul ieșea bine). Un `openGraph`/`twitter` la
nivel de pagină înlocuiește integral pe cel din layout (merge superficial), de aici și
titlul generic.

**Fix:** helper `pageSocial(title, description)` în `storefront/src/lib/util/metadata.ts`
— întoarce `openGraph` + `twitter` complete (type, siteName, locale, title, description)
cu `images` ca **cale relativă** (`/opengraph-image.jpg`, `/twitter-image.jpg`), care trece
prin `metadataBase`. Folosit în: homepage, `/store`, `categories/[...category]`,
`collections/[handle]`, `app/layout.tsx` (fallback; imaginile din fișier câștigă la nivel
de layout, deci rolul real îl au paginile). PDP avea deja OG propriu — neatins.

**Fișiere:** `lib/util/metadata.ts`, `app/layout.tsx`, `app/[countryCode]/(main)/{page.tsx, contact/page.tsx, privacy-policy/page.tsx, terms-of-sale/page.tsx, cookie-policy/page.tsx,
store/page.tsx, categories/[...category]/page.tsx, collections/[handle]/page.tsx}`.

**Verificare:** `tsc --noEmit` curat pe fișierele atinse; `curl` pe `www.localhost` →
`/ro`, `/ro/store`, `/ro/categories/oglinzi` au `og:image`/`twitter:image` pe
`https://www.lumeaoglinzilor.com/...` și `og:title` = „Magazin" / „Oglinzi" (homepage:
numele magazinului). **Rămâne:** pe producție se vede după rebuild/restart; test real în
WhatsApp/Facebook (cache-ul lor păstrează previews vechi — folosește „Sharing Debugger").
**Extindere (aceeași zi):** `pageSocial()` are `description` opțional; aplicat și pe `contact`, `privacy-policy`, `terms-of-sale`, `cookie-policy` (`og:title` = titlul paginii, imagine corectă, fără `og:description` propriu — pagina n-are descriere). `cookie-settings` rămâne neatinsă (`noindex`). Verificat cu `curl` + `tsc` curat.

## §60 Unealta „vezi pe peretele tău" — task 36, etapa A+B+C

**Ce era:** un slider de lățime perete + un dreptunghi pe fond închis; pe producție toate
cele 40 de produse aveau `width`/`height` = `null`, deci apărea „Dimensiuni la cerere".

**Ce s-a făcut (storefront):**
- **A — lățime ȘI înălțime perete** (slidere 100–500 și 220–320 cm). Scena e un SVG cu
  `viewBox = 0 0 lățime înălțime perete`, în cm, deci oglinda și mobilierul sunt la scară
  reală; SVG-ul încape peretele în cutie, ceea ce aplică automat constrângerea mai strictă
  (lățime vs înălțime). Dacă oglinda e mai mare decât peretele: mesaj `mirrorTooBig`.
- **B — mărimea urmărește varianta selectată:** `selected-variant/` (context client),
  `ProductActions` publică `selectedVariant.id` (`useEffect`), `ProductDimensions` ia
  `width/height/length` de pe variantă cu fallback pe produs, per axă. Multi-variantă fără
  selecție și fără dimensiuni pe produs → „Alege varianta produsului mai sus".
- **C — 4 camere** (baie / dormitor / dressing / living) în `room-scenes.tsx`, SVG brass/linie
  cu mobilier în cm reali (chiuvetă 90, pat 180, dulap 130×225, consolă+TV 110). Oglindă
  ≥140 cm = oglindă de picior (pe podea), altfel atârnată la înălțimea camerei; centrată în
  jurul obiectului mare (`cx` per cameră). Rotundă/ovală detectată din titlu (`/rotund|oval/`).
- `wall-fit.ts` (funcție pură) + `wall-fit.check.mjs` (`node wall-fit.check.mjs` → „wall-fit ok").
- i18n: 9 chei noi în `messages/{ro,en}/shop.json` (`wallWidthLabel`, `roomBath`, …).

**Date de test (backend, script rulat o dată, apoi mutat în rollback):** 6 produse setate în
mm — Luna 600×600, Elegance 500×700, Minimal 600×900, Nordic 700×1000, Vertical 400×1600,
Amplitude 500×1700. Înainte: toate `null`. **Sunt pe baza live** (același backend).

**Verificare:** `tsc --noEmit` curat; `wall-fit.check.mjs` trece; vizual în Brave pe
Elegance (baie + living) și Amplitude (dressing, oglindă de picior pe podea lângă dulap).
Dormitorul nu a putut fi capturat (timeout screenshot), dar randează prin același cod.
Nu s-a putut testa live schimbarea variantei (toate produsele au o singură variantă).
**Rămâne:** D (decupare fundal la upload) — amânat până există poze reale. Un avertisment
de hidratare pe `SearchBar` (layout) apare în consola dev; nu vine din aceste fișiere.

## §61 „Vezi pe peretele tău" v2 — layout, scală fixă, ilustrații, siluetă 170 cm (task 36)

**Feedback owner după §60:** (1) sliderul de înălțime „nu funcționează", (2) ilustrațiile nu erau
îndeajuns, (3) poziționarea dimensiunilor + „vezi pe peretele tău" oribilă. Făcut cu
`/impeccable layout`.

**Diagnostic:**
1. Slider-ul funcționa tehnic (stare + `viewBox` se schimbau), dar cadrul SVG avea înălțime
   fixă și orice slider făcea *zoom pe tot peretele*; înălțimea nu muta nimic altceva → părea inert.
2. Scenele erau plate (contur simplu, fără plintă/umbre/sticlă).
3. Tot blocul stătea în coloana de cumpărare, între titlu și preț → prețul și „Adaugă în coș"
   ajungeau sub pliu. Unealta e exploratorie/secundară, pusă înaintea deciziei principale.

**Ce s-a făcut:**
- **Layout:** coloana de cumpărare are doar o linie: `60 × 90 cm  · adâncime · Vezi pe peretele tău`
  (link-ancoră `#vezi-pe-perete`). Unealta e o secțiune lată sub panoul produsului
  (`wall-tool.tsx`): scena în stânga, controale în dreapta (camere 2×2, slidere L/Î, notă
  ocupare); pe telefon scena vine prima, controalele dedesubt. Titlul secțiunii e un `<h2>`
  fără eyebrow. `SelectedVariantProvider` acoperă acum panoul + secțiunea.
- **Scală fixă:** cadru SVG 620×396 unități-cm; pereții se desenează în el la px/cm constant.
  Slider-ul de înălțime mută tavanul (cornișă), cel de lățime mută pereții; mobila nu se mai
  micșorează. Cote (lățime jos, înălțime lateral) — ascunse pe telefon (text ilegibil la
  ~0,5 px/cm; valorile sunt în slidere).
- **Siluetă de om de 170 cm** lângă perete, ca reper de scară (gri cald pe fundalul închis).
- **Ilustrații** (`room-scenes.tsx`, redesenate): gradient de perete, cornișă, plintă, bandă
  de podea, umbre moi (`feDropShadow`), lumină caldă la lămpi, sticlă cu gradient + reflexe,
  detalii: faianță + prosop (baie), tapițerie capitonată + noptiere cu veioze (dormitor),
  dulap + puf + lampadar (dressing), consolă cu TV/plantă/cărți (living).
- `use-mirror-size.ts` (hook comun pentru linie și secțiune), `ProductDimensions` (index.tsx)
  redus la linia compactă. `wall-fit.ts` neschimbat.
- i18n: `wallToolTitle`, `scaleFigureNote` (ro/en).

**Verificare:** `tsc --noEmit` curat; detector impeccable `[]` (fără findings). Vizual în Brave
desktop: buy box (preț + „Adaugă în coș") vizibil fără scroll; cele 4 camere; sliderele
mută peretele (450×320 vs 300×250), silueta și mobila își păstrează mărimea.
**Neverificat:** mobilul real — `resize_window` nu a schimbat viewport-ul și iframe-ul e blocat de
`frame-ancestors 'none'`; comportamentul mobil e din analiza codului (grilă pe o coloană sub
`md`). De testat pe telefon. Nu s-a rulat `pnpm build` (dev server).

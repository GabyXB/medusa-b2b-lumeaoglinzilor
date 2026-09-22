## §43 — Stări aprobare/ofertă la checkout + ierarhia butoanelor din coș (2026-09-17)

Continuare a sesiunii §42 (checkout autofill + i18n): rezolvate 2 din itemele P1/P2 rămase
din `critici.md` (critica storefront din 2026-08-28), via skill-ul `/impeccable` (mod Operate,
lume vizuală „Vitrina" existentă, fără redesign — doar rafinare pe implementarea curentă).

**P1 — stări aprobare sub-comunicate la checkout.** Înainte: `approval-status-banner` era un
`<Container>` gol cu o iconiță 4px și o linie de text fără context; în `checkout-form/index.tsx`
secțiunea `<Payment>` dispărea complet (`null`) când comanda necesita aprobare, fără niciun
panou de înlocuire — angajatul ajungea la finalul checkout-ului și nu găsea nimic.
**Fix**:
- `approval-status-banner/index.tsx` rescris ca panou `.lamp-panel` cu iconiță + titlu
  (`plate-label`) + corp de text per stare (`pending`/`rejected`/`approved`); pentru starea
  „în așteptare" calculează dinamic *cine* aprobă din `cart.approvals` (tip `admin` vs
  `sales_manager` vs ambele) și afișează asta în text, plus nota „plata se face după aprobare".
- `checkout-form/index.tsx`: extras `approvalStatus`/`canPay` din condiția inline; când nu se
  poate plăti, afișează un panou diferit după caz — `REJECTED` nu duplică banner-ul de sus
  (`null`), `APPROVED` dar utilizator ne-admin arată „un administrator trebuie să finalizeze
  plata", altfel (nesolicitat încă / în așteptare) arată panoul „plata e blocată până la
  aprobare" cu nota că va fi notificat pe email.
- Chei noi i18n în `messages/{ro,en}/cart-checkout.json`: `CartApproval.{pendingTitle,
  pendingBody, pendingNote, awaitingAdmin, awaitingSalesManager, awaitingBoth, rejectedTitle,
  approvedTitle}` + `CheckoutForm.{awaitingApprovalTitle, awaitingApprovalBody,
  awaitingApprovalNote, awaitingAdminPayTitle, awaitingAdminPayBody}`. Cheia veche `locked` a
  fost înlocuită (nu mai era folosită după rescriere).

**P2 — ierarhia butoanelor din coș.** Înainte: 4 butoane egale ca greutate vizuală
(Finalizează / Solicită ofertă / Exportă .csv / Golește coșul) în `cart/templates/summary.tsx`,
fără confirmare la golirea coșului (un click gol coșul instant).
**Fix**:
- „Finalizează comanda" rămâne singurul buton primary (brass, plin).
- „Solicită ofertă" — micșorat vizual (`h-9`, fără umbră) rămânând `variant="secondary"`, nu
  mai are aceeași pondere ca CTA-ul principal.
- „Golește coșul" — nu mai e buton full-width; e link mic, roșu, subliniat, învelit în
  `PromptModal` (componentă deja existentă în cod, doar nefolosită aici) — cere confirmare
  explicită („Golești coșul? / Toate produsele vor fi eliminate. Această acțiune nu poate fi
  anulată.") înainte de a apela `handleEmptyCart`.
- **Export CSV eliminat complet** (decizie proprietar, nu doar re-stilizat/ascuns pentru
  guest cum sugera critica) — șters `cart/components/cart-to-csv-button/` întreg +
  `lib/util/convert-cart-to-csv.ts` (fără alți consumatori), scoasă cheia `exportCsv` din
  `CartSummary` în ambele locale, adăugate în schimb `emptyCartConfirmTitle` +
  `emptyCartConfirmDescription`.

**Verificat**: `npx tsc --noEmit` curat; detectorul mecanic `impeccable detect.mjs` pe cele 3
fișiere de cod — 0 findings; JSON-urile de locale validate cu `JSON.parse`; verificat live în
Chrome (coș cu produs adăugat, ierarhie butoane vizibilă, dialogul de confirmare la golire
funcțional, anulat fără a goli coșul de test). Panoul de aprobare de la checkout **nu a fost
verificat live** (necesită cont de firmă cu `approval_settings` activ + o comandă care declanșează
aprobarea — setup separat, nu a fost făcut în această sesiune); verificat doar static
(tipuri + logică citită manual).

Mobil nav + search (celălalt item P1 din critică) erau deja complet implementate din task 25
(MeiliSearch, `documentatie/18-cautare-produse-meilisearch.md`) — nimic de făcut acolo.

**Fișiere modificate**: `storefront/src/modules/cart/components/approval-status-banner/index.tsx`,
`storefront/src/modules/checkout/templates/checkout-form/index.tsx`,
`storefront/src/modules/cart/templates/summary.tsx`,
`storefront/messages/{ro,en}/cart-checkout.json`.
**Fișiere șterse**: `storefront/src/modules/cart/components/cart-to-csv-button/index.tsx`,
`storefront/src/lib/util/convert-cart-to-csv.ts`.

Rollback: `rollback/41-checkout-approval-cart-rail.md`.

## §44 Eliminare completă poartă PIN pre-lansare

Cerere directă a proprietarului: poarta de acces cu PIN (`SITE_ACCESS_ENABLED`/`SITE_ACCESS_PIN`,
task 31, `documentatie/18-...md` §30) se comporta greșit când era dezactivată din `.env.local`.
În loc să depanez cazul specific, la cererea proprietarului am eliminat complet feature-ul din
cod (nu doar dezactivat din env) — confirmat explicit cu el că site-ul rămâne complet public
după eliminare, fără niciun filtru înainte de conținut.

Șters: `storefront/src/app/site-access/`, `storefront/src/modules/common/components/site-access-form/`,
`storefront/src/app/api/site-access/`, `storefront/src/lib/util/site-access.ts`. Scos din
`storefront/src/middleware.ts` blocul de verificare + import-ul aferent. Scoase variabilele
`SITE_ACCESS_ENABLED`/`SITE_ACCESS_PIN` din `.env.local` și `.env.template`.

**Verificat**: `npx tsc --noEmit` curat. Necesită restart storefront (middleware + env, nu
hot-reload).

Rollback: `rollback/42-remove-pin-gate.md` (backup complet al celor 4 fișiere șterse +
diff-ul textual din `middleware.ts`).

## §45 Redesign cont client — etapa 1: navigare laterală + antet de identitate

Via `/impeccable:impeccable`: 4 variante de structură pentru contul de client (Prezentare
generală + Profil) construite ca pagină de previzualizare la `/ro/design-preview/account`
(nelinkuită din navigare, date fictive), fiecare pornind de la un tipar cunoscut de dashboard
B2B (sidebar tip Stripe/Linear, listă densă tip extras bancar, grilă de carduri tip Shopify,
antet de identitate + taburi), recolorate cu tokenii „Vitrina". Proprietarul a ales: structura
Variantei 1 (panou lateral) + antetul de identitate din Varianta 4 ("profilul pornește de la
om, nu de la formular"), integrate.

**Implementat (etapa 1, doar structura comună):**
- `account-nav/index.tsx` (partea de desktop) — din listă simplă de linkuri text, într-un rând
  lateral cu iconițe + etichete, itemul activ cu fundal brass discret. Mobilul rămâne neschimbat.
- Componentă nouă `identity-header/index.tsx` — cerc brass cu inițiale, nume, email, „Membru
  din {lună an}" — afișată deasupra grilei sidebar+conținut în `account-layout.tsx`, deci pe
  orice pagină din cont.
- Eliminat bannerul placeholder Medusa (`/account-block.jpg`) din `@dashboard/layout.tsx`,
  nelegat de design-ul site-ului, nemaifolosit acum nicăieri în cod.
- Cheie nouă i18n `Account.memberSince`.

**Rămâne de făcut, pe rând** (sesiuni următoare): conținutul fiecărei pagini din cont
(Comenzi, Oferte, Aprobări, Adrese, Companie) ajustat vizual să se potrivească cu noul cadru;
conținutul Prezentare generală + Profil rescrise conform variantelor alese (deocamdată doar
containerul comun s-a schimbat, paginile individuale renderează încă vechiul conținut).

**Verificat**: `npx tsc --noEmit` curat, detectorul mecanic impeccable — 0 findings.

Rollback: `rollback/43-account-sidebar-identity-header.md`.

## §46 /store — vitrine tematice deasupra + fațete recolorate brass

Via `/impeccable:impeccable`: 4 variante pentru `/store` generate ca previzualizare
(`/design-preview/store`, ștearsă după alegere), fiecare pornind de la un tipar real de PLP
(vitrine editoriale, fațete bogate, benzi tip revistă, bară de control fără sidebar). Alegerea
proprietarului: Varianta 2 (fațete bogate) ca bază, cu vitrinele tematice din Varianta 1
deasupra — cu cerința explicită de a **refolosi** `CategoryVitrine` (componenta reală de pe
homepage), nu o reconstrui, și de a păstra animațiile existente ale cardurilor de produs.

Implementat: `CategoryVitrine` inserată în `app/.../store/page.tsx` între header și
sidebar+grilă; cele 4 fișiere din `store/components/refinement-list/` recolorate de la
`neutral-900`/`neutral-200` (rest de starter, nerecolorat până acum) la `brass`/`lamp-line`.
Sliderul de preț + chip-urile de filtre active din mock-ul Variantei 2 **nu au fost
implementate real** — pagina de bază `/store` nu are date de facetare pe preț/opțiuni (doar
paginile de categorie au); construirea unor filtre decorative fără funcție ar fi fost UI
mincinos, semnalat proprietarului ca limitare cunoscută.

**Verificat**: `npx tsc --noEmit` curat, detectorul mecanic — 0 findings, verificat live.

Rollback: `rollback/44-store-vitrine-facets-brass.md`.

## §47 Cont client — fix contrast sidebar + Deconectare roșu + 3 traduceri

Feedback direct al proprietarului pe etapa 1 a redesign-ului de cont (§45): caseta laterală nu
avea bordură vizibilă (`--lamp-raised` și `--lamp-bg` sunt aproape identice ca nuanță), butonul
„Deconectare" trebuia să fie roșu, și au fost găsite 3 texte hardcodate în engleză (`Details`/
`Security` pe pagina de profil, „Shipping Addresses" + descrierea pe pagina de adrese).

Reparat: bordură `border-lamp-line` adăugată pe rândul lateral; logout recolorat roșu; cele 3
texte mutate în `messages/{ro,en}/account.json` (chei noi `Profile.detailsTitle/securityTitle`,
`AddressForm.pageTitle/pageDescription`).

**Verificat**: `npx tsc --noEmit` curat, detectorul mecanic — 0 findings, verificat live cu cont
de test nou (șters după verificare).

Rollback: `rollback/45-cont-fix-contrast-traduceri.md`.

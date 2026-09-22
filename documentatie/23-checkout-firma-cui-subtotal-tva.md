> Parte din documentația proiectului. Index complet: `documentatie/README.md`.

## 32. Fix subtotal coș (TVA) + toggle Persoană fizică/Firmă la checkout + CUI/Reg. Com. + widget admin (2026-09-14)

Trei probleme raportate de user în aceeași rundă. Revert în
`rollback/35-checkout-firma-cui-subtotal-tva.md` + backup în
`rollback/35-checkout-firma-cui-subtotal-tva/`.

### 32.1 „Subtotal" din coș nu bătea cu prețul produselor

**Simptom:** 2 produse totalizând 38 lei (preț afișat, cu TVA) apăreau cu „Subtotal"
31.93 lei — diferența exactă e cota de TVA (19%): `31.93 × 1.19 ≈ 38`.

**Cauză:** confirmat din sursa Medusa (`@medusajs/utils/dist/totals/cart/index.js`,
`decorateCartTotals`) — `cart.item_subtotal` e suma liniilor **fără TVA**, iar
`cart.item_total` e suma **cu TVA** (aceeași bază ca prețul per-produs afișat, care
folosește `item.total`). Cele trei componente de total (`cart-totals`, `cart-drawer`,
`checkout-totals`) citeau `item_subtotal` pentru rândul „Subtotal" — inconsecvent cu
prețurile afișate deasupra. Explică și un simptom mai vechi: fix-ul de flicker de la
adăugare în coș (`cart-context.tsx`) seta deliberat `item_subtotal` optimist la valoarea
**cu TVA** ca să nu clipească — apoi răspunsul real al serverului îl suprascria cu
valoarea fără TVA, motiv pentru care numărul „sare" vizibil.

**Fix (doar storefront, display, fără atingere backend/date):** cele trei componente
citesc acum `item_total` în loc de `item_subtotal` pentru rândul „Subtotal".
`storefront/src/modules/common/components/cart-totals/index.tsx` (dead code confirmat
în §21/rollback anterior) NU a fost atins.

### 32.2 Checkout fără cont — CUI/Reg. Com. la firmă + layout dezordonat

**Cerință:** la comanda fără cont (guest), dacă persoana bifează „Firmă" ar trebui să
poată completa și CUI + Nr. Reg. Com., nu doar numele companiei; plus, input-urile nu
erau aliniate corect nici la persoană fizică, nici la firmă.

**Context (dintr-o cerere anterioară, aceeași zi):** câmpul „Nume companie" la checkout
era arătat necondiționat tuturor cumpărătorilor (inclusiv persoană fizică), ceea ce
confuza. Fusese deja adăugată logica: vizibil doar dacă utilizatorul e angajat logat al
unei firme B2B (`customer?.employee`) SAU, la guest checkout, dacă alege „Firmă" dintr-un
toggle nou (`RadioGroup`, vizibil doar când `!customer`).

**Cauza layout-ului dezordonat:** grid-ul de 2 coloane din formularul de adresă avea
`Phone` pe o singură coloană, urmat de toggle-ul „Persoană fizică/Firmă" cu
`col-span-2`. CSS grid auto-placement nu poate încăpea un element de 2 coloane lângă
`Phone` (rămâne un singur slot liber) → sare pe rândul următor, lăsând un gol vizibil
lângă `Phone`. Se întâmpla la **ambele** variante (persoană fizică și firmă), pentru că
toggle-ul apare mereu la guest, indiferent de alegere.

**Fix:**
- `Phone` primește `colSpan={2}` (rând întreg) în `shipping-address-form/index.tsx` +
  `billing-address-form/index.tsx` → elimină golul din grid.
- Două input-uri noi, grupate lângă „Nume companie", vizibile doar când e arătat și
  câmpul de companie: **CUI** (`AddressForm.companyCui`) și **Nr. Reg. Com.**
  (`AddressForm.companyRegCom`). Nume câmp formular: `*.company_cui` / `*.company_reg_com`.
- **Stocare:** adresa Medusa (`BaseAddress`) are nativ `metadata: Record<string, unknown>`
  — nu a fost nevoie de migrație. `lib/data/cart.ts` (`setShippingAddress`,
  `setBillingAddress`) scrie acum `metadata: { cui, reg_com }` pe adresa de livrare/
  facturare, citite din `FormData`.
- `billing-address-form` nu primea deloc prop-ul `customer` înainte (doar `cart`) —
  adăugat, propagat din `billing-address/index.tsx` ← `checkout-form/index.tsx`
  (care avea deja `customer` în scope).
- Chei noi i18n (`messages/{ro,en}/cart-checkout.json`, namespace `AddressForm`):
  `entityIndividual`, `entityCompany`, `companyCui`, `companyRegCom`.

**Important — nu se confundă cu §21.4 / §14:** CUI/Reg. Com. de aici sunt pe **adresa
comenzii** (per-comandă, guest checkout), diferite de câmpurile `vat_number` /
`registration_number` de pe entitatea `Company` (cont B2B, folosite la register firmă —
vezi `documentatie/09-bugfixes-2026-09-07.md` §21.4). Un client B2B logat cu cont de
firmă nu completează din nou CUI la checkout (câmpul „Nume companie" i se pre-completează
din `cart.company.name`, dar formularul de adresă nu are acces direct la
`vat_number`/`registration_number` de pe `Company` — dacă se dorește afișarea automată și
acolo, e un TODO separat).

### 32.3 CUI/Reg. Com. de checkout invizibile în Admin

**Simptom (anticipat, verificat înainte să apară în producție):** Medusa Admin nu arată
metadata custom de pe adresă implicit — CUI/Reg. Com. introduse la guest checkout
(§32.2) n-ar fi fost vizibile nicăieri în Admin, deși erau salvate corect în DB.

**Fix (doar backend, widget nou):**
`backend/src/admin/widgets/order-company-details-widget.tsx` — card „Date firmă" injectat
în zona `order.details.side.after` (lângă cardurile de adresă din pagina comenzii,
pattern identic cu `order-courier-widget.tsx`). Citește
`billing_address.metadata`/`.company` (fallback pe `shipping_address` dacă billing
lipsește) via `sdk.admin.order.retrieve` cu `fields` explicit (metadata nu e inclusă în
props default ale widget-ului). Nu se afișează deloc dacă nu există niciun CUI/Reg. Com.
(nu ocupă loc degeaba pentru comenzile persoană fizică).

### 32.4 Addendum — reordonare rânduri total + etichetă „Subtotal" (aceeași zi)

După testare live de user, ajustare de afișare (fără cod nou de calcul, doar UI):
- „Subtotal" nu mai zice „(fără livrare și taxe)" — devine **„Subtotal (fără livrare)"**,
  corect acum că include TVA (`item_total`).
- Rând nou „**Preț fără TVA**" (`Totals.priceExVat`) = `item_subtotal` (net), afișat
  imediat sub Subtotal.
- Ordine finală în `cart-totals` și `checkout-totals`: Subtotal → Preț fără TVA → TVA →
  Reducere (dacă există) → Livrare → Card cadou (dacă există) → Total.

### Verificat (32.1–32.4)
- `cd storefront && npx tsc --noEmit` — curat.
- `cd backend && npx tsc --noEmit` — nicio eroare nouă (o eroare preexistentă neafectată
  în `src/scripts/set-stock-acasa-la-abel.ts`).
- **De verificat live de user:** coș cu 2+ produse → Subtotal = suma prețurilor afișate;
  checkout guest, ambele variante (persoană fizică/firmă) → fără gol în grid; CUI/Reg.
  Com. completate la guest → apar pe comandă în Admin, card „Date firmă".

## 33. Email transacțional: relay Brevo + redesign brand + AWB cu factură (2026-09-15)

Continuă task 23 (`tasks/23-subdomenii-email-crm.md` Partea 2, decizie finală
2026-09-14 — relay extern Brevo, fără server de mail propriu). Revert în
`rollback/29-email-brevo-design.md` + backup în `rollback/29-email-brevo-design/`.

**33.1 Credențiale Brevo + bug link `localhost`.** `backend/.env`:
`SMTP_HOST/PORT/SECURE/USER/PASS/FROM` → relay Brevo (`smtp-relay.brevo.com:587`,
`SMTP_SECURE=false` — portul 587 e STARTTLS, nu TLS implicit ca 465, altfel handshake-ul
eșuează). Testul live inițial (owner) a scos la iveală un bug preexistent: emailul de
resetare parolă folosea `STOREFRONT_URL` din `.env`, rămas pe placeholder-ul de dev
`http://localhost:8000` — linkul nu funcționa decât pe mașina de dezvoltare. Owner a
corectat valoarea pe `https://www.lumeaoglinzilor.com`; codul (`subscribers/
auth-password-reset.ts`) era deja corect, doar citea env-ul.

**33.2 Deliverabilitate (primul test a intrat la spam pe Outlook).** Cauza principală e
reputație zero de domeniu nou (normal la primele emailuri de pe un domeniu/IP nou), dar
au fost reparate și lipsuri reale din cod: `smtp-notifications/service.ts` trimite acum
și `text` (plain-text, generat automat din `html`) alături de `html`, iar `from` capătă
nume afișat (`SMTP_FROM_NAME` → `"Lumea Oglinzilor" <no-reply@...>`, opțiune nouă
`fromName` în `medusa-config.ts`).

**33.3 Redesign vizual** (cerere owner: culorile site-ului, design minim) —
`smtp-notifications/templates.ts`: `wrapper()` rescris cu paleta „Vitrina" din
`storefront/tailwind.config.js` (antet `street-900`/`street-ink`, card
`lamp-bg`/`lamp-surface`/`lamp-ink`, buton `brass`), font Georgia/serif (fallback — mail
clienții nu încarcă fonturi custom fiabil). Aplicat la toate cele 6 șabloane.

**33.4 Footer cu date de contact, din aceeași sursă ca site-ul.**
`backend/src/lib/email-contact-info.ts` (nou): `getEmailContactInfo(container)` citește
`contact_details` (modulul `contact-info`, editabil din Admin, aceeași sursă ca footer-ul
storefront-ului) direct via `query.graph`; fail-open (null la eroare — emailul pleacă
oricum, doar fără blocul de contact). Injectat în `data.contact_info` la toate cele 6
puncte de trimitere (5 subscribers + `send-account-deleted-email.ts`).

**33.5 Email AWB extins** (cerere owner) —
`backend/src/subscribers/order-fulfillment-created.ts`: titlu devine **„Comanda dvs. este
pe drum!"**; include acum tabelul de produse + totaluri (ca la confirmare) și **factura
PDF atașată**, prin re-apelarea `generateInvoiceWorkflow` (idempotentă — factura există
deja din `order.placed`, doar re-preia PDF-ul din storage). Non-blocant: dacă
re-preluarea eșuează, emailul AWB pleacă oricum, fără produse/atașament.

**Verificat:** `cd backend && npx tsc --noEmit` — curat pe fișierele atinse (singura
eroare, în `scripts/set-stock-acasa-la-abel.ts`, e preexistentă). **De verificat live de
user:** restart backend + test reset parolă și o comandă completă (confirmare → AWB), ca
să se confirme atât design-ul cât și deliverabilitatea cu noile credențiale.

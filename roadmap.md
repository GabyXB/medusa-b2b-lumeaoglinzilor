# Roadmap — Platformă E-Commerce (Medusa B2B, self-hosted)

> Acest fișier înlocuiește versiunea anterioară (livrare Colete Online + guest checkout) — conținutul lor e păstrat și integrat mai jos, nu pierdut.
>
> **Diferență importantă față de un roadmap generic de Medusa:** acest proiect NU pornește de la zero. E deja un backend Medusa 2.17.2 B2B (companii, angajați, limite de cheltuieli, aprobări, oferte/quotes) + storefront Next.js 15, ambele funcționale local, cu Redis și storage local deja configurate (vezi `documentatie.md`). Secțiunile de mai jos elimină orice task care ar re-face ceva deja existent — le marchez explicit ca „deja făcut" în loc să le repet ca task-uri.

---

## 0. Ce e deja făcut vs. ce lipsește real (verificat în cod, nu presupus)

| Zonă | Stare reală |
|---|---|
| Backend Medusa (server, admin, DB, migrații) | ✅ Instalat și rulează local |
| Redis (event bus, cache, workflow engine) | ✅ Configurat (container Docker `medusa-redis`) |
| Storage fișiere (local vs. S3) | ✅ Switch implementat (`STORAGE_DRIVER`) |
| Module B2B (companii, angajați, aprobări, oferte) | ✅ Există deja, nu în doc-ul generic Medusa |
| Storefront Next.js (homepage, PLP, PDP, coș, cont, checkout multi-step) | ✅ Există deja, din starter-ul B2B |
| Regiune cu monedă **RON** | ❌ Nu există — seed-ul din `initial-data-seed.ts` creează regiuni în `eur`/`usd`, nu `ron`. **Task real.** |
| Provider de plată configurat (Netopia/EuPlătesc/orice) | ❌ Niciun payment provider e configurat în `medusa-config.ts`. Storefront-ul are UI Stripe/PayPal precablat din starter (`@stripe/react-stripe-js`, `@paypal/paypal-js` în `package.json`, componenta `Payment` din checkout construită în jurul Stripe Elements), dar **fără cheie/provider real, nu funcționează**. **Task real.** |
| Livrare cu județ/oraș + AWB automat | ❌ Nu există — vezi Faza „Livrare prin Colete Online" mai jos (plan deja făcut într-o iterație anterioară). |
| Cumpărare fără cont (guest checkout) | 🟡 Pare deja permis la nivel de rutare (`checkout/page.tsx` nu blochează `customer === null`) — de **confirmat** end-to-end, nu de construit de la zero. |
| Facturare + RO e-Factura (ANAF) | ❌ Nu există deloc. **Task real, cea mai mare bucată de lucru nouă.** |
| Hosting (backend + storefront) | Planul original (Railway/Render + Vercel) **nu se mai aplică** — proiectul s-a mutat pe self-hosting (vezi `documentatie.md`, secțiunea storage). Orice task de deploy de mai jos e adaptat la self-hosted, nu la Railway/Vercel. |

**Ignorat intenționat față de doc-ul primit** (ar însemna muncă redundantă sau refacerea a ceva deja funcțional):
- `npx create-medusa-app` / `npx create-next-app` — proiectul există deja.
- Homepage, PLP, PDP, coș, cont client, checkout multi-step de la zero — există deja în storefront.
- Căutare MeiliSearch/Algolia — marcat opțional în doc-ul original, filtrarea nativă Medusa e suficientă acum.
- Integrare directă, separată, cu Fan Courier / Cargus / Sameday — **redundant** cu planul de Colete Online de mai jos, care e un agregator peste exact acești curieri, cu o singură integrare în loc de trei. Nu se fac ambele.
- Hosting pe Railway/Render/Vercel — proiectul e self-hosted acum, nu pe cloud gestionat.

---

## 1. Variabile de mediu noi (peste ce există deja în `backend/.env`)

```env
# Regiune RO (task Faza 1)
# — nu e variabilă de mediu, e seed de date, vezi Faza 1

# Netopia
NETOPIA_API_KEY=
NETOPIA_POS_SIGNATURE=
NETOPIA_SANDBOX=true

# EuPlătesc
EUPLATESC_MERCHANT_ID=
EUPLATESC_SECRET_KEY=

# Colete Online (livrare)
COLETE_ONLINE_CLIENT_ID=
COLETE_ONLINE_CLIENT_SECRET=
COLETE_ONLINE_ENV=staging   # staging | production

# Facturare / RO e-Factura (ANAF)
INVOICE_SERIES=FACT
INVOICE_COMPANY_NAME=
INVOICE_COMPANY_CUI=
INVOICE_COMPANY_REG_COM=
INVOICE_COMPANY_ADDRESS=
INVOICE_COMPANY_IBAN=
ANAF_SPV_CLIENT_ID=
ANAF_SPV_CLIENT_SECRET=
ANAF_SPV_REDIRECT_URI=
ANAF_SPV_ACCESS_TOKEN=
ANAF_SPV_REFRESH_TOKEN=
ANAF_ENVIRONMENT=test   # test | production
# Certificatul digital calificat (eIDAS) pentru semnare XML NU e o variabilă de mediu
# în text — e un fișier/token gestionat separat, cu grijă (vezi Faza 4, securitate).
```

---

## 2. Faza 1 — Regiune RON + curățenie de bază

Cea mai mică bucată de lucru, dar blocantă pentru tot restul (prețuri, plăți, facturi — toate depind de regiune/monedă corectă).

- [ ] Creare regiune `România` cu `currency_code: "ron"`, țara RO, cotă TVA 19%.
- [ ] Decizie: regiunile `eur`/`usd` existente rămân (pentru extindere internațională ulterioară) sau se elimină — de discutat, nu de decis unilateral în cod.
- [ ] Verificare că storefront-ul (`NEXT_PUBLIC_DEFAULT_REGION`) și middleware-ul de rutare pe `countryCode` recunosc noua regiune corect.

**DoD:** un produs afișează preț în RON pentru un vizitator din România, fără să atingă regiunile EUR/USD existente.

---

## 3. Faza 2 — Livrare prin Colete Online (județ/oraș + AWB automat)

*(plan detaliat, păstrat din iterația anterioară a acestui roadmap)*

Colete Online (`colete-online.ro`) e un agregator de curierat RO — o singură integrare, acoperă Fan Courier, Cargus, DPD, Sameday etc. Autentificare `clientId`+`clientSecret` (client credentials, token ~2h, mediu staging separat de producție — confirmat dintr-o bibliotecă terță de referință, [ag84ark/colete-online-ro-php](https://github.com/ag84ark/colete-online-ro-php), documentația oficială de la `docs.api.colete-online.ro` fiind randată în JS și inaccesibilă la research).

- [ ] **Cont Colete Online** + generare `clientId`/`clientSecret` din secțiunea de integrare a contului — **primul pas obligatoriu, de la tine, nu din cod.** Acolo devine vizibilă și documentația API completă (endpoint-uri exacte).
- [x] Client HTTP minimal pentru API-ul Colete Online, izolat (`src/modules/colete-online`) — auth + cache token. **Scris, netestat live** (fără credențiale de staging încă) — vezi `documentatie.md` secțiunea 8.
- [x] Rută backend proxy pentru căutare județ/oraș/localitate (nu expunem `clientSecret` către storefront). **Scris, netestat live.** Adaptat: județe = listă statică locală (API-ul nu are endpoint de listare), oraș = căutare cu `needle` obligatoriu (typeahead, nu dropdown pre-populat) — vezi `documentatie.md` secțiunea 8.
- [x] Cache Redis pentru liste de județe (se schimbă rar). Județele nu au nevoie de cache (date statice, fără apel extern); orașele **sunt** cache-uite (24h) prin modulul de Cache al Medusa.
- [x] Fulfillment Provider Medusa custom: `calculatePrice` (ofertă preț de la Colete Online pe baza adresei+greutate), `createFulfillment` (creează AWB la finalizarea comenzii, salvează numărul AWB pe comandă). **Testat live pe staging — vezi `documentatie.md` §8b + §15.**
- [x] Subscriber pe `order.placed` (`src/subscribers/order-placed.ts` → `autoCreateAwb`) — creează automat fulfillment-ul Colete Online (→ AWB) dacă nu există deja. `try/catch`, nu blochează comanda. **Implementat, de testat live cu comandă nouă.** *Rămâne:* job de retry dacă Colete Online e down.
- [x] Email #2 către client cu AWB + tracking pe `order.fulfillment_created` (`src/subscribers/order-fulfillment-created.ts`, template `awb-created`). Factură + AWB vizibile și în storefront (task 09 — vezi `documentatie.md` §19).
- [x] Storefront: componenta de adresă din checkout (`shipping-address`) — județ dropdown + oraș dropdown din listă statică RO. Plus câmp separat „Număr" (§15). Typeahead live din API rămâne opțional.
- [x] Recalcul preț livrare live la schimbarea adresei (`fulfillment.ts` → `/calculate` per opțiune).
- [x] Gestionare eroare la calcul preț: curier fără preț pentru adresă → opțiune dezactivată + mesaj clar, nu 500 opac (§15). *Rămâne:* retry AWB la `createFulfillment` eșuat (partea de after-order).

**DoD:** comandă reală, cu județ/oraș selectate din listă (nu text liber), AWB generat automat și vizibil în contul Colete Online, preț de livrare corect facturat.

---

## 4. Faza 3 — Cumpărare fără cont (audit, nu construcție de la zero)

*(păstrat din iterația anterioară)*

Verificat: `checkout/page.tsx` nu blochează `customer === null` — apare doar un banner `SignInPrompt`, fără redirect. **Blocajul real nu era acolo** — era în butonul „Checkout" din coș (`cart/templates/summary.tsx`, `cart/components/cart-drawer/index.tsx`), care trimitea la `/account` în loc de `/checkout` pentru vizitatori nelogați. Găsit prin raportare directă de utilizator + verificare live, nu doar din citirea codului static (auditul inițial de cod ratase exact acest punct). Fix aplicat, vezi `documentatie.md` secțiunea 9.

- [x] Confirmare end-to-end manuală: adaugă în coș → click „Checkout" → ajunge pe formularul de shipping address, fără cont. **Verificat live până la pasul de plată** (plata în sine nu se poate testa — niciun payment provider configurat, e Faza 4).
- [x] Verificare că logica B2B (limite de cheltuieli, aprobări, `src/links/company-carts.ts`) nu crapă când NU există `company`/`customer` pe coș — confirmat din cod (`cart-created.ts`, `validate-cart-completion.ts`, `order-created.ts` au guard explicit pe `company_id`/`customer_id`).
- [ ] UX: dacă `SignInPrompt` dă impresia că login-ul e obligatoriu, adăugat un CTA clar „continuă fără cont". Rămas neschimbat — banner-ul „Log in for faster checkout" nu blochează, dar tot nu are un CTA explicit de „continuă fără cont".

**DoD:** comandă completă, fără cont — **blocată doar de Faza 4** (niciun payment provider configurat încă, deci plata nu poate fi finalizată live pentru nimeni, cont sau nu).

---

## 5. Faza 4 — Plăți live (România)

| Provider | Stare integrare Medusa | Notă |
|---|---|---|
| **Netopia (mobilPay)** | Fără plugin oficial pentru v2 — necesită `AbstractPaymentProvider` custom | Cel mai folosit procesator RO |
| **EuPlătesc** | Fără plugin oficial — custom | Comisioane competitive |
| **PayU România** | Plugin comunitar existent, de verificat compatibilitate cu Medusa v2 înainte de a-l adopta ca bază | Nu presupus funcțional fără test |
| **Stripe** | Plugin oficial Medusa, **UI deja precablat în storefront** (dar fără provider configurat în backend) | Util doar pentru vânzări internaționale, payout RON limitat |
| **Ramburs (COD)** | Provider `manual` nativ Medusa — zero integrare | Recomandat ca prim provider live, activare directă din config |

**Notă tehnică importantă, nemenționată în doc-ul original:** componenta `Payment` din storefront (`storefront/src/modules/checkout/components/payment/index.tsx`) e construită în jurul unui flux de tip Stripe Elements (card embedat direct în pagină, prin `CardElement`). Netopia și EuPlătesc funcționează de obicei prin **redirect** către o pagină externă de plată, nu printr-un card embedat — deci integrarea lor nu e doar „adaugă un provider în backend", ci și **un flux UI diferit în storefront** (redirect + revenire pe pagina de confirmare), nu o simplă extindere a componentei Stripe existente.

- [ ] Alegere provider principal (recomandare: COD întâi — zero risc, zero integrare — apoi Netopia sau EuPlătesc).
- [ ] Implementare `AbstractPaymentProvider` custom pentru providerul ales.
- [ ] Storefront: flux de redirect pentru providerii non-Stripe (separat de componenta Stripe existentă, nu integrat forțat în ea).
- [ ] Webhook confirmare plată → actualizare status comandă.
- [ ] Testare: plată reușită, eșuată, rambursare parțială/totală.

**DoD:** o comandă poate fi plătită live (card real sau ramburs), cu statusul reflectat corect în Admin.

---

## 6. Faza 5 — Facturare automată + RO e-Factura (ANAF)

> **Stare 2026-08-27:** Faza 1 (fluxul tehnic local) e implementată — vezi
> `tasks/08-generare-factura-comanda.md` și `ROLLBACK.md`. Rămân Faza 2 (export SAGA)
> și Faza 3 (XML UBL + trimitere ANAF), ambele blocate pe input de la contabil.

> Context legal, așa cum a fost furnizat: e-Factura e obligatorie și pentru vânzări către persoane fizice (B2C) din 1 ianuarie 2025, nu doar B2B/B2G. Termenul de transmitere e de maximum 5 zile lucrătoare de la emitere. Formatul cerut e XML (UBL), transmis prin platforma SPV (ANAF), cu autentificare/semnare prin certificat digital calificat (eIDAS). **De reconfirmat cu un contabil/consultant fiscal înainte de go-live** — legislația se schimbă frecvent și acest roadmap nu înlocuiește o verificare de conformitate reală.

- [x] Modul custom `src/modules/invoice` (`Invoice` + `InvoiceCounter`, service, migrație), înregistrat în `medusa-config.ts`.
- [x] Subscriber pe `order.placed` → generare automată factură cu numerotare secvențială pe serie (incrementare atomică în DB), idempotent pe `order_id` unic.
- [x] Generare PDF factură (date firmă din `INVOICE_ISSUER_*`, date client, produse, TVA din `INVOICE_VAT_RATE`, total) — **atașat la emailul de confirmare comandă** (`order-confirmation` template + SMTP provider extins pt. attachments).
- [x] PDF păstrat în storage (file module) + widget în Admin pe pagina comenzii + rută `GET/POST /admin/orders/:id/invoice`.
- [ ] Generare XML în format UBL 2.1. *(Faza 3)*
- [ ] **Decizie de arhitectură, de luat înainte de a scrie cod:** integrare directă cu API-ul SPV ANAF (control total, efort mare — OAuth2, semnare XML, gestionare erori ANAF) **vs.** un provider/SDK românesc de facturare electronică existent pe piață (integrare mai rapidă, cost de abonament, risc de non-conformitate mai mic). Pentru un termen scurt, a doua variantă e mai realistă — dar modulul trebuie scris cu o interfață proprie în jurul apelurilor externe, ca providerul să poată fi înlocuit fără a atinge restul codului.
- [ ] Transmiterea către ANAF **nu blochează finalizarea comenzii** — factura se generează sincron, transmiterea e asincronă (queue + retry, Redis deja disponibil pentru asta).
- [ ] Gestionare CNP client la checkout: dacă nu e colectat, se folosește codul generic `0000000000000`, fără a bloca comanda.
- [ ] Endpoint admin pentru verificare status transmitere ANAF. *(Faza 3)*
- [ ] Export contabil SAGA (format de import de confirmat cu contabilul). *(Faza 2)*
- [ ] Gestionare storno/factură de corecție (retururi, anulări comandă). *(Faza 3)*

**DoD:** comandă plasată → factură generată automat (PDF + XML UBL) → transmisă către ANAF în termenul legal → status vizibil în Admin; downtime SPV nu blochează vânzarea.

---

## 7. Riscuri tehnice

- Lipsa unor plugin-uri oficiale Medusa v2 pentru providerii de plată RO → integrare custom, nu doar configurare.
- Plugin-uri comunitare (ex. PayU) scrise posibil pentru Medusa v1 → verificare/adaptare obligatorie înainte de a le adopta ca bază.
- Webhook-uri de plată necesită un endpoint public accesibil (nu `localhost`) — relevant pentru un proiect self-hosted: tunelare (ngrok) în dezvoltare, sau expunere reală a portului la testare.
- Generare AWB / factură duplicată la retry — ambele fluxuri (Colete Online și facturare) trebuie idempotente.
- Downtime Colete Online sau SPV ANAF — niciunul nu trebuie să blocheze finalizarea comenzii; ambele au nevoie de coadă+retry, nu de apel sincron obligatoriu.
- Nu există acces la documentația API completă Colete Online la momentul scrierii acestui roadmap — path-urile exacte de endpoint se confirmă abia după crearea contului (Faza 2).

---

## 8. Checklist final de predare

- [ ] Toate fluxurile end-to-end trec: browsing → coș → checkout (cu/fără cont) → plată live → AWB Colete Online → factură generată și transmisă → email confirmare.
- [ ] Regiune RON funcțională, fără să strice regiunile EUR/USD existente.
- [ ] Variabile de mediu noi documentate și predate securizat (nu în repo) — inclusiv datele de facturare ale firmei și accesul SPV.
- [ ] Monitorizare/logging minim: erori plată, erori AWB, erori transmitere e-Factura.
- [ ] Confirmare cu un contabil/consultant fiscal că fluxul de facturare respectă cerințele curente RO e-Factura.
- [ ] `documentatie.md` și `ROLLBACK.md` actualizate cu fiecare fază implementată, conform convenției deja stabilite în acest proiect.

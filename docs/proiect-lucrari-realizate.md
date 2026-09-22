# Lucrări realizate — Medusa B2B for Railway (Lumea Oglinzilor)

> Document de sinteză tehnică, scris pe baza codului sursă, a `documentatie/` (39 fișiere,
> §1–§66, cronologic), a `tasks/` (36 task-uri + `task_2026-09-09/`), a `securitate/` (14
> fișiere) și a fișierelor de configurare/infrastructură de la rădăcina proiectului
> (`docker-compose.yml`, `infra/`, `TRANSFER.md`, `.env.template`).
>
> **Notă metodologică importantă:** proiectul **nu este sub control de versiune git**
> (verificat: nu există `.git` la rădăcină, în `backend/`, nici în `storefront/`). Nu există
> deci istoric de commit-uri, autori, date de commit sau diff-uri de citit — sursa de adevăr
> pentru „ce s-a făcut și când" este exclusiv `documentatie/` (jurnal scris manual, în
> ordine cronologică, cu date explicite) și starea curentă a codului. Orice cifră din acest
> document (număr de module, fișiere, task-uri) e numărată direct din structura curentă a
> proiectului, nu dintr-un istoric de commit-uri — pentru că unul nu există.

---

## 1. Context și scop general al proiectului

Proiectul pornește de la **Medusa B2B Starter** (varianta oficială Railway a Medusa 2.x, un
starter open-source pentru comerț B2B) și îl transformă într-un magazin online real, de
producție, pentru **Lumea Oglinzilor** — un comerciant român care vinde oglinzi și articole
conexe, atât către consumatori individuali cât și către firme (B2B, cu limite de cheltuială,
angajați, fluxuri de aprobare a comenzilor și oferte comerciale).

Punctul de plecare, un starter open-source generic, avea o arhitectură B2B solidă (module de
`company`/`quote`/`approval`, deja prezente în upstream), dar era gândit pentru:
- deploy pe Railway (storage S3 obligatoriu, fără opțiune de disc local);
- piața globală, fără nicio noțiune de TVA românesc, CUI, facturare legală RO, curierat local
  sau limbă română;
- lipsă completă de integrări de plată, curierat, email tranzacțional sau căutare — starter-ul
  livrează aceste zone explicit dezactivate/stub (input de căutare `disabled`, niciun payment
  provider configurat, notificări doar în consolă).

Munca documentată aici acoperă practic **tot ce desparte acel starter generic de un magazin
funcțional, legal și securizat pentru piața românească**: self-hosting pe infrastructură
proprie (Windows, Docker, Postgres/Redis locale, nginx + Cloudflare Tunnel), localizare
completă (RO/EN, validare CUI/telefon/cod poștal), curierat real (Colete Online — agregator
care oferă acces la Poșta Română, FanCourier, Cargus, DPD, GLS, TNT, SameDay etc.), facturare
fiscală (PDF cu numerotare legală + export către softul de contabilitate SAGA), căutare
full-text (MeiliSearch), autentificare Google, un proces amplu de securizare (IDOR, secrete,
headere, rate limiting, GDPR) și, temporar, o integrare de plată cu cardul (PayU) care a fost
implementată integral, testată live și apoi eliminată complet la cererea proprietarului.

Perioada acoperită de `documentatie/` este **2026-08-2x → 2026-09-22** (ultima intrare, §66,
e chiar ștergerea definitivă a folderului de backup-uri, cu o zi înainte de data curentă a
acestui document). Proiectul e, la data acestui document, **în curs de predare** către un nou
proprietar (vezi §65–§66 din `documentatie/` și `TRANSFER.md`), ceea ce explică și de ce
câteva funcționalități implementate integral (PayU, exportul SAGA din interiorul modulului
invoice, Analytics Umami) au fost ulterior **eliminate complet din cod**, la cerere explicită —
nu pentru că nu ar fi funcționat.

---

## 2. Arhitectură implementată

### 2.1 Structura generală a repo-ului

Repo-ul conține **două servicii Node independente**, fiecare cu propriul `package.json`,
lockfile și proces:

- `backend/` — server Medusa 2.17.2 (API + Admin dashboard), pe portul 9000.
- `storefront/` — aplicație Next.js 15.5 (App Router), pe portul 8000.

Nu există `package.json` la rădăcină pentru cod aplicativ — rădăcina are doar un
`package.json` cu scripturi de orchestrare pentru dezvoltare locală (`soft-restart`,
`hard-restart`, `analytics:*` — eliminat ulterior) și fișierele de infrastructură
(`docker-compose.yml`, `infra/`).

### 2.2 Backend — module custom și cablarea lor

Pe lângă modulele native Medusa (product, cart, order, customer, promotion, fulfillment,
payment etc.), proiectul are **11 module custom** în `backend/src/modules/`, fiecare urmând
tiparul standard Medusa (`service.ts` + `index.ts` + `models/` unde e cazul):

| Modul | Rol |
|---|---|
| `company` | firme B2B, angajați, limite de cheltuială — parte din starter-ul original, extins cu CUI/Nr. Reg. Com. |
| `quote` | oferte comerciale / order editing — din starter |
| `approval` | fluxuri de aprobare (nivel firmă + admin) — din starter |
| `colete-online` | client HTTP + `AbstractFulfillmentProviderService` pentru agregatorul de curierat Colete Online |
| `invoice` | facturare PDF cu numerotare legală atomică |
| `fx-rate` | conversie valutară pe curs BNR, pentru completare automată de prețuri multi-valută |
| `search` | wrapper peste MeiliSearch, cu fallback Postgres `ILIKE` |
| `legal-page` | pagini legale (Termeni, GDPR, Cookies) editabile din Admin, bilingv |
| `contact-info` | date de contact (footer + pagina `/contact`), editabile din Admin |
| `email-code-verification` | provider `AuthVerificationProvider` custom — cod numeric de 6 cifre, nu token lung |
| `smtp-notifications` | provider `NOTIFICATION` custom peste Nodemailer, cu șabloane HTML proprii |

Un al 12-lea modul, `payu` (payment provider PayU CEE/Europe), a fost implementat integral —
inclusiv teste unitare, verificare live pe sandbox și 3 bug-uri reale găsite și corectate — și
apoi **șters complet** la cererea proprietarului (§62); e documentat separat în §3.10 mai jos,
ca lucrare reală depusă, chiar dacă azi nu mai există în cod.

Aceste module custom sunt **izolate de modulele Medusa core** — relațiile lor cu entități native
(produs, coș, comandă, client) se exprimă exclusiv prin **module links**, în
`backend/src/links/*.ts` (`company-carts.ts`, `cart-approvals.ts`, `employee-customer.ts`,
`order-company.ts`, `quote-links.ts` etc.), nu prin foreign key-uri directe — pattern-ul standard
Medusa v2 pentru compunerea modulelor fără cuplare strânsă.

Logica de business care traversează mai multe module (validare limită de cheltuială la
completarea coșului, creare automată de factură/AWB la plasarea comenzii etc.) e organizată în
`backend/src/workflows/{company,employee,order,quote,approval,invoice,legal-page}/`, fiecare cu
`steps/` + `workflows/`. Punctele de intervenție în ciclul de viață al coșului/comenzii sunt
`backend/src/workflows/hooks/` (`cart-created.ts`, `order-created.ts`,
`validate-add-to-cart.ts`, `validate-cart-completion.ts`, `validate-update-cart.ts`).

Rutele API urmează aceeași separare pe domenii, sub `backend/src/api/{admin,store}/`, cu
middleware de autorizare dedicat (`ensure-role.ts` — vezi §5) și cu widget-uri/pagini custom
în Admin (`backend/src/admin/routes`, `backend/src/admin/widgets`) pentru zonele fără
echivalent nativ (Companii, Oferte, Aprobări, Pagini legale, Analytics — eliminat, Export SAGA
— eliminat, „Preț automat", „Date firmă").

### 2.3 Storefront — arhitectură de date și randare

`storefront/src/middleware.ts` rulează pe Edge runtime: rezolvă prefixul de țară din URL
(`/[countryCode]/...`), interoghează backend-ul pentru harta regiunilor (cache 1h), și
redirecționează orice cerere fără prefix valid de țară. Rulează pe Edge, deci folosește `fetch`
brut, nu SDK-ul Medusa JS.

Fetch-ul server-side către backend e centralizat pe domenii în `storefront/src/lib/data/*.ts`
(`cart.ts`, `companies.ts`, `quotes.ts`, `approvals.ts`, `orders.ts`, `search.ts`,
`legal.ts`, `contact.ts` etc.) — SDK-ul propriu-zis e configurat o singură dată în
`src/lib/config.ts`. UI-ul e organizat pe domenii sub `src/modules/{cart,checkout,account,
quotes,products,store,layout,...}`, fiecare cu `components/` și `templates/`.

Un fapt arhitectural verificat explicit (§29, task 21 Partea 2): pentru că
`src/app/[countryCode]/(main)/layout.tsx` citește `cookies()` pe fiecare request (pentru
client logat + coș), **toate paginile de magazin sunt randate dinamic pe server**
(`ƒ Dynamic`), nu statice — corect și intenționat pentru un magazin B2B unde prețul depinde de
firma clientului. Datele 100% publice (regiuni, colecții, categorii, campanii) rămân totuși
cache-uite partajat între vizitatori; restul e cache-uit per-vizitator via
`_medusa_cache_id`.

### 2.4 Infrastructură de execuție (self-hosted)

Spre deosebire de premisa inițială Railway-only a starter-ului, proiectul rulează azi **complet
self-hosted, pe un PC Windows**, cu:

- **Postgres** și **Redis** în containere Docker locale (Redis configurat cu
  `maxmemory`/`allkeys-lru`; Postgres cu timeouts de sesiune — §31.10).
- **nginx** ca reverse proxy local (`infra/nginx/`), legat doar pe `127.0.0.1:80`.
- **Cloudflare Tunnel** (`cloudflared`, `infra/cloudflared/config.yml`) — expune
  `www.`/`api.`/`panel.lumeaoglinzilor.com` public **fără niciun port deschis** pe
  router/firewall, TLS terminat la Cloudflare.
- **MeiliSearch** într-un container Docker separat, pentru căutarea de produse.
- Storage de fișiere **local pe disc** (`backend/static/`), nu S3 — un switch explicit
  (`STORAGE_DRIVER=local|s3`) a fost adăugat față de starter-ul original, care presupunea
  S3 obligatoriu.

Această mutare de la „presupune Railway" la „self-hosted pe Windows" a fost, ea singură, sursa
unei părți semnificative din munca de infrastructură documentată (vezi §4 și §5).

---

## 3. Funcționalități implementate

Secțiunile de mai jos sunt organizate cronologic-tematic, urmând `documentatie/`. Fiecare
include: ce face concret, de ce a fost nevoie, cum a fost implementată tehnic, și dificultățile
reale întâlnite.

### 3.1 Setup local, storage și limbă Admin (§1–§7)

**Storage local vs. S3.** Starter-ul original presupunea storage S3 (Railway Buckets)
necondiționat. A fost extras într-un modul dedicat, `backend/src/lib/storage-config.ts`
(`getFileStorageProviders()`), cu un switch `STORAGE_DRIVER=local|s3` — pe `local`, fișierele
sunt scrise pe disc și servite din `/static`.

*Dificultate reală, nu evidentă:* watcher-ul de dev al Medusa (`medusa develop`) repornește
întregul server la orice modificare de fișier din proiect, **cu excepția** unei liste fixe de
foldere (`node_modules`, `dist`, `static`, `private`, `src/admin`, `.medusa`) — fără opțiune de
configurare. Un folder nou de upload (`backend/uploads`) declanșa un restart de server la
fiecare imagine încărcată, întrerupând request-ul curent. Soluția a fost să se țintească
`backend/static` (deja în lista de excepții), nu un folder nou.

**Redis.** Activat explicit (container `medusa-redis`, `redis:7-alpine`) pentru cache/event
bus/workflow engine — module care, fără `REDIS_URL`, cad automat pe implementări in-memory,
suficiente pentru dev single-instance dar incorecte pentru producție. S-a adăugat un
`console.warn` la boot dacă rulează în producție fără Redis configurat.

**Limba interfeței Admin.** Interfața nativă Medusa are deja traducere română oficială
(~80% acoperire); secțiunile custom B2B (Companies/Quotes/Approvals) au fost traduse manual,
hardcodat, cu un glosar consistent (Company→Companie etc.) — mecanismul „corect" (i18next
integrat cu switch-ul din Settings) a fost identificat dar rămâne parțial neterminat (comutarea
pe EN nu funcționează încă în secțiunile custom).

**Optimizare imagini storefront.** `next.config.js` avea `images.unoptimized: true` — dezactiva
complet optimizarea Next.js, deși componentele de produs erau deja scrise s-o folosească.
Corectat + adăugat `sharp` (necesar pentru optimizare self-hosted, nu doar pe Vercel) — reducere
verificată de ~83% la o imagine test (66KB → 11KB).

### 3.2 Curierat: integrarea Colete Online (§8, §8b, §15, §23.4, §32)

**Ce face.** Colete Online e un **agregator** de curierat românesc — o singură integrare dă
acces la mai mulți curieri reali (Poșta Română, FanCourier, Cargus, DPD, GLS, TNT, SameDay,
DragonStar, FedEx). Integrarea implementează: căutare județ/oraș, calcul de preț per curier la
checkout, creare automată de AWB la plasarea comenzii, și — parțial — sincronizare de status.

**De ce.** Curierat funcțional e o cerință hard pentru orice magazin fizic de produse (oglinzi,
articole de dimensiuni/greutăți variabile); alegerea unui agregator (nu un singur curier)
lasă clientul să aleagă opțiunea cea mai ieftină/rapidă pe fiecare comandă.

**Cum a fost implementată.**
- `backend/src/modules/colete-online/client.ts` — client HTTP cu autentificare OAuth2
  `client_credentials`, cache de token (Redis via `ICacheService` pentru rutele store, cache
  în memoria instanței pentru fulfillment provider — care nu primește `cache` din containerul
  Medusa).
- `backend/src/modules/colete-online/fulfillment-service.ts` — `ColeteOnlineFulfillmentService
  extends AbstractFulfillmentProviderService`, cu `getFulfillmentOptions`, `calculatePrice`,
  `validateFulfillmentData`, `createFulfillment` (AWB real), `cancelFulfillment` (no-op — API-ul
  Colete Online **nu are endpoint de anulare**, confirmat din documentația oficială).
- Rute publice `GET /store/colete-online/{counties,cities}` — județ = listă statică (41 +
  București, date administrative fixe), oraș = typeahead prin API (API-ul Colete Online nu
  oferă „toate orașele dintr-un județ", doar căutare cu text).

**Dificultăți reale rezolvate, documentate explicit:**
1. **Documentație oficială inaccesibilă inițial** — SPA randat JS, needescărcabil prin fetch
   simplu, nici prin Chrome real. Prima implementare a fost dedusă dintr-o librărie PHP terță
   de referință; când s-a obținut ulterior documentația OAS3 oficială, s-au găsit și corectat
   două diferențe reale: formatul header-ului de autentificare (`Basic base64(...)` + JSON body,
   nu `x-www-form-urlencoded`) și forma răspunsului `searchCity` (`{data, pagination}`, nu
   array direct).
2. **Maparea Bucureștiului** — Colete Online modelează fiecare sector ca **județ** propriu
   (`countyName = "Sectorul N"`), în timp ce storefront-ul trimitea invers (județ=„București",
   oraș=„Sectorul N") → erori 400 opace. Depanat prin apeluri directe la API-ul de staging,
   nu doar prin citirea codului.
3. **Erori mascate ca „500 opac"** de Medusa (`new Error` generic în loc de `MedusaError`) —
   corectat cu mesaje user-facing reale + `try/catch` explicit + logging cu payload-ul trimis.
4. **Curier greșit livrat, mereu „Poșta Română" indiferent de alegerea clientului** (bug real
   de business logic, §21.2/task 15) — `validateFulfillmentData` arunca id-ul de serviciu ales
   de client (`colete_online_service_id`) în drum spre `createFulfillment`, care apoi trimitea
   `selectionType: "bestPrice"` către Colete Online (care alege singur, de regulă cel mai
   ieftin). AWB-ul real se genera pe alt curier decât cel ales și plătit de client — nu doar
   o problemă de afișare.
5. **Validare strictă de adrese** (cod poștal cu spații respins, câmpuri netrimise) —
   normalizate cu `trim()` sistematic.
6. **Bloc/Scară/Etaj/Apartament** — Colete Online are câmpuri dedicate în schema sa de adresă,
   dar Medusa nu are câmpuri echivalente pe entitatea nativă; adresate prin patru input-uri
   noi în UI, combinate într-un `address_2` cu format fix (`Bl. X, Sc. Y, Et. Z, Ap. W`) și
   parsat simetric pe backend, cu păstrarea textului liber ca `leftover` pentru adrese vechi.
7. **Parity cont ↔ checkout** (§54) — formularul de adrese din cont a fost aliniat la
   despărțirea stradă/număr folosită la checkout, ca să nu genereze AWB-uri cu adresă
   neparsabilă la o comandă viitoare plasată cu o adresă salvată.

### 3.3 Autentificare, verificare email, resetare parolă, Google OAuth (§9–§12, §20, §31, §53)

**Guest checkout** — fix de bug real (nu funcționalitate nouă): butonul „Checkout" din coș avea
un gate explicit pe `customer`, redirecționând la login — contrar cerinței de checkout fără
cont, deliberat lăsat de starter-ul B2B (presupune cumpărători = angajați logați).

**Cod de verificare email + resetare parolă.** Fundație SMTP nouă (`smtp-notifications`,
provider Nodemailer custom, canal `email` în `Modules.NOTIFICATION`), plus un provider de
verificare custom (`email-code-verification`) care generează cod numeric de 6 cifre în locul
token-ului lung standard Medusa, peste sistemul nativ `AuthVerification`. **Grandfathering**
explicit: conturile create înainte de acest feature sunt tratate automat ca „verificate", nu
blocate retroactiv — o primă încercare (folosind `authVerificationsPerActor` nativ) bloca *orice*
cont fără cerere de verificare înregistrată, inclusiv clienți vechi, și a fost eliminată.

**Fix subtil de ordonare workflow vs. subscriber** (§12): ștergerea unui client din Admin
dădea „Auth identity not found" după adăugarea codului de verificare. Cauza: un hook de
workflow (sincron, rulează *în mijlocul* fluxului `removeCustomerAccountWorkflow`) ștergea
`auth_identity` **înainte** ca pasul nativ de curățare a legăturii să apuce să-l găsească —
o cursă mereu câștigată de hook. Fix: hook-ul a fost înlocuit cu un **subscriber** pe
`customer.deleted`, care rulează abia după ce workflow-ul de nivel superior s-a terminat cu
succes — diferența dintre „hook sincron în mijlocul fluxului" și „subscriber după finalizare"
e exact ce a rezolvat cursa.

**Login cu Google** (task 10, §20) — `@medusajs/medusa/auth-google` (deja împachetat, fără
dependență nouă), provider separat de `emailpass`, cu **linking automat pe email** dacă
Google raportează `email_verified: true` și există deja un cont cu acel email — deci login cu
Google și login cu parolă ajung în același cont. Fix conex important:
`ensureEmailpassIdentity` — un client creat prin Google n-avea nicio identitate `emailpass`,
deci Admin-ul nu avea pe ce acționa pentru „setează parolă"/„resetează parolă"; s-a creat
automat o identitate `emailpass` fără parolă atașată aceluiași `auth_identity`.

**Bug de securitate real prins și fixat** (task 16): `medusa-config.ts` nu avea
`authMethodsPerActor` — fără el, în Medusa v2, **orice provider e disponibil pentru orice
actor**, deci `GET /auth/user/google` era activ și afișa buton Google pe login-ul de Admin. Un
cont Google cu email identic cu un admin ar fi dat **sesiune de admin fără parolă**. Fixat cu
`authMethodsPerActor: { user: ["emailpass"], customer: ["emailpass","google"] }`.

**Politică de parolă unificată** (§53, ultima rundă majoră, 2026-09-21): o singură regulă (min
8 caractere + o cifră), un singur mesaj RO, aplicată real pe server (nu doar UI). Decizie
tehnică notabilă: **nu** s-a scris un auth provider custom care suprascrie `emailpass` — verificat
explicit că e fragil (issue oficial Medusa `medusajs/medusa#8542`, provider-ul `emailpass` e
mereu primul injectat, indiferent de ordine). S-a folosit în schimb pattern-ul documentat oficial:
middleware de proiect atașat direct pe rutele core (`register`, `update`). Eliminat complet, în
aceeași rundă, un client hand-rolled Have I Been Pwned (`hibp.ts`) care cauza bug-ul „parola
apare într-o breșă" — nu era o dependență, era cod scris în proiect, șters integral.

### 3.4 Validare de formulare și internaționalizare RO/EN (§13, §14, §23)

Validare centralizată (`storefront/src/lib/util/validation.ts`), pe `zod` + `libphonenumber-js`:
telefon internațional (implicit RO, acceptă atât `+40...` cât și `07...`), cod poștal per țară,
CUI (`^(RO)?\d{2,10}$`), și Nr. Reg. Com. — cu suport pentru **ambele formate ONRC**, vechi
(`J40/1234/2020`) și noul format compact fără separatori (`J2020001212330`), acesta din urmă
descoperit ca fiind respins prin bug real raportat de un utilizator (§21.3) și reparat.

Internaționalizare storefront via `next-intl` (RO/EN), mesaje pe namespace-uri JSON separate,
deep-merge la nivel de namespace din mai multe fișiere.

Autocomplete de adresă (§23, task 19): dataset static de 41 județe + ~13.000 localități,
combobox generic insensibil la diacritice (normalizare doar pentru matching, nu pentru
afișare) peste `@headlessui/react`, plus un **dataset separat de coduri poștale** (derivat
dintr-un fișier sursă de 55.123 rânduri, redus la o mapare județ+localitate→cod poștal
principal, cu tratament special pentru București — sectoare fără rânduri directe în sursă,
agregate manual). Autocompletarea suprascrie codul poștal la alegerea localității, dar câmpul
rămâne editabil (multe localități au de fapt mai multe coduri valide).

### 3.5 Pagini legale, contact și footer editabile din Admin (§16, §25)

Două module backend noi, cu **exact același tipar arhitectural** (model + service + workflow
de upsert cu compensare + rute admin/store + pagină Admin de editare):
- `legal-page` — Termeni, GDPR, Cookies, bilingve, Markdown, cu toggle „Publicată".
- `contact-info` — o singură înregistrare (Facebook/Instagram/adresă+Maps/telefon/email/
  program), citită atât de footer cât și de pagina `/contact` — decizie deliberată de a nu
  duplica aceleași date în două locuri editabile separat.

*Bug de framework, nu de business logic, găsit și documentat pentru reutilizare viitoare*
(§25.6): `MedusaService` generează numele metodelor CRUD prin pluralizare automată, dar
**tipurile TypeScript și runtime-ul folosesc algoritmi de pluralizare diferiți** pentru
cuvinte terminate în „o" (`Info` → `Infoes` la tipuri, `Infos` la runtime) — codul care
trece `tsc` pică la runtime și invers. Fix: redenumirea modelului la un cuvânt care
pluralizează identic în ambele sisteme (`ContactDetails`), documentat explicit ca regulă
pentru orice model viitor.

### 3.6 Facturare fiscală: modulul `invoice` (§18, §19, §33.5, §57, §58 — apoi §63 eliminare parțială)

**Ce face.** La plasarea unei comenzi (`order.placed`), se generează automat o factură PDF cu
numerotare legală secvențială, se salvează în storage, se atașează la emailul de confirmare, și
rămâne accesibilă din Admin și din contul clientului.

**De ce.** Cerință legală de bază pentru orice comerț online din România — fiecare comandă
finalizată trebuie să aibă o factură cu numerotare corectă, cotă de TVA, date emitent/client.

**Cum a fost implementată.**
- Model `Invoice` (o factură per comandă, `order_id` unic) + `InvoiceCounter` (secvență per
  `series+year`).
- **Numerotare atomică**, esențială pentru corectitudine legală sub concurență:
  `INSERT ... ON CONFLICT (series, year) DO UPDATE SET last_seq = last_seq + 1 RETURNING
  last_seq` — o singură interogare SQL, fără citire-apoi-scriere, elimină posibilitatea a
  două comenzi concurente să primească același număr de factură. Testat explicit secvențial
  și concurent.
- PDF randat cu `pdfkit`; fontul **DejaVu Sans** inclus gzip+base64 în cod (fonturile standard
  PDF nu au `ș`/`ț`, iar `medusa build` nu copiază binare arbitrare) — soluție pentru diacritice
  corecte fără dependință de sistem.
- Linii de factură: preț net, valoare netă, cotă TVA, valoare TVA, preț brut per linie
  (transportul apare ca linie separată). Sursa datelor a necesitat o corecție reală: `query.graph`
  întorcea totalurile pe linie ca `0` (facturi cu „0,00" peste tot) — fixat prin
  `orderModuleService.retrieveOrder` cu `select` explicit de totaluri.
- Workflow idempotent: reutilizează factura existentă dacă comanda deja are una; totul
  „best-effort", non-blocant — o eroare de generare PDF/email **nu blochează plasarea
  comenzii** (`try/catch` la nivel de subscriber).

**Extindere: AWB automat + al doilea email** (§19, task 09): la `order.placed`, în plus față
de factură, se creează automat un fulfillment Colete Online (AWB real), și se trimite un al
doilea email când AWB-ul e generat, cu tracking. Ambele sunt vizibile în storefront (pagina de
confirmare + detaliul comenzii din cont), printr-o rută dedicată
`GET /store/orders/:id/shipping-info`, scopată strict pe `order.customer_id === auth.customer_id`.

**e-Factura ANAF — decizie tehnică explicită de a NU construi integrare proprie.** Faza 3
inițial planificată (XML UBL 2.1 + trimitere SPV, provider extern Oblio/SmartBill) a fost
**anulată explicit de proprietar** (2026-09-21, `tasks/08-generare-factura-comanda.md`):
contabilul gestionează e-Factura direct din SAGA C (funcție nativă — generează XML UBL și
trimite la SPV ANAF, cu certificat digital înregistrat o singură dată), pentru orice factură
importată corect în Ieșiri. Responsabilitatea proiectului rămâne doar exportul corect al
facturii către SAGA — decizie de scop, nu limitare tehnică nereușită. Generatorul de facturi
a fost scris **deliberat modular** de la început (izolarea pasului „randează + numerotează +
salvează" într-un singur fișier), tocmai pentru ca o eventuală înlocuire cu un provider extern
să nu atingă subscriber/email/admin — decizie arhitecturală anticipativă care s-a dovedit utilă
chiar dacă provider-ul extern nu a mai fost nevoie.

**Export SAGA (task 08 Faza 2 + Faza 4) — implementat, verificat prin import real, apoi
eliminat.** Pe baza schemei confirmate de proprietar prin teste reale de import în SAGA C, s-a
scris: export XML per factură (`saga-export.ts`, schema `Facturi/Factura/Antet/Detalii/
Continut/Linie`, encoding Windows-1252, coduri de județ mnemonice) și export CSV de catalog de
produse (`saga-articole-csv.ts`, cale confirmată prin import real — calea XML alternativă a
rămas „rezervă neverificată", 0 articole importate la test). Testarea reală prin import în
SAGA a scos la iveală **corecturi pe care doar testul, nu documentația, le-ar fi arătat**:
`CodArticolFurnizor` → `CodArticolClient` (documentația generică induce în eroare — facturi de
intrare vs. ieșire folosesc câmpuri diferite), ordinea corectă a câmpurilor din antet,
separator CSV corect (`,` nu `;`, contrazicând presupunerea inițială), și o problemă reală de
escapare a ghilimelelor RFC 4180 pe care SAGA nu le recunoaște ca atare. **Acest export a fost
ulterior eliminat complet din cod** (§63, lotul 2/3 al curățării payment/accounting/analytics
cerute de proprietar) — factura PDF (Faza 1) a rămas neatinsă, doar partea de export SAGA a
fost scoasă.

### 3.7 Preț automat multi-valută pe curs BNR (§27, §28, task 12)

**Ce face.** Un buton „⇄ Preț automat", injectat direct în grila nativă de prețuri per
variantă din Admin (creare produs + editare prețuri), care completează automat celelalte
monede (RON/EUR/USD) pornind de la prețul deja introdus într-una din ele, folosind cursul BNR.

**Cum.** Modul `fx-rate` fără persistență: `bnr-client.ts` (fetch + parse XML de la
`curs.bnr.ro/nbrfxrates.xml` — nu varianta `www.bnr.ro`, care redirecționează spre HTML),
`rounding.ts` (`roundMerchantFavoring` — rotunjire în sus la pasul 0.25, în favoarea
comerciantului), `service.ts` (cache in-memory 24h, pivotare prin RON, markup +2%).

**Dificultate tehnică notabilă, nu de business logic ci de integrare DOM:** UI-ul final (§28)
nu e o pagină/widget separat, ci un buton **injectat direct în componenta nativă „DataGrid" a
Admin-ului** (`@medusajs/dashboard`), prin `MutationObserver` + manipulare directă de DOM +
simulare de eveniment `input`/`blur` pentru a scrie valori în inputurile controlate de
react-hook-form (soluție necesară pentru că framework-ul nu expune un hook oficial pentru asta).
Documentat explicit ca fragil la upgrade Medusa, cu un checklist de verificare + un „Plan B"
(widget-card standard, mai robust dar mai limitat funcțional) pregătit dinainte, pentru
reimplementare rapidă dacă selectoarele DOM se schimbă la un upgrade viitor.

**Iterație de produs reală, nu doar tehnică:** prima variantă (widget-card separat, cu
POST dedicat + workflow) a fost ștearsă integral și înlocuită cu varianta inline, la cererea
explicită a proprietarului, care o voia direct în fluxul de lucru existent, nu pe o pagină
separată — un exemplu de refacere completă a unei implementări funcționale pentru UX, nu pentru
corectitudine.

### 3.8 Căutare full-text: MeiliSearch (§30, task 25)

**Ce face.** Căutare de produse insensibilă la diacritice („oglinda" găsește „Oglindă"), cu
autocomplete live în bara de navigare, pagină dedicată de rezultate, și fallback automat pe
Postgres dacă MeiliSearch nu e disponibil.

**Cum.** Modul `search` (tipar identic cu `fx-rate` — fără model de date, index-ul trăiește în
MeiliSearch self-hosted, container Docker dedicat). Sincronizare prin subscriber pe evenimentele
`product.{created,updated,deleted}`, plus job nightly de reindexare completă (`0 3 * * *`).
Rută publică `GET /store/search` — cheia API de MeiliSearch rămâne server-side, storefront-ul
primește doar hit-uri „ușoare"; **cade grațios pe `ILIKE` Postgres** (fără diacritics-insensitivity)
dacă modulul nu e activ sau MeiliSearch pică.

Pagina de rezultate face **două cereri** (căutare Meili pentru id-uri în ordinea relevanței, apoi
`listProducts` pentru hidratarea cu preț/stoc pe regiunea curentă) — decizie explicită: indexul
Meili nu poate ține prețuri, care variază pe regiune/grup de clienți.

Autocomplete-ul (Faza C) reutilizează server action-ul existent, fără endpoint nou, cu debounce
250ms + un guard anti-race explicit (răspunsurile „stale" dintr-o cerere anterioară, mai lentă,
sunt ignorate dacă un query mai nou a fost deja emis) și navigare completă din tastatură (ARIA
`combobox`).

*Bug real cauzat de lipsa unui pas manual, nu de cod*: după o corecție de date direct în bază
(§48, vezi mai jos), indexul MeiliSearch a rămas cu adrese vechi timp de ~24h — job-ul nightly
l-ar fi corectat oricum, dar reindexarea manuală (`pnpm medusa exec ./src/scripts/reindex-search.ts`)
a devenit recomandarea standard pentru orice corecție de date viitoare, ca să nu se aștepte
job-ul de noapte.

### 3.9 Promoții/campanii/vouchere — audit + banner (§24, §26)

**Descoperire de audit importantă:** coduri voucher, reduceri automate pe prag și reducere per
produs (Price List) **erau deja funcționale** în starter-ul B2B, fără nicio linie de cod nouă —
munca aici a fost în principal de verificare + un singur element lipsă: un banner de campanie
activă pe homepage (rută nouă `GET /store/campaigns/active`, componentă server-side care nu
randează nimic dacă nu există campanie activă).

**Bug real fixat** (§26.1): `deletePromotionsWorkflow` din Medusa face soft-delete pe promoție
dar **nu curăță link-ul de modul** `cart_promotion` — coșuri rămân cu referințe `null` către
promoții șterse, care crăpau orice `.map` care accesa direct câmpuri. Fixat pe trei straturi:
null-guards în storefront, un subscriber nou pe `promotion.deleted` care curăță link-urile
orfane pentru viitor, și un script one-off pentru datele deja corupte existente.

**Documentare de comportament existent, nu cod nou:** ghid pas-cu-pas pentru administrator
despre cum se creează corect o reducere cu preț tăiat vizibil (Price List de tip „Sale", nu
„Override" — diferența determină dacă apare sau nu strikethrough-ul).

### 3.10 Payment provider PayU CEE/Europe — implementat, testat, apoi eliminat (task 34, §37, §39, §62)

**Notă esențială pentru cititor:** această integrare **nu mai există în cod azi** — a fost
ștearsă complet la cererea proprietarului (§62, 2026-09-17→ eliminare ulterioară), care a
renunțat la ideea inițială de a extrage plăți+contabilitate într-un serviciu separat. E
documentată aici pe larg pentru că a reprezentat un volum de muncă tehnică real și pentru că
a scos la iveală mai multe bug-uri reale, cu impact și dincolo de PayU.

**Ce a fost construit (Faza 1, doar RON, integrare redirect/hosted):** modul
`backend/src/modules/payu/` complet — `signature.ts` (verificare `OpenPayu-Signature`, suport
4 algoritmi md5/sha256/sha384/sha512, comparație cu `crypto.timingSafeEqual` pentru evitarea
timing attacks), `amount.ts` (conversie în unități minore, cu excepție pentru HUF ×100),
`client.ts` (OAuth cu cache + retry doar pe coduri idempotente `[408,425,429,500,502,503,504]`),
`idempotency.ts` + `session-lookup.ts` (pe tabel Postgres dedicat, nu `Modules.CACHE`), `service.ts`
(`PayuProviderService extends AbstractPaymentProvider`), plus rate limiting pe 2 straturi
(nginx + middleware Express dedicat) pentru webhook.

**Corecții tehnice reale găsite abia la implementare, nu presupuse din research:**
- `Modules.CACHE` s-a dovedit **inaccesibil** dintr-un payment provider (container DI izolat,
  verificat direct din sursa `@medusajs/modules-sdk`) — a forțat mutarea idempotenței pe un
  tabel Postgres dedicat, decizie arhitecturală, nu cosmetică.
- Nu există endpoint PayU de „căutare comandă după id extern" — recuperarea la eroarea
  `ERROR_ORDER_NOT_UNIQUE` s-a implementat ca retry cu id nou, nu ca „GET de recuperare" (cum
  presupunea planul inițial).
- **Gaură de logică semnalată chiar de proprietar**, confirmată și acoperită printr-un test
  unitar dedicat: `orderId` care nu era sesiunea de plată *activă* (dar cu sumă identică)
  trebuia respins, nu acceptat — un webhook întârziat pentru o comandă PayU deja înlocuită ar
  fi trecut nedetectat fără această verificare.
- **Bug de boot prins la primul test real, nu la research**: planul inițial presupunea o
  intrare explicită `{resolve: "@medusajs/medusa/payment-system", id: "system"}` în config —
  pachet inexistent, a crăpat serverul la primul `pnpm dev`. Modulul Payment îl
  auto-înregistrează intern, necondiționat, cu `id: "default"` — confirmat direct din sursă.

**Trei bug-uri reale găsite la primul test manual complet, în producție (sandbox), nu la
research sau la teste unitare:**
1. **Pagina de retur nu identifica plata** — cookie-ul de coș (`_medusa_cart_id`) era
   `sameSite: "strict"`, iar redirect-ul PayU→magazin e o navigare cross-site top-level, pe
   care un cookie `Strict` nu se trimite niciodată. Fix: identificare prin `session_id` din
   URL, printr-o rută nouă rezolvată prin join SQL direct pe tabelele native Medusa.
2. **Cookie-ul de coș rămânea „stale" după o plată reușită** — fluxul normal de checkout curăța
   cookie-ul de coș la finalizare, dar fluxul PayU transformă coșul în comandă **server-side,
   asincron, din webhook** — pagina de retur nu curăța niciodată cookie-ul, ceea ce declanșa
   respingeri 403 corecte (dar confuze) pe rute cu verificare anti-IDOR pe orice pagină
   ulterioară.
3. **Delogare aparentă la revenirea de la plată** (§39) — atât `_medusa_jwt` cât și
   `_medusa_cart_id` erau `sameSite: "strict"`; demonstrat, prin verificarea documentației
   oficiale PayU live (nu doar din mirror local), că fluxul real implică mai multe hop-uri
   cross-site (site→PayU→bancă 3DS→PayU→site) — cookie-uri `Strict` nu se trimit pe această
   navigare. Fix: `"lax"` pentru ambele — postură încă sigură pentru CSRF (blochează cereri
   care schimbă starea pe POST/PUT/DELETE cross-site), doar permite navigări GET top-level.

**Testare** — nivel neobișnuit de riguros pentru o funcționalitate ulterior eliminată: 55 teste
unitare Jest dedicate (semnătură, sume, mapare status, client HTTP cu retry, idempotență),
plus verificare live reală (nu doar mock) contra sandbox-ului PayU: boot real, migrare reală
verificată direct în Postgres, idempotență testată cu 2 inserturi reale concurente, și un smoke
test complet contra API-ului PayU real (credențialele publice de sandbox RON documentate s-au
dovedit expirate/rotite — bug găsit *în documentație*, nu în cod, confirmat testând cu un alt
set de credențiale publice PLN).

### 3.11 Hardening de securitate (§31, `documentatie/19-22`, `securitate/`)

Cel mai amplu bloc de muncă din proiect ca număr de sub-secțiuni. Declanșat explicit de
momentul „conectării domeniului real" — proprietarul a cerut o trecere completă de securitate
**înainte** ca site-ul să devină atacabil public.

**Faza 1 — bug-uri critice de cod:**
- **Secrete cu fallback periculos** (`jwtSecret: process.env.JWT_SECRET || "supersecret"`) —
  cine cunoștea valoarea publică putea forja JWT-uri de admin. Fixat cu `assertEnv()`, care
  oprește boot-ul dacă secretele lipsesc, sunt valori demo cunoscute, sub 32 caractere, sau
  identice între ele.
- **IDOR complet pe `/store/companies/:id`** — orice client logat putea citi, modifica sau
  **șterge** orice firmă, nu doar a sa; middleware-ul vechi (`ensure-role.ts`) avea un bypass
  pe „firmă goală" și verifica doar „e admin undeva", nu „e admin al *acestei* firme". Rescris
  fail-closed, cu excepție explicită și documentată doar pentru bootstrap-ul de firmă nouă.
- **Leak de mesaj de eroare intern** pe o rută publică neautentificată (`key-exchange`).
- **Reziliență middleware storefront** — un backend căzut dădea 500 pe tot site-ul; acum
  servește harta de regiuni cache-uită.

**Faza 2 — headere, config, mesaje de eroare generice** pe storefront (CSP Report-Only,
`X-Frame-Options`, `Permissions-Policy`, HSTS condiționat de producție) și backend (3 rute
custom care scurgeau `error.message` direct către client).

**Faza 3 — IDOR pe oferte și aprobări** (`POST /store/quotes/:id/{accept,reject,...}` nu
verifica proprietarul — orice client autentificat putea accepta/respinge oferta oricui;
`POST /store/carts/:id/approvals` crea aprobări pe orice coș, indiferent de firmă) + **bypass
real de aprobare** (verificarea „firma cere aprobare" exista doar în UI storefront — un apel
direct la API-ul de completare a coșului ocolea complet fluxul de aprobare) + escape HTML în
email-uri (interpolare directă în șabloane, fără sanitizare) + validare parolă/email pe rutele
admin de gestiune client + audit de dependințe (`pnpm audit`, 2 critical reparate pe `next`).

**Bloc A/B/C (`planificare_2.md`, continuare pe măsură ce proprietarul avansa cu Cloudflare):**
plafoane de paginare, race condition reală pe limita de cheltuială (`pg_advisory_xact_lock`),
validare URL pe `logo_url`, CSP strict pe Admin (fără `unsafe-inline`), timeouts Postgres,
`maxmemory` Redis, **Cloudflare Access cu One-Time PIN** pe panoul de admin, **rate limiting
edge pe `/auth/*`** (planul Free permite o singură regulă activă — protejat explicit riscul
de brute-force pe autentificare, nu checkout), **backup criptat automat** (`age`, `pg_dump` +
fișiere + `.env`, retenție 7 zile, restore de test verificat live), **alerte Telegram** pentru
backup eșuat și cont admin nou creat.

**Audit final SCA/SAST/DAST** (§40–41, `pnpm audit`/`trivy`/`semgrep`/`codeql`/`nikto`/
`nuclei`/`zap-baseline.py`, fără agenți AI): zero vulnerabilități critice confirmate exploatabile
(3 găsiri semgrep + 3 CodeQL, toate verificate manual ca fals-pozitive), un bug real de soft-404
(orice cale necunoscută cu punct în nume întorcea 200 în loc de 404), și un bump real de
securitate (`axios` vulnerabil, transitiv prin `medusajs-launch-utils`, upgradat).

### 3.12 GDPR și pagini legale (§31.5, `securitate/11-13`)

Registrul de prelucrări (art. 30), procedura de notificare a breșelor (art. 33-34, cu
template-uri gata de folosit pentru ANSPDCP și pentru persoanele vizate), și lista
sub-împuterniciților (art. 28 — tabel cu SMTP/Brevo, Colete Online, Cloudflare, Google,
hosting, contabil) au fost redactate ca **drafturi complete**, cu câmpuri explicit marcate
`[DE COMPLETAT]` pentru datele reale ale societății și furnizorilor — muncă de conformitate
reală, nu doar cod. Ștergere self-service de cont (GDPR art. 17, task 29) implementată
end-to-end, verificată live inclusiv pentru cazul „admin al unei firme care își șterge contul".

### 3.13 Redesign vizual „Vitrina" — checkout, cont, PDP, /store (§43–§52)

O serie de sesiuni de redesign realizate prin skill-ul intern `/impeccable` (explorare de
direcție → machete complete cu tokenii reali de culoare/font ale site-ului → alegere de
proprietar → implementare → verificare finală prin agent dedicat, independent de sesiunea de
build). Include: panouri de stare a aprobării la checkout (înainte: secțiune complet goală
pentru un angajat care ajungea la finalul checkout-ului cu o comandă ce necesita aprobare),
ierarhie vizuală a butoanelor din coș (export CSV eliminat complet la cererea proprietarului,
nu doar ascuns), eliminarea completă a porții PIN pre-lansare, redesign de cont client (navigare
laterală + antet de identitate), `/store` cu vitrine tematice și fațete recolorate, și un
redesign complet de pagină de produs cu două runde de critică (owner a respins prima variantă
vizual, a doua rundă a găsit și un **bug real de funcționalitate** — CTA de cumpărare dezactivat
la încărcare pe orice produs cu o singură variantă, afecta toate cele 40 de produse din catalog
la momentul respectiv).

### 3.14 Unealta „vezi pe peretele tău" (§60–§61, task 36)

Vizualizare la scară reală a unei oglinzi pe un perete virtual, cu 4 scenarii de cameră
desenate ca SVG (baie/dormitor/dressing/living, cu mobilier la dimensiuni reale în cm) și
dimensiunea legată explicit de **varianta de produs selectată curent**, nu o valoare fixă.
Două iterații: prima (A+B+C) funcțională tehnic dar cu probleme UX reale semnalate de
proprietar (sliderul de înălțime „nu funcționa" — de fapt funcționa, dar făcea zoom pe tot
peretele în loc să mute doar tavanul); a doua iterație a rescris scala ca cadru SVG fix (px/cm
constant) și a adăugat o siluetă umană de 170cm ca reper de scară.

### 3.15 SEO și link previews (§59)

Fix pentru `og:image`/`twitter:image` care ieșeau cu URL `http://localhost:8000/...` în
producție (cauză: convenția de fișiere Next `opengraph-image.jpg` rezolvă cu fallback pe
`localhost:PORT`, nu prin `metadataBase`) — helper centralizat `pageSocial()` cu imagini pe
cale relativă, aplicat pe toate paginile publice principale.

### 3.16 Admin panel — customizări

Dincolo de traducerea RO (§3.1), Admin-ul are: pagini custom pentru Companii/Oferte/Aprobări/
Pagini legale (dashboard-uri React proprii, nu extensii ale unor liste native), widget-uri
injectate în paginile native de comandă (factură, curier, date firmă), buton de „preț automat"
injectat direct în grila nativă de prețuri (§3.7), și — eliminate ulterior — o pagină completă
de Analytics cu SSO către Umami și widget-uri de export SAGA.

---

## 4. Infrastructură și configurări non-cod

Această secțiune documentează ce s-a configurat **în afara codului aplicației** — servicii
externe, DNS, tunel, cont de email — pe baza urmelor găsite în repo (variabile de mediu,
fișiere de config, referințe explicite în `documentatie/`). Setările fine din interfețele web
ale acestor servicii (reguli firewall, template-uri) au fost configurate direct în dashboard-ul
fiecărui provider, în afara repo-ului.

### 4.1 Cloudflare

Urme găsite: `infra/cloudflared/config.yml`, `infra/cloudflared/OPRIRE-TUNEL.md`,
`infra/nginx/README.md`, `documentatie/22-hardening-legal-blocA.md` (§31.9, §31.11, §31.12),
`documentatie/24-email-suport-checklist-audit.md` (§34.1), `securitate/13-sub-imputerniciti.md`,
`TRANSFER.md`.

**Ce a fost configurat (confirmat din cod/config):**
- **Cloudflare Tunnel** (`cloudflared`) — tunel numit `medusa-lumeaoglinzilor`
  (`tunnel: 5af04810-fac6-4508-a1ec-fe4cedfdc8b0`), rutează `www.`/`api.`/
  `panel.lumeaoglinzilor.com` direct către nginx-ul local (`127.0.0.1:80`), fără niciun port
  deschis pe router. TLS se termină la Cloudflare. Instalat ca serviciu Windows
  (`cloudflared service install`), cu pornire opțional manuală (`sc config Cloudflared
  start= demand`, documentat în `OPRIRE-TUNEL.md`).
- **Split de subdomenii** `www.`/`api.`/`panel.` — folosit deliberat ca să se poată aplica
  politici Cloudflare diferite pe fiecare (Access doar pe `panel.`, rate limiting doar pe
  `api.lumeaoglinzilor.com/auth/*`).
- **Cloudflare Access** pe `panel.lumeaoglinzilor.com/app` — aplicație Zero Trust cu identity
  provider **One-Time PIN** (creat via API, pentru că un cont Zero Trust nou vine implicit
  doar cu login de cont Cloudflare real, nu cu formular de email simplu), policy allow pe
  email, sesiune 12h.
- **Rate Limiting** pe `/auth/*` (`api.lumeaoglinzilor.com`) — ~2 cereri/10s/IP → block. Pe
  planul Free e disponibilă **o singură regulă activă per zonă** (nu 3, cum recomanda planul
  inițial de securitate) — protejat explicit login-ul (risc de preluare cont), checkout și
  limita globală rămân neacoperite la Cloudflare (planul de rezervă rămâne un middleware
  aplicativ, neimplementat).
- **Cloudflare Email Routing** — `contact@lumeaoglinzilor.com` forward automat către
  `lumeaoglinzilor@gmail.com`, configurat din dashboard (Email → Email Routing).
- **CSP Report-Only** colectat prin endpoint-uri proprii pe backend și storefront —
  independent de Cloudflare, dar parte a aceleiași treceri de hardening pre-domeniu.

DNS-ul celor trei subdomenii, nivelul de proxy/cache, eventuale reguli WAF suplimentare și
lista de email-uri autorizate în politica Access sunt configurate direct în dashboard-ul
Cloudflare, în afara repo-ului.

### 4.2 Brevo (email tranzacțional)

Urme găsite: `backend/.env.template` (comentarii SMTP), `documentatie/23-checkout-firma-cui-subtotal-tva.md`
(§33), `documentatie/24-email-suport-checklist-audit.md` (§34.2–§34.4),
`securitate/13-sub-imputerniciti.md`.

**Ce a fost configurat (confirmat din cod/documentație):**
- **Relay SMTP Brevo** (`smtp-relay.brevo.com:587`, `SMTP_SECURE=false` — 587 e STARTTLS, nu
  TLS implicit) pentru **toate emailurile automate ale aplicației**: confirmare cont, cod de
  verificare, resetare parolă, confirmare comandă + factură atașată, notificare AWB/livrare
  extinsă cu factura reatașată, notificare livrare finalizată — 6 șabloane HTML în total
  (`backend/src/modules/smtp-notifications/templates.ts`), toate redesenate ulterior cu
  paleta vizuală „Vitrina" a site-ului și cu un footer generat din aceleași date de contact
  ca site-ul (`contact-info`).
- **Nume afișat de expeditor** (`SMTP_FROM_NAME` → `"Lumea Oglinzilor" <no-reply@...>`) și
  `text` plain-text generat automat alături de `html`, adăugate pentru deliverabilitate.
- **A doua utilizare a Brevo**: relay pentru corespondența **umană** de suport
  (`contact@lumeaoglinzilor.com`, „Send mail as" din Gmail) — a înlocuit o încercare inițială
  cu `smtp.gmail.com` direct, respinsă de filtrele antispam (SPF-ul domeniului autorizează
  doar Brevo ca expeditor, deci trimiterea directă din Gmail eșua autentificarea SPF/DKIM
  pentru domeniul propriu).
- **Problemă reziduală documentată, nerezolvată complet**: corespondența umană prin Brevo tot
  ajunge uneori la Junk în Outlook, deși SPF/DKIM/DMARC trec toate — cauza identificată din
  documentația Brevo: orice email prin relay-ul lor (inclusiv un reply personal) primește
  automat header-e `List-Unsubscribe`/`Feedback-ID`, pe care Microsoft le penalizează pentru
  corespondență cu aspect de campanie bulk. Nu există fix pe planul Free Brevo. O alternativă
  (modulul „Individual email"/Conversations al Brevo, cu mailbox conectat via OAuth) a fost
  identificată dar **pauzată explicit**, neimplementată.

Planul Brevo activ, domeniul de trimitere verificat (înregistrările SPF/DKIM/DMARC aferente,
confirmate funcționale din header-ele emailurilor reale) și credențialele SMTP sunt configurate
direct în contul Brevo, în afara repo-ului. Decizia finală privind BIMI (logo lângă email în
Gmail/Yahoo/Apple Mail, task 33 din backlog) rămâne blocată pe lipsa unui logo furnizat de
proprietar și pe o decizie neluată privind politica DMARC (`p=none` acum, upgrade la
`p=quarantine`/`reject` necesar pentru BIMI, dar riscant fără monitorizare).

### 4.3 Alte servicii externe configurate manual

- **Google Cloud Console** — OAuth Client (Web) pentru login cu Google (task 10), cu
  „Authorized redirect URIs" setat manual la valoarea exactă din `GOOGLE_CALLBACK_URL`
  (proiectul Google Cloud și scopurile — `email profile openid` — configurate direct în consolă).
- **Colete Online** — cont de agregator de curierat, cu credențiale `client_id`/`client_secret`
  separate pentru staging și producție, plan contractual și adresa de expediere
  (`COLETE_ONLINE_SENDER_*`) configurate direct în contul lor, în afara repo-ului.
- **PayU CEE/Europe** — cont de test (sandbox) configurat manual, cu credențiale publice PLN
  folosite pentru verificare live (cele RON publice s-au dovedit expirate). Nu mai e relevant
  activ — integrarea a fost eliminată din cod (§3.10).
- **MeiliSearch** — self-hosted (container Docker propriu, nu SaaS Meili Cloud) — nu e un
  serviciu extern configurat manual, dar cheia master (`MEILI_MASTER_KEY`) e un secret generat
  local, documentat explicit în `TRANSFER.md` ca rămas activ la predare.
- **Windows Task Scheduler** — job de backup zilnic (`MedusaB2B-DailyBackup`, 03:00) creat dar
  **dezactivat deliberat** (decizie proprietar — mașina are doar date de test).
- **Telegram (bot via @BotFather)** — canal ales explicit pentru alerte operaționale (backup
  eșuat, cont admin nou), preferat unei alternative WhatsApp neoficiale (CallMeBot), respinsă.
  Bot-ul și `TELEGRAM_CHAT_ID` sunt secrete, configurate direct în `.env`, nu în cod.
- **`age`** (unelte de criptare) — instalat via `winget` pentru criptarea backup-urilor locale;
  perechea de chei privată stocată în afara repo-ului (`C:\Users\pavel\.backup-keys\`).

---

## 5. Probleme tehnice majore întâlnite și cum au fost rezolvate

Secțiune de sinteză a celor mai semnificative blocaje reale (nu simple bug-uri de UI),
majoritatea deja detaliate în §3, listate aici concentrat pentru vizibilitate:

1. **Lipsa documentației oficiale accesibile pentru Colete Online** — API extern esențial
   pentru business, documentat printr-un SPA needescărcabil prin fetch. Prima implementare a
   fost dedusă dintr-o librărie PHP terță și conținea erori reale de format (autentificare,
   forma răspunsului), corectate abia când s-a obținut documentația oficială.

2. **Numerotare de factură corectă sub concurență** — rezolvată printr-un singur `INSERT ...
   ON CONFLICT DO UPDATE ... RETURNING`, nu prin citire-apoi-scriere (care ar fi introdus o
   race condition clasică de duplicare a numărului de factură — o eroare legală gravă dacă ar
   fi ajuns în producție).

3. **Race condition reală pe limita de cheltuială B2B** — două cereri de finalizare a coșului
   simultane puteau amândouă trece verificarea de plafon (sumă comenzi + total, fără lock).
   Rezolvată cu `pg_advisory_xact_lock` — un lock explicit la nivel de tranzacție Postgres.

4. **Bypass complet al fluxului de aprobare B2B** — verificarea „firma cere aprobare" exista
   doar în storefront; un apel direct la API putea finaliza o comandă fără nicio aprobare.
   Cea mai gravă dintre găsirile de securitate, pentru că anula complet valoarea de business a
   întregului modul de aprobări.

5. **IDOR sistemic pe multiple rute** (firme, oferte, aprobări, free-shipping) — nu un singur
   bug izolat, ci un pattern repetat în cod moștenit din starter, unde middleware-ul de
   autorizare verifica „rolul actorului" fără să verifice și „apartenența la resursa cerută".
   Rezolvat printr-un audit sistematic al celor 52 de rute custom, nu doar prin patch-uri
   punctuale.

6. **Trei bug-uri de cookie cross-site distincte, toate găsite la testare manuală reală, nu
   la research** (PayU: pagina de retur nepotrivită cu cookie-uri `Strict`, cookie de coș
   stale, delogare aparentă) — o clasă întreagă de bug-uri specifică fluxurilor de plată
   redirect-based, care nu apar în teste unitare izolate, doar în teste end-to-end reale pe
   infrastructură live.

7. **Crash total al storefront-ului dintr-un scenariu „normal"** (§38) — un mismatch legitim
   coș↔client (deja tratat corect de un banner dedicat) crăpa complet layout-ul rădăcină din
   lipsa unui singur `.catch()`, transformând un caz de UX minor într-o indisponibilitate
   completă a magazinului. Găsit incidental, în timpul testării unei alte funcționalități.

8. **Watcher-ul de dezvoltare Medusa** repornind serverul la orice upload de fișier, dintr-o
   listă fixă necunoscută de excepții de foldere — a forțat o decizie de arhitectură de
   storage (`backend/static`, nu un folder nou) bazată pe comportament nedocumentat, descoperit
   experimental.

9. **Divergență de pluralizare tip↔runtime în `MedusaService`** — o clasă de bug specifică
   framework-ului Medusa, unde codul „corect" din perspectiva TypeScript pică la runtime și
   invers, pentru nume de model terminate în litere care pluralizează neregulat.

10. **Imagini de produs cu URL `localhost` salvat definitiv în producție** (§48) — cauzat de
    faptul că `STORAGE_DRIVER=local` construiește URL-ul absolut la momentul upload-ului, nu
    la citire; 44 de produse încărcate înainte de configurarea corectă a `BACKEND_URL` au
    rămas cu adrese moarte. Rezolvat prin `UPDATE` SQL direct, cu backup explicit al valorilor
    vechi păstrat în tabele separate.

---

## 6. Task-uri planificate vs. realizate

Pe baza `tasks/README.md` (36 task-uri numerotate + grupul `task_2026-09-09/`), comparație
între ce era planificat și ce s-a realizat efectiv:

| # | Task | Status final |
|---|---|---|
| 01 | Stoc vizibil storefront | Implementat |
| 02 | Căutare/filtre pe categorie | Implementat, confirmat |
| 03 | Traducere flux Oferte | Implementat |
| 04 | Validare formulare | Implementat |
| 05 | Pagini legale (Termeni/GDPR) | Implementat (extins de task 18) |
| 06 | Livrare confirmată manual + email | Implementat |
| 07 | Plan de securitate | Livrat ca plan, apoi implementat aproape integral (§31, `securitate/`) |
| 08 | Factură PDF + export contabil | Faza 1 (PDF) **activă**; Faza 2+4 (export SAGA) implementate, verificate prin import real, **apoi eliminate** (§63); Faza 3 (e-Factura ANAF) **anulată ca integrare proprie**, decizie de scop |
| 09 | Email confirmare/AWB + vizibilitate storefront | Implementat |
| 10 | Login Google | Implementat, funcțional, cu bug de securitate găsit și fixat separat (task 16) |
| 11 | Footer contact + pagină publică | Implementat |
| 12 | Preț automat multi-valută | Implementat (v2, buton inline — v1 ștearsă complet la cererea owner-ului) |
| 13 | Register fizică/juridică | Implementat |
| 14 | Bug comenzi client persoană fizică | Fixat, verificat |
| 15 | Bug curier greșit în admin | Fixat, verificat |
| 16 | Eliminare Google de pe admin | Fixat, verificat (bug de securitate real) |
| 17 | Analytics self-host Umami | Implementat integral, **apoi eliminat complet** (cod + infra, §64) |
| 18 | Termeni/GDPR editabile Admin | Infra completă; conținut legal rămas placeholder |
| 19 | Autocomplete adresă + cod poștal | Implementat |
| 20 | Promoții/campanii/vouchere | Deja funcțional din starter; banner homepage adăugat |
| 21 | Optimistic UI + verificare SSR | Complet (optimistic UI preexistent + verificare producție) |
| 22 | SEO/performanță | Parțial — OG image/title fixate (§59); checklist complet neconfirmat aici |
| 23 | Subdomenii/email/CRM | Migrare pe domeniu FĂCUTĂ; email decis (Gmail uman + Brevo automat); CRM rămâne TODO |
| 24 | Funcții cont neimplementate | Partea A (schimbare parolă) DONE; Partea B (invită angajat) mutată separat |
| 25 | Căutare produse (MeiliSearch) | DONE, toate cele 3 faze |
| 26 | Dropdown județ/oraș register juridică | DONE |
| 27 | Buton „email greșit" la cod de verificare | DONE |
| 28 | Redesign pagină profil/cont | Realizat parțial prin §45/§47 (etapa 1) |
| 29 | Ștergere cont self-service GDPR | DONE, verificat end-to-end |
| 30 | Eliminare „Invite Employees" | DONE |
| 31 | Poartă PIN pre-lansare | Implementată, activată, **apoi eliminată complet** la cererea owner-ului (§44) |
| 32 | IDOR angajați firmă | P0 securitate — DONE, verificat live |
| 33 | BIMI logo email | Blocat pe lipsă logo + decizie DMARC — neterminat |
| 34 | PayU CEE/Europe payment provider | Implementat integral, testat live, **apoi eliminat complet** (§62) |
| 35 | Bug culori/imagini pe Brave | TODO, neinvestigat |
| 36 | Unealtă „vezi pe perete" | A+B+C implementate; D (decupare fundal) amânat |

**Observație de ansamblu:** proporția neobișnuit de mare de task-uri **implementate integral,
verificate live, și apoi eliminate complet** (17, 31, 34, parțial 08) nu reflectă muncă
irosită — fiecare a fost livrată funcțională și testată înainte de a fi scoasă, la decizii
explicite și documentate ale proprietarului (schimbare de strategie de business pentru plăți/
contabilitate, renunțare la poarta de pre-lansare odată ce site-ul a devenit public). Volumul
de lucru real (research, implementare, testare, debugging) a fost integral depus indiferent
de soarta finală a codului.

---

## 7. Stadiul actual al proiectului

### 7.1 Complet funcțional

- Catalog de produse, coș, checkout (guest + cont), cu B2B (firme/angajați/limite de
  cheltuială/aprobări).
- Autentificare email/parolă + Google OAuth, cu verificare prin cod și resetare de parolă.
- Curierat real prin Colete Online (calcul preț, AWB automat la comandă, tracking vizibil).
- Facturare PDF cu numerotare legală, atașată automat la email, vizibilă în Admin și în cont.
- Căutare full-text (MeiliSearch) cu autocomplete și fallback Postgres.
- Pagini legale și de contact editabile din Admin, bilingv.
- Plată: **doar „Plată la ramburs"** (`pp_system_default`) — fără plată cu cardul activă
  (PayU eliminat).
- Backup criptat automat (dezactivat din scheduler, dar scriptul funcțional și testat).
- Un set amplu de măsuri de securitate (IDOR fixat sistematic, secrete validate la boot, CSP,
  rate limiting edge, GDPR draft).
- Infrastructură self-hosted stabilă: Docker (Postgres/Redis/MeiliSearch/nginx), Cloudflare
  Tunnel fără porturi publice expuse.

### 7.2 Parțial implementat / cunoscut ca incomplet

- **Conținutul legal** (Termeni, GDPR, Cookies) rămâne text placeholder — mecanismul de
  editare e complet, dar textul real trebuie redactat de proprietar/jurist.
- **Datele emitentului facturii** erau, la ultimul audit documentat (§35), încă placeholder
  (`Firma Test SRL`, CUI fals) — **blocant legal**, de corectat înainte de orice lansare reală.
- **CORS** a fost curățat pentru producție (§36) și apoi **re-deschis deliberat** către
  `localhost` la predare (§65), ca noul proprietar să nu rămână blocat — de reevaluat înainte
  de o lansare publică finală.
- **Redis/Postgres fără parolă** — desecurizate deliberat la predare (§65), documentat explicit
  în `TRANSFER.md`, cu recomandarea clară de a repune parole dacă se deschide acces în rețea.
- **i18n Admin** pentru secțiunile B2B custom — rămâne hardcodat pe română, nu comută cu
  setarea de limbă din profil.
- **BIMI** — blocat pe lipsa unui logo + decizie DMARC neluată.
- **Bug Brave** (culori/imagini) — neinvestigat.
- **Rate limiting aplicativ** (nu doar edge Cloudflare) pe checkout/`complete` — rămâne P1,
  neimplementat.

### 7.3 Ce urmează (din task-urile rămase)

- Redactarea conținutului legal real + date reale ale societății pe factură.
- Decizie finală BIMI/DMARC.
- Investigarea bug-ului Brave.
- Finalizarea unealtei „vezi pe perete" (decuparea automată a fundalului, etapa D).
- Eventual rate limiting aplicativ complet (dincolo de cele câteva rute deja protejate).
- CRM (menționat ca TODO separat în task 23, neatins).

---

## 8. Statistici

Fără istoric git, cifrele de mai jos sunt numărate direct din starea curentă a proiectului
(structura de fișiere), nu dintr-un istoric de commit-uri — nu există un număr de „commit-uri"
sau „linii de cod adăugate/șterse" de raportat.

- **Perioadă de dezvoltare documentată:** 2026-08-2x → 2026-09-22 (aprox. 4 săptămâni de
  sesiuni de lucru intensive, pe baza datelor explicite din `documentatie/`).
- **Fișiere de jurnal tehnic (`documentatie/`):** 39 fișiere, acoperind **§1 → §66** (66 de
  intrări cronologice individuale).
- **Task-uri backlog (`tasks/`):** 36 fișiere numerotate + 1 grup de task-uri suplimentar
  (`task_2026-09-09/`).
- **Fișiere de securitate (`securitate/`):** 14 fișiere tematice + index.
- **Module custom backend, active azi:** 11 (`company`, `quote`, `approval`, `colete-online`,
  `invoice`, `fx-rate`, `search`, `legal-page`, `contact-info`, `email-code-verification`,
  `smtp-notifications`).
- **Module custom implementate integral și apoi eliminate:** cel puțin 1 modul complet
  (`payu`) + funcționalități întregi scoase din module existente (export SAGA din `invoice`,
  tot codul de analytics Umami).
- **Integrare de curierat:** 1 agregator (Colete Online), care la rândul lui dă acces la
  minimum 9 curieri reali distincți (confirmat live: Poșta Română, DragonStar, Cargus,
  FanCourier, FedEx, DPD, GLS, TNT, SameDay).
- **Integrări de plată:** 0 active azi; 1 implementată integral și eliminată (PayU).
- **Faze de hardening de securitate documentate:** 4 faze principale + Bloc A/B/C + audit
  SCA/SAST/DAST separat (§40-41) — zeci de fix-uri individuale de la secrete la IDOR la
  rate limiting.
- **Servicii Docker rulate local:** minimum 4 curente (Postgres, Redis, nginx, MeiliSearch) +
  2 eliminate ulterior (Umami, Umami-DB).

---

*Document generat pe baza inspecției directe a codului sursă și a documentației interne a
proiectului (`documentatie/`, `tasks/`, `securitate/`, `infra/`, fișiere de configurare de la
rădăcină).*

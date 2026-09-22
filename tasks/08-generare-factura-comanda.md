# 08 — Generare factură la finalul comenzii

Status: Faza 1 (modul + PDF + email cu factura atașată) IMPLEMENTATĂ. Faza 2 (export XML
SAGA per comandă) IMPLEMENTATĂ 2026-09-21, verificată prin import real. Faza 3 (e-Factura
ANAF) ANULATĂ ca integrare proprie — contabilul o gestionează din SAGA C nativ. Faza 4
(export catalog produse pt. SAGA) IMPLEMENTATĂ 2026-09-21, calea CSV verificată prin import
real (calea XML rămasă ca rezervă neverificată).

## Cerință (user)
La finalizarea unei comenzi se generează factura; **când pleacă emailul de confirmare
a comenzii, factura (PDF) e atașată în el**. Factura e păstrată în storage și accesibilă
din admin. Metodă de plată pe factură: acum „numerar / ramburs"; în viitor (card) ultimele
4 cifre + banca. Export contabil SAGA — separat, necesită research.

## Decizii luate (2026-08-27)

| Temă | Decizie |
|---|---|
| Unde trăiește factura | modul Medusa custom `src/modules/invoice` (tipar identic cu `company`/`quote`/`approval`/`legal-page`) |
| De ce modul, nu metadata pe comandă | numerotare secvențială fără goluri necesită incrementare atomică în DB (metadata JSON nu poate); + listare/căutare/pagină admin |
| Legătură cu comanda | module link `invoice ↔ order` în `src/links/invoice-order.ts` (izolare păstrată) + câmp `order_id` pe model pentru lookup rapid |
| Declanșare | subscriber pe `order.placed` → workflow `generateInvoiceWorkflow` |
| Emailul cu atașament | workflow-ul întoarce și PDF-ul (base64); subscriber-ul cheamă `notificationModuleService.createNotifications({ ..., attachments: [pdf] })` |
| Provider SMTP | extins minimal ca să paseze `notification.attachments` la Nodemailer (acum le ignoră) |
| Bibliotecă PDF | `pdfkit` (fără React în runtime; React e doar devDependency aici). Font `DejaVu Sans` embed gzip+base64 în `src/modules/invoice/assets/` (diacritice ș/ț/ă — fonturile standard PDF nu le au; `medusa build` nu copiază binare) |
| Date firmă emitent | env `INVOICE_ISSUER_*` (valori de test puse în `.env`, le schimbi tu) |
| Serie + numerotare | env `INVOICE_SERIES` + `INVOICE_NUMBER_FORMAT`; secvența ținută în tabel `invoice_counter` (unic pe `series+year`), incrementată atomic cu `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` |
| TVA | env `INVOICE_VAT_RATE` (implicit `19`), cotă unică pe toată factura |
| Metodă de plată pe factură | acum text fix din env `INVOICE_PAYMENT_METHOD_LABEL` („Ramburs / numerar la livrare"); cardul (last4 + bancă) se adaugă la Faza plăți |
| Generatorul e modular | pasul „randează + numerotează + salvează" e izolat; înlocuirea cu Oblio/SmartBill/SPV-ANAF (care fac XML UBL + numerotare legală + trimitere ANAF) = rescrii **un singur fișier** (`pdf.ts` + `service.allocateNumber`), fără a atinge subscriber/email/admin |

### ⚠️ Conformitate legală (RO e-Factura)
Un PDF generat local **nu e suficient legal** în România (e-Factura obligatorie prin SPV/ANAF,
format XML UBL, din 2024 B2B și 2025 B2C — vezi `roadmap.md` Faza 5). Faza 1 livrează
fluxul tehnic (generare + stocare + email + admin). Numerotarea legală și trimiterea la ANAF
se fac la Faza 3 printr-un provider extern, fără a rescrie restul — de aici insistența pe
generator modular. **De reconfirmat cu contabilul înainte de go-live.**

## Faza 1 — fișiere (implementare curentă)

### Modul `backend/src/modules/invoice/`
- `models/invoice.ts` — `Invoice`: `id`, `order_id` (unic), `series`, `number` (int), `formatted_number`,
  `issued_at`, `currency_code`, `subtotal`, `vat_rate`, `vat_amount`, `total`, `payment_method_label`,
  `customer_name`, `customer_email`, `billing_snapshot` (json), `issuer_snapshot` (json),
  `pdf_file_id`, `pdf_url`, `email_sent_at` (nullable).
- `models/invoice-counter.ts` — `InvoiceCounter`: `id`, `series`, `year`, `last_seq`. Unic `(series, year)`.
- `models/index.ts`, `service.ts` (`MedusaService` + `allocateNumber(series, year)` atomic via `@InjectManager`),
  `index.ts` (`INVOICE_MODULE = "invoice"`), `migrations/`.
- `assets/dejavu-sans.ts`, `assets/dejavu-sans-bold.ts` — font embed (auto-generat).
- `pdf.ts` — `renderInvoicePdf(data): Promise<Buffer>` (pur, fără container).

### Config
- `backend/src/lib/invoice-config.ts` — citește `INVOICE_*` din env, întoarce `{ issuer, vatRate, series, numberFormat, paymentMethodLabel }`. Tipar identic cu `src/lib/storage-config.ts`.

### Link
- `backend/src/links/invoice-order.ts` — `defineLink(InvoiceModule.linkable.invoice, OrderModule.linkable.order)`.

### Workflow `backend/src/workflows/invoice/`
- `steps/generate-invoice.ts` — 1 pas compozit: dacă există deja `Invoice` pt `order_id` → întoarce-l
  (+ PDF re-descărcat din storage); altfel alocă număr → construiește datele din comandă →
  `renderInvoicePdf` → `fileModuleService.createFiles` → `createInvoices` → link la order.
  Compensare: șterge rândul + fișierul + dismiss link.
- `workflows/generate-invoice.ts`, `index.ts`. Output: `{ invoice, pdf_base64 }`.

### Subscriber
- `backend/src/subscribers/order-placed.ts` — pe `order.placed`:
  `generateInvoiceWorkflow({ order_id })` → încarcă comanda (produse, totaluri, adresă) →
  `createNotifications({ to: order.email, template: "order-confirmation", data, attachments: [{ content: pdf_base64, filename, content_type: "application/pdf" }] })` →
  `updateInvoices({ id, email_sent_at })`. Tot în `try/catch`, nu blochează. Idempotent
  prin `invoice.email_sent_at` + `idempotency_key`.

### SMTP provider (modificare minimă, non-breaking)
- `backend/src/modules/smtp-notifications/service.ts` — `send()` pasează
  `notification.attachments` (mapate la formatul Nodemailer) în `transporter_.sendMail`.
  Fără atașamente → comportament identic cu acum.
- `backend/src/modules/smtp-notifications/templates.ts` — renderer nou `order-confirmation`
  (RO, stil `wrapper`: nr. comandă, listă produse + cantități, subtotal/TVA/total, adresă livrare).
  Nimic existent modificat.

### Admin (pagina comenzii)
- `backend/src/admin/widgets/order-invoice-widget.tsx` — zone `order.details.side`: arată
  seria/numărul + buton download PDF. Fără factură (comenzi vechi) → buton „Generează factură".
- `backend/src/api/admin/orders/[id]/invoice/route.ts` — `GET` (redirect/stream PDF),
  `POST` (rulează workflow-ul manual pentru o comandă fără factură).

### Env nou (`.env` + `.env.template`)
```
INVOICE_ISSUER_NAME="Firma Test SRL"
INVOICE_ISSUER_CUI="RO12345678"
INVOICE_ISSUER_REG_COM="J40/1234/2020"
INVOICE_ISSUER_ADDRESS="Str. Exemplu nr. 1, București, România"
INVOICE_ISSUER_IBAN="RO49AAAA1B31007593840000"
INVOICE_ISSUER_BANK="Banca Test"
INVOICE_ISSUER_PHONE="0700000000"
INVOICE_ISSUER_EMAIL="facturi@example.com"
INVOICE_SERIES="FCT"
INVOICE_NUMBER_FORMAT="{series}-{year}-{seq:5}"
INVOICE_VAT_RATE="19"
INVOICE_PAYMENT_METHOD_LABEL="Ramburs / numerar la livrare"
```

## Faza 2 — Export SAGA (ÎN CERCETARE — owner a instalat SAGA C 2026-09-21)
Rută admin `GET /admin/invoices/export?from=&to=` → fișier XML în formatul de import SAGA C.
Citește doar rândurile `Invoice` existente; nu atinge Faza 1.

**Format confirmat: XML** (nu DBF/CSV). Schemă găsită în manualul oficial SAGA C
(`Diverse → Import date → F1 → „Structura fișierelor acceptate pentru import” →
„Structura fișierelor de tip XML” → „Facturi”) + forum.sagasoft.ro:

```
<Facturi>
  <Factura>
    <Antet>
      <!-- Furnizor* = firma noastră (emitent): FurnizorNume, FurnizorCIF, FurnizorNrRegCom,
           FurnizorCapital, FurnizorTara, FurnizorLocalitate, FurnizorJudet, FurnizorAdresa,
           FurnizorTelefon, FurnizorMail, FurnizorBanca, FurnizorIBAN -->
      <!-- Client* = cumpărătorul: ClientNume, ClientCIF, ClientNrRegCom, ClientJudet,
           ClientTara, ClientLocalitate, ClientAdresa, ClientBanca, ClientIBAN,
           ClientTelefon, ClientMail -->
      <!-- FacturaNumar, FacturaData, FacturaScadenta, FacturaTaxareInversa (Da/Nu),
           FacturaTVAIncasare (Da/Nu), FacturaTip, FacturaMoneda (implicit RON) -->
    </Antet>
    <Detalii>
      <Continut>
        <Linie>
          <!-- LinieNrCrt, Gestiune, Descriere, CodArticolFurnizor, CodArticolClient,
               CodBare, UM, Cantitate, Pret, Valoare, ProcTVA, TVA, TipDeducere -->
        </Linie>
      </Continut>
    </Detalii>
  </Factura>
</Facturi>
```
Nume fișier: `F_<cod-fiscal>_<numar-factura>_<data-factura>.xml`. Rutare automată în SAGA:
dacă `FurnizorCIF` = CIF-ul firmei tale → intră pe ecranul **Ieșiri** (ce vrem, sunt facturile
noastre emise); altfel pe **Intrări**.

**Gol în documentație**: formatul exact de dată, separatorul zecimal și encoding-ul fișierului
nu sunt specificate nicăieri (nici manual, nici forum).

**Încercare 2026-09-21 (eșuată, dar utilă)**: sfatul de pe forum („Tipărire → Formular PDF →
XML rezultat = model de import”) **nu produce fișierul de import** pe instalarea de test a
owner-ului. Fișierul obținut (`C:\TEMP\XML-2109-*.XML`) are rădăcina `<VFPData><c_xml>...`,
o structură plată cu taguri scurte (`nr_iesire`, `cod`, `denumire`, `baza_tva`, `tva`, `total`,
`curs_ref`...) — nu seamănă cu schema `Facturi/Factura/Antet/Detalii/Linie` din manual.
SAGA C rulează pe Visual FoxPro, iar `VFPData` sugerează că e cursorul intern al motorului de
raportare folosit la randarea PDF-ului, nu un fișier de import. **Nu se mai folosește acest
truc.** Totuși a confirmat convenții reale ale instalării: encoding **Windows-1252** (nu UTF-8),
dată **YYYY-MM-DD**, separator zecimal **punct** (`125.00`) — utile chiar dacă fișierul nu e cel
căutat.

**CONFIRMAT prin import real 2026-09-21** — ecranul corect e „Import date din fișiere XML
sau DBF” (accesat prin „Diverse”, buton separat de dialogul „Informații pentru import”
care e doar pentru integrări marketplace gata-făcute — Uber/Bolt/Shopify/Amazon/Stripe —
irelevant pentru noi). Cale folder import (per firmă): `C:\SAGA C.3.0\IMPORT\<cod-firmă>\`
(ex. `C:\SAGA C.3.0\IMPORT\0001\` pt. firma de test cu codul `0001`) — câmpul „Cale import
date” din ecran; **grid-ul nu se reîmprospătează automat** la adăugarea unui fișier nou în
folder, trebuie schimbat folderul (alt folder → înapoi) ca să re-scaneze.

S-a construit manual un XML de test (schema Antet/Detalii/Continut/Linie din manual) și a fost
**importat cu succes** (Vizualizare → Validare → Import, fără erori) după 2 corecturi față de
prima încercare:
- `FurnizorJudet`/`ClientJudet` — **mnemonic de 1-2 litere**, nu numele complet al județului
  (`IS` pt. Iași, `B` pt. București, nu „Iasi”/„Bucuresti”). Firma de test e din Iași — deci
  `FurnizorJudet` trebuie să fie mereu `IS` (sau mnemonicul real al firmei emitente).
- `FacturaData`/`FacturaScadenta` — format **`DD.MM.YYYY`** (ex. `21.09.2026`), NU
  `YYYY-MM-DD` cum sugera dump-ul intern FoxPro din încercarea eșuată de mai sus. Prima
  încercare cu ISO a picat validarea cu eroare „data calendaristică a facturii nu este ok”
  deși aceeași dată (2026-09-21) era validă ca valoare (factura #1, creată manual în SAGA,
  avea aceeași dată).
- Encoding `Windows-1252` + separator zecimal `.` (punct) — confirmate funcționale, nemodificate
  față de ipoteza inițială.

Schema completă de referință (XML-ul de test funcțional):
```xml
<?xml version="1.0" encoding="Windows-1252" standalone="yes"?>
<Facturi>
  <Factura>
    <Antet>
      <FurnizorNume>Firma Test SRL</FurnizorNume>
      <FurnizorCIF>49031514</FurnizorCIF>
      <FurnizorNrRegCom>J40/1234/2020</FurnizorNrRegCom>
      <FurnizorTara>Romania</FurnizorTara>
      <FurnizorJudet>IS</FurnizorJudet>
      <FurnizorLocalitate>Iasi</FurnizorLocalitate>
      <FurnizorAdresa>Str. Exemplu nr. 1</FurnizorAdresa>
      <FurnizorTelefon>0700000000</FurnizorTelefon>
      <FurnizorMail>facturi@example.com</FurnizorMail>
      <FurnizorBanca>Banca Test</FurnizorBanca>
      <FurnizorIBAN>RO49AAAA1B31007593840000</FurnizorIBAN>
      <ClientNume>Client Test SRL</ClientNume>
      <ClientCIF>11111111</ClientCIF>
      <ClientTara>Romania</ClientTara>
      <ClientJudet>B</ClientJudet>
      <ClientLocalitate>Bucuresti</ClientLocalitate>
      <ClientAdresa>Str. Client nr. 2</ClientAdresa>
      <FacturaNumar>2</FacturaNumar>
      <FacturaData>21.09.2026</FacturaData>
      <FacturaScadenta>21.09.2026</FacturaScadenta>
      <FacturaTaxareInversa>Nu</FacturaTaxareInversa>
      <FacturaTVAIncasare>Nu</FacturaTVAIncasare>
      <FacturaMoneda>RON</FacturaMoneda>
    </Antet>
    <Detalii>
      <Continut>
        <Linie>
          <LinieNrCrt>1</LinieNrCrt>
          <Descriere>Produs test</Descriere>
          <UM>buc</UM>
          <Cantitate>1</Cantitate>
          <Pret>125.00</Pret>
          <Valoare>125.00</Valoare>
          <ProcTVA>0</ProcTVA>
          <TVA>0.00</TVA>
        </Linie>
      </Continut>
    </Detalii>
  </Factura>
</Facturi>
```
Fișier de referință păstrat local (nu în repo) la `C:\SAGA C.3.0\IMPORT\0001\F_49031514_2_2026-09-21.xml`.

**IMPLEMENTAT 2026-09-21** (§57, `documentatie/34-footer-sticky-colectii-goale.md`) — rută
`GET /admin/orders/:id/invoice/saga-xml` + buton „Descarcă XML SAGA” în widget-ul comenzii.
Corectat prin teste reale de import (nu doar din manual):
- `CodArticolClient`, NU `CodArticolFurnizor` — manualul SAGA e explicit: `CodArticolFurnizor`
  e pt. facturile de **intrare**, `CodArticolClient` pt. cele de **ieșire** (ale noastre).
  Codul folosit = SKU-ul din Medusa (`variant_sku`).
- Ordinea câmpurilor Antet contează pentru citire curată (deși nu blochează importul):
  `Tara` → `Localitate` → `Judet`, nu `Tara` → `Judet` → `Localitate`.
- `FurnizorTara`/`ClientTara` = cod țară (`RO`), NU numele complet (`Romania`) — cu
  „Romania” SAGA acceptă dar dă avertisment „Cod de țară invalid, se va prelua RO”.
- Numerotare: `FacturaNumar` = `invoice.formatted_number` (decis, nu lăsat pe SAGA).
- Taxare inversă/TVA la încasare: `Nu`/`Nu`, confirmat corect pt. comerțul nostru obișnuit.

**„Cont invalid” / tip „Nedefinit” pe liniile de produs — comportament normal SAGA, nu bug**:
apare când `CodArticolClient` nu are încă o asociere în nomenclatorul de articole al SAGA;
soluție SAGA nativă — se clasifică manual o dată (cont implicit 371/Mărfuri), iar SAGA reține
asocierea cod→cont pentru importurile viitoare cu același cod. Nu necesită cod de partea
noastră. Vezi și Faza 4 mai jos pentru eliminarea completă a acestui pas manual.

## Decizii scop (owner, 2026-09-21)

- **e-Factura ANAF**: contabilul o gestionează **direct din aplicația SAGA C** (built-in:
  Diverse → e-Factura → generează XML UBL + trimite la SPV ANAF, cu certificat digital
  înregistrat o singură dată). SAGA face asta automat pentru orice factură corect importată
  în Ieșiri — **nu se construiește integrare SPV/ANAF proprie**. Singura noastră
  responsabilitate rămâne export-ul corect al facturii (deja făcut mai sus). Faza 3 veche
  (provider extern Oblio/SmartBill sau integrare SPV directă) **anulată** — înlocuită de
  acest paragraf.
- **Clienți în SAGA**: NU se importă separat (fără `CLI_<data>.xml`) — datele clientului
  vin deja incluse în fiecare `<Factura>` (`ClientNume`/`ClientCIF`/`ClientAdresa`...),
  suficient pentru contabil.
- **Stoc + produse în SAGA**: owner vrea sincronizare, dar **fără urgență** — actualizare
  lunară de către contabil e acceptabilă. Vezi Faza 4 mai jos.

## Faza 4 — Export catalog produse pentru SAGA (nomenclator Articole) — IMPLEMENTATĂ 2026-09-21

Două căi construite; **calea CSV e cea confirmată prin import real**, XML rămas ca rezervă
neverificată.

### Calea CSV (confirmată, funcțională) — `saga-articole-csv.ts`
Nu prin ecranul „Diverse → Import date” (acolo e doar pt. Facturi/DBF), ci prin **Fișiere →
Articole → buton import din toolbar** — un ecran diferit, cu mapare manuală de coloane la
fiecare import (nu ceva ce fișierul controlează). Descoperiri din testare reală (3 runde,
2026-09-21):
- **Cu linie de antet** (`COD,COD_BARE,DENUMIRE,TIP,UM,P_TVA,PRET,PRET_CUTVA,GREUTATE`) —
  confirmat funcțional de owner după ce importul fără antet mersese deja. O încercare mai
  veche, când nu era clar dacă SAGA sare peste prima linie, părea să importe antetul ca
  articol fals; cu formatul final (virgulă, ghilimele pe text, nume de câmp exacte din
  dropdown-ul SAGA) nu s-a mai întâmplat.
- **Separator `,` (virgulă), NU `;`** — corectat după ce owner a confirmat cu un export
  real din SAGA (`cod,denumire,um,tva,den_tip,...`); prima versiune (separator `;`) a
  produs coloane greșit aliniate la mapare.
- **Câmpurile text (COD, COD_BARE, DENUMIRE, TIP, UM) între ghilimele `"..."`; câmpurile
  numerice (P_TVA, PRET, PRET_CUTVA, GREUTATE) fără ghilimele** — tot din exemplul real de
  export SAGA. Fără escapare RFC 4180 pt. ghilimele interne (SAGA nu recunoaște `""` ca
  ghilimea literală — un nume de produs cu ghilimele literale, ex. `Oglinda rotunda "Soare"`,
  a stricat parsarea rândului întreg prima dată); fix: ghilimelele se elimină din text
  înainte de a-l încadra în ghilimele, nu se mai pot ciocni.
- **Coloane, ordinea completă găsită în dropdown-ul de mapare al SAGA** (nu doar cele
  folosite prima dată — lipsa `UM` a decalat coloanele ulterioare cu o poziție):
  `COD, COD_BARE, DENUMIRE, TIP, UM, P_TVA, PRET, PRET_CUTVA, GREUTATE`.
- `UM="BUC"` (majuscule) — confirmat din exemplul de export real, nu `"buc"`.
- `TIP="Marfuri"` — confirmat prin re-export din SAGA (`den_tip`) după un import reușit,
  corectat din presupunerea inițială `"Marfa"`.
- Mapare-a coloanelor e manuală de fiecare dată când se importă (pasul „Setări” →
  „Import fișier" al ecranului) — nu e un cost al fișierului nostru, e cum funcționează
  acel ecran din SAGA.

### Calea XML (rezervă, neverificată) — `saga-articole-export.ts`
Schema `Articole/Linie` din manualul SAGA (`Cod`, `Denumire`, `Cod_NC`, `Cod_CPV`, `UM`,
`Tip`, `TVA`, `Pret`, `Pret_TVA`, `Cod_bare`, `Informatii`, `Guid_cod`) — **testată cu 0
articole importate** prin ecranul „Diverse → Import date" (posibil field `Tip` invalid,
posibil alt motiv — nomenclaturile nu se validează separat, deci n-a dat eroare explicită).
Păstrată în cod ca alternativă, dar nefolosită — calea CSV prin Fișiere → Articole
funcționează și e mai simplă de întreținut.

### Implementare
- `src/modules/invoice/saga-articole-csv.ts` — `renderSagaArticoleCsv()` (calea activă,
  confirmată) + `saga-articole-export.ts` — `renderSagaArticoleXml()` (rezervă).
- `src/api/admin/products/export/saga-articole/route.ts` — `GET ?format=csv|xml`
  (implicit CSV), citește catalogul curent (`query.graph` pe produse `published` cu SKU +
  preț RON + greutate), calculează Pret net din Pret_TVA brut folosind `INVOICE_VAT_RATE`.
- Widget `product-saga-export-widget.tsx` — două butoane pe lista de produse din Admin:
  „Descarcă catalog SAGA (CSV)" (principal) + „XML (rezervă)".
- Descărcare manuală, la cerere — nicio sincronizare automată/live (owner a confirmat
  frecvență lunară e ok, YAGNI).
- **Nu include stocul** — SAGA nu are un câmp de cantitate în Articole; stocul se
  deduce din documente de mișcare (NIR/facturi), nu dintr-un număr setat direct.

## Rollback
`ROLLBACK.md` secțiunea „Factură la finalul comenzii (task 08)" + `rollback/factura-comanda/`.

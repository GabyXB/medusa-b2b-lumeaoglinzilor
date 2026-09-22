# §56 — Footer lipit de baza ecranului + colecții goale ascunse din footer

Sesizare owner (din screenshot: pagina colecției "Featured", goală): fâșie albă/crem vizibilă
sub footer pe paginile scunde (ex. o colecție fără produse), plus link către o colecție goală
în footer care duce spre o pagină fără produse. Revert: `rollback/52-footer-sticky-bottom.md`.

## Ce s-a schimbat

**1. Footer lipit de baza ecranului (`src/app/[countryCode]/(main)/layout.tsx`)**

Fâșia albă/crem de sub footer apărea pe orice pagină al cărei conținut era mai scund decât
înălțimea ecranului (ex. o colecție goală, cu un singur rând „Niciun produs găsit"): footer-ul
nu era „lipit" de josul viewport-ului, așa că se vedea fundalul paginii (`--lamp-bg`, aceeași
culoare crem) sub el, până la marginea ferestrei. Fix: wrapper `min-h-screen flex flex-col` în
jurul header/conținut/footer, cu conținutul (`{props.children}`) pe `flex-1` — footer-ul rămâne
mereu la baza ecranului, indiferent cât de scurtă e pagina.

**2. Colecții goale ascunse din footer (`src/modules/layout/templates/footer/index.tsx`)**

Linkurile din secțiunea „COLECȚII" a footer-ului veneau direct din `listCollections()`, fără
niciun filtru — o colecție creată în Admin dar fără produse asociate (cazul „Featured" din
screenshot) apărea ca link viu, dar ducea spre o pagină goală. Fix: aceeași soluție folosită deja
de `home/components/featured-products/index.tsx` pentru omiterea colecțiilor goale de pe
homepage — `listCollections({ fields: "*products" })` + `filter(c => (c.products?.length ?? 0) > 0)`.

## Notă (răspuns la „e ceva de admin panel?")

Nu e un bug de backend — o colecție Medusa fără produse atribuite afișează corect „Niciun
produs găsit", nu e o eroare. Colecția „Featured" din screenshot e goală pentru că nu are
produse asociate în Admin (Products → Collections → Featured → Add products), sau pur și
simplu nu a fost populată încă. Fix-ul de mai sus (ascundere din footer cât timp e goală) e
independent de asta — dacă owner-ul adaugă produse în ea din Admin, va reapărea automat în
footer.

## Verificare

`npx tsc --noEmit` curat, `npx next lint` — doar cele 2 warning-uri preexistente nelegate.
Testare live (pagină de colecție goală + footer) — de verificat manual de owner.

---

# §57 — Export SAGA (task 08 Faza 2): descărcare XML per comandă

Owner a instalat SAGA C 3.0 (companie de test, CIF `49031514`, sediu Iași) și a validat
schema de import prin teste reale (istoric complet + XML de referință funcțional în
`tasks/08-generare-factura-comanda.md` §Faza 2). Această secțiune implementează exportul
XML pe baza schemei confirmate. Revert: `rollback/57-export-saga-xml.md`.

## Ce s-a adăugat (doar fișiere noi, Faza 1 neatinsă)

- `src/modules/invoice/judet-codes.ts` — tabel județ (nume) → mnemonic SAGA (`Iași` → `IS`,
  `București` → `B`, ...), 42 intrări, aceleași coduri ca `code` din
  `storefront/src/lib/data/romania-locations.ts` (surse separate, aplicații diferite).
- `src/modules/invoice/saga-export.ts` — funcție pură `renderSagaInvoiceXml()` +
  `sagaInvoiceFilename()`. Schema `Facturi/Factura/Antet/Detalii/Continut/Linie`,
  `encoding="Windows-1252"`, dată `DD.MM.YYYY`, județ ca mnemonic. Diacritice românești
  (ă/ș/ț — fără echivalent Windows-1252, spre deosebire de â/î care au) sunt convertite la
  litera simplă doar pe copia SAGA (PDF-ul către client rămâne needitat, cu diacritice
  complete via fontul DejaVu Sans existent).
- `src/api/admin/orders/[id]/invoice/saga-xml/route.ts` — `GET`, doar citește
  `Invoice`-ul existent al comenzii (nu generează, nu modifică nimic); re-citește comanda
  live doar pentru `billing_address` (județ/localitate/adresă structurate, spre deosebire
  de `billing_snapshot` care le are concatenate într-un array de linii text) și
  `items[].variant_sku` (Cod Produs — nu era în `lines_snapshot`). Restul sumelor
  (subtotal/TVA/total per linie) vin din `lines_snapshot`, deja înghețate la emitere.
- Widget `order-invoice-widget.tsx` — buton nou „Descarcă XML SAGA" lângă „Descarcă PDF".
- `.env`/`.env.template` — `INVOICE_ISSUER_JUDET_CODE` (implicit `B`) +
  `INVOICE_ISSUER_LOCALITATE` (implicit `Bucuresti`), câmpuri noi cerute de XML pe lângă
  `INVOICE_ISSUER_ADDRESS` existent (text liber, nu se poate extrage județul din el).

## Decizii (confirmate cu owner 2026-09-21)

- **TVA**: rămâne 100% pe `INVOICE_VAT_RATE` (`.env`, deja existent din Faza 1) — nicio
  logică nouă în export, doar citește `vat_rate`/`vat_amount` deja calculate pe `Invoice`.
- **Cod Produs**: `CodArticolClient` (corectat ulterior din `CodArticolFurnizor` — vezi mai
  jos, „Corecturi găsite prin testare reală") = `variant_sku` din linia comenzii.
- **Numerotare**: `FacturaNumar` = `invoice.formatted_number` (seria/numărul propriu, nu
  lăsat pe SAGA să numeroteze independent) — ține factura PDF trimisă clientului și
  înregistrarea din SAGA sincronizate pe același număr.

## Ce NU s-a făcut (scop redus deliberat, YAGNI)

Nu există rută de export pe interval de date (`?from=&to=`) cu arhivă ZIP — Faza 1 nu are
o bibliotecă de zip instalată, iar construirea manuală a formatului ZIP (CRC32, header-e)
nu se justifică înainte de a ști dacă owner-ul chiar are nevoie de export în masă (manualul
SAGA sugerează că rădăcina `<Facturi>` poate conține mai multe `<Factura>` într-un singur
fișier, dar asta n-a fost testat). Varianta actuală (un XML per comandă, descărcat din
widget) e suficientă pentru fluxul curent de testare și pentru import manual zilnic.

## Verificare

`npx tsc --noEmit` curat. Testat manual: `renderSagaInvoiceXml()` cu date conținând
diacritice + județ derivat dinamic din `judet-codes.ts` — ieșire corectă (verificat prin
`tsx`, fișier temporar șters după test). Import real în SAGA C — testat cu fișier
construit manual pe aceeași schemă (nu prin ruta nouă); ruta admin în sine nu a fost
încă testată live de owner (necesită o comandă reală cu factură existentă).

## Corecturi găsite prin testare reală (owner, 2026-09-21, după prima livrare)

Owner a testat rута live (comandă reală → buton → import în SAGA) și a găsit 3 discrepanțe
față de ce spunea doar documentația SAGA (motivul pentru care schema Facturi era etichetată
„confirmat prin import real" doar pentru varianta minimală de test, nu pentru cazul complet):
- `CodArticolFurnizor` → **`CodArticolClient`** — manualul complet (trimis de owner, cu toate
  cîmpurile Antet/Linie) e explicit: `CodArticolFurnizor` e pt. facturile de **intrare**,
  `CodArticolClient` pt. cele de **ieșire** (cazul nostru, mereu).
- Ordinea câmpurilor Antet: `Tara` → `Localitate` → `Judet` (nu `Tara` → `Judet` →
  `Localitate` cum aveam) — aliniat cu manualul complet.
- `FurnizorTara`/`ClientTara` = cod țară (`RO`), nu numele complet („Romania") — cu numele
  complet SAGA acceptă dar dă avertisment „Cod de țară invalid, se va prelua RO".
- Bug separat găsit la citire: linie goală (whitespace) în XML când un câmp opțional de linie
  (ex. `CodArticolClient` fără SKU) era gol — array-ul de tag-uri nu era `.filter(Boolean)`-uit
  înainte de join. Fix cosmetic, nu bloca importul.
- „Cont invalid" + tip „Nedefinit" pe liniile de produs — comportament normal SAGA (nu bug):
  apare când `CodArticolClient` nu are încă o asociere în nomenclatorul de articole; SAGA
  cere clasificare manuală o dată, apoi reține asocierea. Vezi §58 mai jos pentru reducerea
  acestui pas prin exportul de catalog.
- TVA 19% în loc de 21% pe o factură veche — **nu era bug**: `vat_rate` e înghețat pe
  `Invoice` la momentul emiterii (design Faza 1, intenționat), factura respectivă chiar
  fusese emisă când `INVOICE_VAT_RATE` era încă 19 în `.env`.

---

# §58 — Export catalog produse pentru SAGA (task 08 Faza 4)

Owner a decis scopul (2026-09-21): e-Factura ANAF rămâne complet în sarcina contabilului,
gestionată direct din SAGA C (funcție nativă, nu se construiește integrare SPV proprie);
clienții NU se importă separat în SAGA (vin deja din fiecare factură); dar owner vrea
catalogul de produse sincronizat cu SAGA, fără urgență — actualizare lunară e acceptabilă.
Detalii plan + decizii în `tasks/08-generare-factura-comanda.md` (Decizii scop + Faza 4).

## Ce s-a adăugat

- `src/modules/invoice/saga-articole-csv.ts` — `renderSagaArticoleCsv()` — **calea
  confirmată prin import real**. Nu prin ecranul „Diverse → Import date" (doar pt.
  Facturi/DBF), ci prin **Fișiere → Articole → buton import din toolbar**, cu mapare
  manuală de coloane la fiecare import. Fără linie de antet (SAGA importa antetul ca
  articol când exista un header) — doar rânduri de date, ordinea coloanelor găsită de
  owner direct în ecran (nu din documentație): `COD, COD_BARE, DENUMIRE, TIP, P_TVA,
  PRET, PRET_CUTVA, GREUTATE`, separator `;`.
- `src/modules/invoice/saga-articole-export.ts` — `renderSagaArticoleXml()` — **rezervă
  neverificată**, testată prin ecranul „Diverse → Import date" cu 0 articole importate
  (posibil `Tip` invalid; nomenclaturile nu se validează separat, deci fără eroare
  explicită). Păstrată în cod, dar nefolosită — calea CSV funcționează. `stripDiacritics`
  exportat din `saga-export.ts` și reutilizat în ambele fișiere (nu duplicat).
- `src/api/admin/products/export/saga-articole/route.ts` — `GET ?format=csv|xml`
  (implicit `csv`), read-only, citește catalogul curent (`query.graph` pe `product` +
  `variants`, doar produse `published` cu SKU și preț RON), calculează Pret (net) din
  Pret_TVA (brut) folosind `INVOICE_VAT_RATE`, include și greutatea variantei (Medusa)
  pt. coloana `GREUTATE`. **Nu include stocul** — vezi nota de mai jos.
- Widget `product-saga-export-widget.tsx` — două butoane pe lista de produse din Admin
  (`zone: product.list.before`): „Descarcă catalog SAGA (CSV)" (principal) + „XML
  (rezervă)" — descărcare manuală la cerere.

## Confirmat prin import real (owner, 2026-09-21)

Import reușit cu fișierul CSV de test (2 produse). Owner a generat apoi un export din SAGA
al articolelor importate, ceea ce a confirmat exact ce a ajuns în sistem:
`cod,denumire,um,tva,den_tip,stoc,grupa,pret_vanz,pret_v_tva,is_valuta,cod_bare,cod_fe,cod_cpv,plu`.
Observații din acest export real:
- `pret_vanz`/`pret_v_tva` corespund exact cu ce am trimis (SAGA a recalculat netul din
  brut cu mai multe zecimale, ex. `40.9752` din `49.58`/`1.21` — consistent).
- **`den_tip` a ieșit `"Marfuri"`, nu `"Marfa"`** cum trimisesem (presupunere greșită) —
  SAGA a mapat/căzut pe tipul implicit real. Corectat în cod la valoarea confirmată.
- `stoc` = `0.000` — confirmă că Articole nu setează stocul (cum era de așteptat).
- `cod_cpv`/`cod_fe`/`grupa` goale, fără eroare — confirmă că nu sunt de fapt obligatorii
  pt. import (cel puțin pe calea CSV/Fișiere → Articole).

## Corecturi ulterioare la testarea cu catalogul real (owner, 2026-09-21)

Testul cu 2 produse a mers, dar catalogul real (nume de produse cu ghilimele literale, ex.
`Oglinda rotunda "Soare" 80 cm`) a scos 3 probleme suplimentare:
- **Separator greșit** — fișierul folosea `;`, dar ecranul de import așteaptă `,` (virgulă);
  confirmat direct dintr-un export real generat de owner din SAGA (același format ca mai
  sus: `cod,denumire,um,...`).
- **Ghilimele neescapate au stricat parsarea** — un nume cu `"` literal, încadrat corect
  RFC 4180 (`"..."` cu `""` pt. ghilimeaua internă), a făcut SAGA să piardă urma limitei de
  câmp și să înghită tot restul rândului într-o singură coloană. SAGA nu recunoaște `""`
  ca ghilimea literală escapată. Fix: ghilimelele se elimină din text înainte de încadrare,
  nu se mai escapează.
- **Coloana `UM` lipsea complet** din prima versiune — nefiind în listă, decala toate
  coloanele următoare cu o poziție. Adăugată (`"BUC"`, majuscule, confirmat din export).

Format final: câmpuri text (`COD`, `COD_BARE`, `DENUMIRE`, `TIP`, `UM`) între ghilimele,
câmpuri numerice (`P_TVA`, `PRET`, `PRET_CUTVA`, `GREUTATE`) fără — exact convenția din
exportul real SAGA.

## Notă importantă: ce NU acoperă acest export

Cerința owner-ului era „SAGA actualizat cu stoc și produse". Catalogul (SKU/denumire/preț/
TVA) e acoperit de acest export. **Stocul curent (cantitatea) nu are un mecanism din partea
noastră** — SAGA construiește stocul din documente de mișcare reale (NIR la achiziție,
facturi la vânzare — acestea din urmă deja acoperite de §57), nu dintr-un „set stock la X"
periodic. Dacă owner-ul chiar vrea cantitatea curentă reflectată exact în SAGA, soluția
corectă e ca fiecare achiziție reală (de la furnizor) să fie introdusă acolo ca NIR — o
decizie de proces contabil, nu ceva ce un export din Medusa poate rezolva corect.

## Verificare

`npx tsc --noEmit` curat. `renderSagaArticoleCsv()`/`renderSagaArticoleXml()` testate
manual cu date conținând diacritice — ieșire corectă (via `tsx`, fișiere temporare șterse
după test). **Import real reușit** (calea CSV) — verificat de owner, inclusiv prin
re-exportul din SAGA al datelor importate (vezi secțiunea de mai sus).

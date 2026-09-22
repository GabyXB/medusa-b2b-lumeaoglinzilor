# Manual de utilizare — Panoul de administrare (Admin Panel)

Acest manual explică, pas cu pas, cum se folosește panoul de administrare al
magazinului. Este scris pentru persoana care gestionează zilnic magazinul, nu
pentru un programator. Documentează **doar** ce există și funcționează efectiv
în acest magazin — nu funcții generice pe care nu le folosim.

---

## 1. Autentificare și acces

### 1.1 Cum intri în panoul de administrare

1. Deschide browserul și accesează adresa panoului de administrare (adresa
   site-ului tău, urmată de `/app`). Exemplu: `https://numele-magazinului-tau.ro/app`.
2. Introdu adresa de email și parola contului tău de administrator.
3. Apasă butonul de autentificare.

[SCREENSHOT: pagina de login a admin panel-ului]

### 1.2 Am uitat parola

Panoul de administrare folosește procedura standard Medusa de resetare a
parolei, direct din pagina de login (link „Ai uitat parola?" sau echivalent).
Dacă acest link nu funcționează sau nu primești email-ul, contactează
developerul — parola unui utilizator admin poate fi resetată și direct din
baza de date/server.

> Notă: acest link de resetare este diferit de cel al clienților magazinului
> (aceia primesc un email separat, cu alt design, când își resetează parola
> de pe site). Cele două sisteme de login nu sunt legate între ele.

### 1.3 Roluri și permisiuni

Toți utilizatorii cu cont în panoul de administrare au **exact aceleași
drepturi** — nu există conturi „doar vizualizare" sau restricții pe secțiuni.
Oricine are un cont de admin poate vedea și modifica orice din acest manual.

Adaugi/elimini utilizatori admin din **Settings → Users (Utilizatori)**.

[SCREENSHOT: lista de utilizatori din Settings]

> Nu confunda acest lucru cu „angajații" unei companii B2B (vezi §6) — aceia
> sunt clienți ai magazinului, nu utilizatori ai panoului de administrare.

---

## 2. Prezentare generală a interfeței

În partea stângă a ecranului găsești meniul principal. Cele mai importante
secțiuni pentru activitatea zilnică:

| Secțiune din meniu | La ce folosește |
|---|---|
| **Orders** | Comenzile plasate de clienți — vezi §4 |
| **Products** | Catalogul de produse — vezi §3 |
| **Customers** | Clienți individuali (persoane fizice) |
| **Companies** | Conturile de firmă (B2B) — vezi §6 |
| **Quotes** | Cereri de ofertă de la clienți firmă — vezi §7 |
| **Approvals** | Comenzi ale firmelor care așteaptă aprobarea ta — vezi §6 |
| **Promotions** | Coduri de discount și promoții — vezi §8 |
| **Contact info** *(pagină custom)* | Datele de contact afișate pe site — vezi §9 |
| **Legal pages** *(pagină custom)* | Termeni, GDPR, cookie-uri — vezi §9 |
| **Settings** | Setări generale ale magazinului — vezi §10 |

[SCREENSHOT: meniul lateral complet]

### Hartă rapidă — „Vreau să fac X → mergi la Y"

- Vreau să adaug un produs nou → **Products → Create**
- Vreau să văd o comandă nouă → **Orders**
- Vreau să văd unde e coletul unei comenzi → deschide comanda, cardul de curier de pe pagina comenzii (§4.4)
- Vreau factura unei comenzi → deschide comanda, cardul „Factură" (§5)
- Vreau să aprob o comandă de la o firmă → **Approvals** (§6.3)
- Vreau să răspund la o cerere de ofertă → **Quotes** (§7)
- Vreau să schimb numărul de telefon afișat pe site → **Contact info** (§9.1)
- Vreau să modific textul din Termeni și Condiții → **Legal pages** (§9.2)
- Vreau un cod de discount nou → **Promotions** (§8)

---

## 3. Gestionarea produselor

### 3.1 Adăugare produs nou

1. Mergi la **Products → Create** (buton „Create" în colțul din dreapta sus).
2. Completează informațiile de bază: titlu, descriere, categorie/colecție.
3. Adaugă imagini pentru produs.
4. Configurează opțiunile produsului (de ex. mărime, culoare) dacă ai variante
   diferite ale aceluiași produs.
5. Pentru fiecare variantă, completează prețul și stocul.
6. Salvează produsul.

[SCREENSHOT: formularul de creare produs, pas cu pas]

#### Prețuri automate pe mai multe monede (RON / EUR / USD)

Magazinul are prețuri configurate în trei monede: RON, EUR și USD. În grila
de prețuri de la creare/editare variantă există un buton special (lângă
câmpurile de preț) care **calculează automat** prețurile în celelalte monede
pe baza cursului valutar curent, ca să nu fie nevoie să le calculezi manual.
Completează prețul într-o singură monedă, apasă butonul, apoi verifică/ajustează
valorile completate automat înainte de salvare.

[SCREENSHOT: butonul de preț automat din grila de prețuri]

### 3.2 Editare produs existent

1. Mergi la **Products**, caută/selectează produsul.
2. Apasă pe produs pentru a-l deschide.
3. Folosește meniul „..." (trei puncte) sau secțiunile paginii pentru a edita
   informațiile, imaginile, variantele sau prețurile.
4. Salvează modificările.

### 3.3 Ștergere / dezactivare produs

1. Deschide produsul din **Products**.
2. Din meniul „..." alege ștergerea, sau schimbă statusul produsului la
   „Draft"/inactiv dacă vrei doar să-l ascunzi temporar din magazin fără să-l
   ștergi definitiv.

> Recomandare: dacă produsul are deja comenzi asociate, e mai sigur să-l
> dezactivezi (Draft) decât să-l ștergi.

### 3.4 Categorii și colecții

- **Product categories** (din meniul Products sau Settings, după caz) —
  organizează produsele pe categorii pentru navigare pe site.
- **Collections** — grupează produse pentru pagini speciale (ex: „Reduceri
  de vară").

[SCREENSHOT: pagina de categorii]

### 3.5 Gestionarea stocului (inventory)

1. Deschide produsul → varianta dorită.
2. Ajustează cantitatea disponibilă în stoc.
3. Stocul se scade automat când se plasează o comandă.

[SCREENSHOT: câmpul de stoc al unei variante]

---

## 4. Gestionarea comenzilor

### 4.1 O comandă nouă

Comenzile noi apar în **Orders**, în ordine cronologică. O comandă conține:
datele clientului, produsele comandate, adresa de livrare, metoda de plată și
statusul curent.

[SCREENSHOT: lista de comenzi]

### 4.2 Statusurile unei comenzi

O comandă are trei tipuri de status, afișate separat:

- **Status comandă**: în general „completă" sau „anulată".
- **Status plată**: neplătit / plătit (plata se face manual — vezi §4.3, nu
  există procesator de plăți online conectat în acest magazin — comenzile se
  achită la livrare/ramburs sau prin altă metodă offline agreată cu clientul).
- **Status livrare (fulfillment)**: neexpediat / expediat / livrat.

> Comenzile clienților firmă (B2B) pot fi blocate înainte să ajungă în
> Orders, dacă firma respectivă necesită aprobare — vezi §6.3 și §7.

### 4.3 Plată

Acest magazin **nu are un procesator de plăți online** (card bancar) conectat
în acest moment — plata se înregistrează manual (de ex. ramburs la curier).
Nu există butoane de „capturare"/„rambursare" automată a unei plăți card în
acest admin panel. Dacă în viitor se adaugă un procesator de plăți, această
secțiune trebuie completată.

### 4.4 Livrare și curier (Colete Online)

Magazinul este conectat la serviciul **Colete Online**, care trimite coletul
prin curieri precum Fan Courier sau Poșta Română, în funcție de opțiunea
aleasă la crearea livrării.

1. Deschide comanda dorită din **Orders**.
2. Din secțiunea de livrare a comenzii, creează livrarea (fulfillment) —
   AWB-ul se generează automat în acel moment, nu trebuie introdus manual.
3. Pe pagina comenzii apare un card cu informațiile de curierat:

   - **Număr AWB** — poate fi copiat cu un click (iconița de copiere).
   - **Numele curierului**.
   - **Data estimată de ridicare** a coletului (afișată doar cât timp coletul
     nu a fost încă expediat).
   - **Status curent**, cu una din aceste etichete:
     - „**În pregătire**" — coletul e înregistrat, nu a plecat încă.
     - „**În tranzit**" — coletul e pe drum.
     - „**De verificat**" — sistemul a detectat automat, din textul primit de
       la curier, ceva care ar putea fi o problemă (ex. întârziere,
       destinatar negăsit). *Nu este neapărat o eroare confirmată* — verifică
       manual dacă e nevoie să intervii (să suni curierul sau clientul).
     - „**Livrat**" — coletul a ajuns la client.
   - **Istoricul complet** al evenimentelor de tracking, într-o listă
     extensibilă.

[SCREENSHOT: cardul de curierat de pe pagina unei comenzi, cu fiecare status posibil]

> Dacă nu apare niciun eveniment de tracking, cardul afișează un mesaj clar
> că nu s-a primit încă nimic de la Colete Online — nu e o eroare, verifică
> mai târziu.

Nu există un buton separat de anulare a livrării la Colete Online din admin —
dacă apare o problemă cu un colet deja creat, contactează curierul/Colete
Online direct.

### 4.5 Anulare comandă / retururi

Anularea unei comenzi se face din pagina comenzii, prin acțiunea de anulare
standard a Medusa. Nu există un flux special de retururi configurat pentru
acest magazin — dacă un client vrea să returneze un produs, se gestionează
manual (telefonic/email), în afara admin panel-ului.

---

## 5. Facturare

Facturarea în acest magazin este **automată**, nu manuală.

### 5.1 Generarea automată

Când o comandă este plasată de client, sistemul generează automat o factură
PDF, cu serie și număr secvențial, și o **trimite automat** clientului prin
email, atașată la confirmarea comenzii. În mod normal nu trebuie să faci
nimic pentru facturare.

### 5.2 Cardul „Factură" de pe pagina comenzii

Pe pagina fiecărei comenzi (în bara laterală) există un card „Factură":

- Dacă factura există deja, vezi: **seria și numărul** facturii, **data
  emiterii**, dacă a fost **trimisă pe email clientului** (da/nu), și un
  buton **„Descarcă PDF"**.
- Dacă o comandă (de obicei una mai veche) nu are încă factură, apare un
  buton **„Generează factură"** — apasă-l pentru a crea factura manual.

[SCREENSHOT: cardul Factură, ambele variante — cu factură existentă și cu butonul de generare]

Dacă apare o eroare la generare, vei vedea un mesaj de eroare pe ecran —
notează exact ce scrie și trimite-l developerului dacă nu se rezolvă la o a
doua încercare.

### 5.3 e-Factura / ANAF

**Acest magazin nu trimite automat facturile către ANAF (e-Factura).** Nu
există niciun status de transmitere ANAF vizibil în admin și nu trebuie să
cauți așa ceva aici.

Facturile generate de site trebuie **importate manual în programul de
contabilitate (SAGA)** de către contabil, care le depune apoi la ANAF prin
mijloacele lui obișnuite. Termenul legal de 5 zile lucrătoare pentru
transmiterea facturilor către ANAF este responsabilitatea contabilului, nu a
site-ului — asigură-te că facturile generate ajung la contabil la timp
(descarcă-le din cardul „Factură" descris mai sus și trimite-le-le, sau
oferă-i contabilului acces direct la admin panel dacă e cazul).

---

## 6. Clienți și conturi de firmă (B2B)

### 6.1 Cont normal vs. cont de firmă

- Un **client normal** (Customers) cumpără individual, ca orice client de
  magazin online.
- Un **cont de firmă** (Companies) reprezintă o companie care are unul sau
  mai mulți **angajați** (employees) — persoane care pot plasa comenzi în
  numele firmei, eventual cu reguli suplimentare (limită de cheltuieli,
  aprobări).

### 6.2 Gestionarea unei firme

Mergi la **Companies**. Pentru fiecare firmă din listă (meniul „..." de pe
rândul firmei) poți:

1. **Editează detalii** — datele companiei.
2. **Gestionează grupul de clienți** — asociază firma unui grup de clienți,
   ceea ce poate influența prețurile speciale pe care le vede firma
   respectivă.
3. **Setări de aprobare** — vezi §6.3 mai jos.
4. **Șterge** firma.

[SCREENSHOT: pagina Companies, lista de firme, meniul de acțiuni al unui rând]

#### Angajați (employees)

Din pagina unei firme poți adăuga/edita/șterge angajați. La adăugarea unui
angajat completezi: prenume, nume, email, telefon și o **limită de
cheltuieli** (opțional — dacă e setată, angajatul nu poate plasa o comandă ce
depășește această sumă).

Comutatorul **„Acces de administrator"** (`is_admin`) de pe fiecare angajat
înseamnă că acel angajat, atunci când se loghează pe site (nu în admin
panel!), poate el însuși să gestioneze detaliile firmei și pe ceilalți
angajați — practic e „administratorul firmei" din perspectiva clientului, nu
un utilizator al panoului tău de administrare. O firmă trebuie să aibă
mereu cel puțin un angajat cu acest acces.

[SCREENSHOT: formularul de adăugare angajat, cu comutatorul de administrator]

### 6.3 Aprobarea comenzilor unei firme

Din **Companies → (firma) → Setări de aprobare** există **două comutatoare
independente**, ambele dezactivate implicit:

1. **„Necesită aprobarea administratorului"** — fiecare comandă a angajaților
   acestei firme trebuie aprobată mai întâi de administratorul firmei (unul
   dintre angajați, vezi mai sus) — acest lucru se întâmplă pe site, nu în
   admin panel-ul tău.
2. **„Necesită aprobarea managerului de vânzări"** — fiecare comandă a
   acestei firme trebuie aprobată de **tine** (echipa magazinului), din
   pagina **Approvals**.

Poți activa niciunul, unul singur sau ambele comutatoare pentru o firmă. Dacă
ambele sunt dezactivate, comenzile firmei trec direct, fără aprobare.

[SCREENSHOT: drawer-ul de Setări de aprobare cu cele două comutatoare]

### 6.4 Pagina „Approvals" — aprobarea ta ca magazin

Dacă o firmă are activată aprobarea managerului de vânzări (§6.3, punctul 2),
comenzile ei în așteptare apar în **Approvals**:

1. Mergi la **Approvals**.
2. Pentru fiecare rând vezi: firma, data actualizării, statusul curent, și
   numărul de articole (click pe număr → vezi produsele, cantitățile și
   prețurile din acel coș).
3. Apasă **Aprobă** sau **Respinge**.
   - Ți se cere o confirmare, pentru că acțiunea **nu poate fi anulată**.
   - **Aprobă** → clientul poate finaliza comanda (dacă nu mai are și alte
     aprobări în așteptare).
   - **Respinge** → clientul rămâne blocat, nu poate finaliza acea comandă.

[SCREENSHOT: pagina Approvals cu un rând deschis (popover articole) și butoanele de acțiune]

---

## 7. Oferte personalizate (Quotes)

Clienții firmă pot cere o **ofertă personalizată** (preț negociat) în loc să
cumpere direct. Aceste cereri apar în **Quotes**.

Statusurile unei oferte:

- **„În așteptarea comerciantului"** — clientul a cerut oferta, așteaptă
  răspunsul tău.
- **„În așteptarea clientului"** — i-ai trimis o ofertă, așteaptă răspunsul
  clientului.
- **„Acceptată"** — clientul a acceptat oferta.
- **„Respinsă de client"** / **„Respinsă de comerciant"**.

### Pași pentru a răspunde la o ofertă

1. Deschide oferta din **Quotes**.
2. Editează cantitățile și prețurile din ofertă (pagina de „gestionare" a
   ofertei).
3. Apasă **„Trimite oferta"** pentru a o trimite clientului spre analiză.
4. Poți comunica cu clientul direct din secțiunea de mesaje a ofertei.
5. Dacă oferta nu convine, poți apăsa **„Respinge oferta"**.
6. Când clientul **acceptă** oferta, pe pagina ofertei apare un banner
   „Ofertă acceptată de client. Comanda este pregătită pentru procesare." cu
   un buton **„Vezi comanda"** — comanda se creează automat, nu trebuie să o
   creezi tu manual.

[SCREENSHOT: pagina unei oferte, cu editarea prețurilor și butonul „Trimite oferta"]
[SCREENSHOT: banner-ul de ofertă acceptată, cu butonul „Vezi comanda"]

---

## 8. Reduceri și promoții

Magazinul folosește funcția standard de **Promotions** din Medusa (nimic
personalizat aici).

### Creare cod de discount

1. Mergi la **Promotions → Create**.
2. Alege tipul: cod introdus de client la finalizarea comenzii, sau reducere
   automată.
3. Setează valoarea reducerii (procent sau sumă fixă) și condițiile
   (produse/categorii vizate, sumă minimă comandă, dată de expirare etc.).
4. Salvează promoția.

[SCREENSHOT: formularul de creare promoție]

---

## 9. Conținutul site-ului (pagini custom)

Aceste două pagini din meniu sunt specifice acestui proiect — nu există în
Medusa standard — și controlează text afișat pe site, nu date de comenzi.

### 9.1 Contact info

Mergi la **Contact info**. Poți edita: telefon, email, adresă, link Google
Maps, linkuri Facebook/Instagram, program de lucru (română + engleză), un
text introductiv (română + engleză), și un comutator „publicat" (dacă e
oprit, informațiile nu apar pe site). Apasă **Salvează** după modificări.

[SCREENSHOT: pagina Contact info completată]

### 9.2 Legal pages

Mergi la **Legal pages**. Aici editezi trei pagini: **Termeni și Condiții**,
**Politica de confidențialitate (GDPR)** și **Politică de cookie-uri**,
fiecare cu titlu și conținut separat în română și engleză, plus un comutator
de publicare. Apasă **Salvează** după modificări.

[SCREENSHOT: pagina Legal pages, un editor de pagină]

---

## 10. Setări generale

### 10.1 Ce poți modifica singur, din Settings

- **Regions** — regiunile de vânzare (ex. România) și monedele asociate.
- **Locations & Shipping** — locațiile de unde se expediază și metodele de
  livrare disponibile (poți activa/dezactiva metode de livrare, ajusta
  zonele și tarifele afișate clientului).
- **Tax Regions** — cotele de TVA pe regiune.
- **Users** — utilizatorii cu acces la acest panou de administrare (§1.3).
- **Product categories/types** — organizarea catalogului.
- **Store details** — numele magazinului, moneda implicită etc.

[SCREENSHOT: meniul Settings complet]

### 10.2 Ce NU trebuie atins fără developer

Următoarele **nu sunt vizibile/editabile din admin panel** — sunt configurate
direct pe server, de developer:

- Datele de conectare la orice serviciu extern (Colete Online, email, stocare
  fișiere/imagini, baza de date).
- Cursul valutar folosit pentru prețuri automate (§3.1) — vine automat de la
  o sursă externă (BNR), nu se setează manual.
- Orice adăugare a unui procesator de plăți online (card bancar) — necesită
  dezvoltare de cod, nu doar o setare din admin.

Dacă întâmpini o problemă legată de aceste zone, contactează developerul —
nu există un buton în admin panel care să le rezolve.

---

## 11. Întrebări frecvente / probleme comune

**O comandă nu apare deloc în Orders.**
Verifică dacă firma clientului are activată o aprobare (§6.3) — comanda ar
putea fi blocată în așteptare la client (aprobarea internă a firmei) sau la
tine, în **Approvals** (§6.4).

**Un client de firmă spune că nu poate finaliza comanda.**
Cel mai probabil comanda depășește limita de cheltuieli setată pentru acel
angajat (§6.2), sau așteaptă o aprobare (§6.3/§6.4).

**Nu apare card cu status de curier pe o comandă.**
Verifică dacă livrarea (fulfillment) a fost creată deja pentru acea comandă
și dacă a fost aleasă opțiunea Colete Online — cardul apare doar după
crearea livrării prin acest curier.

**Statusul curierului arată „De verificat".**
Nu e neapărat o eroare — sistemul marchează astfel orice mesaj din partea
curierului care conține cuvinte ce ar putea indica o problemă. Verifică
manual istoricul evenimentelor din card și, dacă e cazul, sună curierul.

**O comandă nu are factură / factura lipsește.**
Deschide comanda și verifică cardul „Factură" — dacă nu există, apasă
„Generează factură". Dacă apare eroare, notează mesajul exact și contactează
developerul.

**Contabilul întreabă de facturile pentru ANAF.**
Amintește-i că facturile se generează automat pe site (descărcabile din
cardul „Factură" al fiecărei comenzi) și că depunerea la ANAF (e-Factura) se
face de el, din SAGA — site-ul nu trimite nimic automat la ANAF (§5.3).

**Am uitat parola de admin.**
Folosește linkul de resetare de pe pagina de login (§1.2); dacă nu
funcționează, contactează developerul.

**Vreau să schimb un preț și să văd automat prețul în alte monede.**
Folosește butonul de preț automat din grila de prețuri a produsului (§3.1) —
nu calcula manual cursul valutar.

---

*Acest manual descrie doar funcțiile personalizate și cele standard Medusa
folosite efectiv în acest magazin, la data redactării. Dacă se adaugă funcții
noi (ex. un procesator de plăți online), acest document trebuie actualizat.*

> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Faza 4 (Legal & GDPR) din `planificare.md` §4. Legătură: §13 Incident Response
> (`08-buguri-incident-testare.md`), §2 (`01-model-amenintare-principii.md`).

# 12. Notificarea unei breșe de securitate a datelor (GDPR art. 33–34)

> **DRAFT + template de la Claude.** De adaptat cu datele reale ale societății.
> Obiectiv P0: să existe procedura **înainte** de incident, nu în timpul lui.

## 1. Când se notifică

| Situație | Obligație |
|---|---|
| Breșă care duce la un **risc** pentru drepturile persoanelor | Notificare **ANSPDCP în max. 72 h** de la momentul luării la cunoștință (art. 33) |
| Breșă care duce la un **risc ridicat** | În plus, **informarea persoanelor vizate** fără întârziere nejustificată (art. 34) |
| Breșă **improbabil** să genereze risc | Nu se notifică ANSPDCP, dar **se consemnează intern** (registru breșe) |

„Luare la cunoștință" = momentul în care operatorul are un grad rezonabil de certitudine
că s-a produs un incident de securitate care a afectat date personale.

Exemple în contextul acestui proiect: acces neautorizat la Postgres / dump de bază de
date, compromiterea contului de Admin, ransomware pe PC-ul de hosting, expunerea unui
`.env`, IDOR exploatat care a permis citirea comenzilor altor clienți, laptop/telefon
cu acces la Admin furat.

## 2. Procedura internă (primele 72 h)

| Interval | Acțiune | Responsabil |
|---|---|---|
| 0–1 h | **Conține** breșa: izolează serverul, revocă sesiuni/token-uri, schimbă parolele și secretele (JWT/COOKIE/DB), taie accesul compromis | `[DE COMPLETAT — nume]` |
| 1–4 h | **Evaluează**: ce date, câte persoane, ce categorii, ce risc. Pornește un jurnal cu ora fiecărei constatări | `[DE COMPLETAT]` |
| 4–24 h | Notifică juristul/DPO; decide dacă se raportează la ANSPDCP; pregătește formularul | `[DE COMPLETAT]` |
| < 72 h | **Trimite notificarea la ANSPDCP** dacă există risc | `[DE COMPLETAT]` |
| < 72 h | Dacă risc ridicat: **informează persoanele vizate** (email + anunț pe site) | `[DE COMPLETAT]` |
| După | Post-mortem scris, măsuri corective, actualizare registru breșe | `[DE COMPLETAT]` |

Dacă nu se poate furniza toată informația în 72 h, se trimite o notificare **parțială**
și se completează ulterior, în etape (art. 33(4)).

## 3. Date de contact (de completat înainte de go-live)

| Rol | Contact |
|---|---|
| ANSPDCP | B-dul G-ral. Gheorghe Magheru 28–30, sector 1, București; `anspdcp@dataprotection.ro`; formular online pe `dataprotection.ro`; tel. +40 318 059 211 / 212 |
| Responsabil intern incident | `[DE COMPLETAT — nume, telefon, email]` |
| Jurist / DPO | `[DE COMPLETAT]` |
| Furnizor hosting/IT | `[DE COMPLETAT]` |
| Cloudflare (abuse / suport) | `[DE COMPLETAT — plan și canal de suport]` |
| Procesator plăți | `[DE COMPLETAT]` |
| Asigurător cyber (dacă există) | `[DE COMPLETAT]` |

## 4. Registrul intern de breșe

Se consemnează **orice** breșă, chiar și cele nenotificate. Un rând per incident:

| Câmp | Conținut |
|---|---|
| ID / dată | |
| Descriere incident | |
| Momentul producerii / al detectării | |
| Categorii și număr aproximativ de persoane vizate | |
| Categorii și volum de date | |
| Consecințe probabile | |
| Măsuri luate (conținere, remediere, atenuare) | |
| Notificat ANSPDCP? (da/nu + dată + număr înregistrare) | |
| Notificate persoanele vizate? (da/nu + dată + metodă) | |
| Justificare dacă NU s-a notificat | |
| Lecții / măsuri corective | |

---

## 5. TEMPLATE — Notificare către ANSPDCP

> Se completează și se trimite prin formularul oficial de pe `dataprotection.ro`.
> Câmpurile urmează structura cerută de art. 33(3).

**Operator de date**
- Denumire: `[DE COMPLETAT] S.R.L.`
- CUI / Nr. Reg. Com.: `[DE COMPLETAT]`
- Sediu: `[DE COMPLETAT]`
- Persoană de contact pentru această notificare: `[nume, funcție, telefon, email]`
- DPO (dacă există): `[nume, email]`

**1. Natura breșei**
`[Descriere: ce s-a întâmplat, cum a fost descoperită, dacă este confidențialitate /
integritate / disponibilitate. Ex.: „Acces neautorizat la baza de date de producție
prin ... ", „Cont de administrator compromis prin phishing", „Ransomware pe serverul
de găzduire".]`

**2. Momentul și durata**
- Breșa s-a produs (estimativ) la: `[dată/oră]`
- Breșa a fost detectată la: `[dată/oră]`
- Notificarea se face în interval de: `[X ore]` de la luarea la cunoștință
- `[Dacă > 72 h: motivul întârzierii]`

**3. Categoriile și numărul aproximativ de persoane vizate**
`[Ex.: „aproximativ N clienți persoane fizice și reprezentanți ai M firme"]`

**4. Categoriile și volumul aproximativ de înregistrări de date**
`[Ex.: nume, email, telefon, adrese de livrare și facturare, istoric comenzi. NU
au fost expuse date de card (procesate exclusiv de procesatorul de plăți). Parolele
sunt stocate ca hash scrypt.]`

**5. Consecințele probabile ale breșei**
`[Ex.: risc de phishing țintit, fraudă de identitate limitată, spam. Risc scăzut/
ridicat și de ce.]`

**6. Măsurile luate sau propuse**
- Conținere: `[izolare server, revocare sesiuni, rotație secrete JWT/COOKIE/DB, resetare parole]`
- Remediere: `[patch vulnerabilitate, restaurare din backup curat, întărire acces Admin]`
- Atenuare pentru persoanele vizate: `[recomandare schimbare parolă, avertizare phishing]`
- Măsuri pe termen lung: `[MFA obligatoriu, monitorizare, audit]`

**7. Informarea persoanelor vizate**
- `[S-a făcut / se va face / nu este necesară]` — metodă: `[email + anunț pe site]`
- Data: `[...]`

**8. Alte informații**
`[Notificări către alte autorități, plângeri penale, implicarea unui furnizor etc.]`

---

## 6. TEMPLATE — Informarea persoanelor vizate (email + anunț site)

> Limbaj clar, fără jargon. Art. 34(2).

**Subiect:** Informare importantă privind securitatea datelor tale

Stimată clientă / Stimate client,

Te informăm că, la data de `[dată]`, am identificat un incident de securitate care
a afectat o parte din datele personale pe care le prelucrăm. Am luat imediat măsuri
pentru a limita efectele și am notificat Autoritatea Națională de Supraveghere a
Prelucrării Datelor cu Caracter Personal.

**Ce date au fost afectate:** `[listă concretă]`.
**Ce date NU au fost afectate:** `[ex.: datele cardului bancar, care nu sunt stocate
de noi; parola ta, stocată doar sub formă criptată]`.

**Ce am făcut:** `[conținere, remediere]`.

**Ce îți recomandăm să faci:**
- `[schimbă-ți parola aici: link]`
- fii atent(ă) la e-mailuri sau apeluri suspecte care îți cer date personale;
- `[alte recomandări specifice]`.

Pentru orice întrebare ne poți scrie la `[email GDPR]`.

Regretăm situația și îți mulțumim pentru înțelegere.
`[Denumire societate]`

---

## 7. De făcut (owner)

- [ ] Completează contactele de la §3 și responsabilii de la §2.
- [ ] Salvează o copie a acestui document **offline** (accesibilă dacă serverul e criptat de ransomware).
- [ ] Testează procedura la un exercițiu „pe hârtie" o dată pe an.
- [ ] Verifică formularul actual de pe `dataprotection.ro` (structura se poate schimba).

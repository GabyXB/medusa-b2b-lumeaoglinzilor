> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Faza 4 (Legal & GDPR) din `planificare.md` §4. Referință: §2 (`01-model-amenintare-principii.md`).

# 11. Registrul activităților de prelucrare (GDPR art. 30)

> **DRAFT de la Claude — de completat și validat de owner (eventual DPO/jurist).**
> Câmpurile `[DE COMPLETAT]` cer date reale despre societate și furnizori.
> Obligatoriu ca document intern **înainte de go-live** (P0). Nu se publică; se
> prezintă la cerere ANSPDCP.

## 0. Operatorul

| Câmp | Valoare |
|---|---|
| Denumire | `[DE COMPLETAT] S.R.L.` |
| Sediu | `[DE COMPLETAT — adresă completă]` |
| CUI / Nr. Reg. Com. | `[DE COMPLETAT]` |
| Reprezentant legal | `[DE COMPLETAT]` |
| Responsabil protecția datelor (DPO) | `[DE COMPLETAT — nume + email, sau „nu este cazul, sub pragul art. 37"]` |
| Email contact date personale | `[DE COMPLETAT — ex. gdpr@domeniu.ro]` |

## 1. Activități de prelucrare

Pentru fiecare: **scop · categorii persoane · categorii date · temei legal (art. 6) ·
destinatari · transfer extra-UE · termen de stocare · măsuri de securitate**.

### 1.1 Procesarea și livrarea comenzilor

| Aspect | Detaliu |
|---|---|
| Scop | Preluare comandă, procesare plată, livrare, facturare, suport, retururi |
| Persoane vizate | Clienți persoane fizice; reprezentanți/angajați ai clienților persoane juridice (B2B) |
| Categorii de date | Nume, prenume, email, telefon, adresă livrare + facturare, localitate, județ, cod poștal; pentru firme: denumire, CUI, nr. reg. com., limită de cheltuială; conținut comandă, valoare, istoric |
| Temei legal | Art. 6(1)(b) — executarea contractului (client PF); Art. 6(1)(f) interes legitim pentru datele reprezentanților unei firme |
| Destinatari | Firmă de curierat (`[DE COMPLETAT — Colete Online / alt curier]`), procesator de plăți (`[DE COMPLETAT — PayU / alt PSP]`), furnizor facturare / e-Factura ANAF, contabil, furnizor hosting/IT |
| Transfer extra-UE | `[DE COMPLETAT — nu / da + garanții]` |
| Termen de stocare | Facturi și date aferente: **10 ani** (Legea contabilității 82/1991 + Codul fiscal). Restul datelor de comandă: 10 ani pentru trasabilitate fiscală / litigii |
| Securitate | Conexiuni TLS, acces restricționat la Admin (Cloudflare Access / VPN), Postgres pe `127.0.0.1` + parolă, backup criptat |

### 1.2 Contul de client (înregistrare, autentificare)

| Aspect | Detaliu |
|---|---|
| Scop | Creare și administrare cont, autentificare, istoric comenzi, adrese salvate, aprobări B2B |
| Persoane vizate | Vizitatori care își creează cont; angajați ai firmelor client |
| Categorii de date | Email, nume, prenume, telefon, hash parolă (scrypt), preferință limbă, apartenență la firmă, rol (admin firmă / angajat), limită de cheltuială |
| Temei legal | Art. 6(1)(b) — executarea contractului / măsuri precontractuale |
| Destinatari | Furnizor hosting/IT; furnizor autentificare Google (doar dacă clientul alege „Login cu Google") |
| Transfer extra-UE | Google LLC (SUA) — doar la login social, pe bază de Data Privacy Framework / SCC. `[DE CONFIRMAT]` |
| Termen de stocare | Până la ștergerea contului la cererea clientului, apoi max. 30 de zile în backup; conturi inactive `[DE COMPLETAT — ex. anonimizate după 3 ani]` |
| Securitate | Hash scrypt (nu parole în clar), cookie sesiune `httpOnly`, rate-limiting la login (Cloudflare) |

### 1.3 Facturare și obligații contabile/fiscale

| Aspect | Detaliu |
|---|---|
| Scop | Emitere factură, raportare e-Factura (ANAF), evidență contabilă |
| Persoane vizate | Clienți (PF și reprezentanți PJ) |
| Categorii de date | Nume/denumire, adresă/sediu, CUI/CNP `[DE CONFIRMAT dacă se colectează CNP]`, conținut și valoare factură |
| Temei legal | Art. 6(1)(c) — obligație legală |
| Destinatari | ANAF (e-Factura), contabil, furnizor soft facturare `[DE COMPLETAT]` |
| Transfer extra-UE | Nu |
| Termen de stocare | **10 ani** de la încheierea exercițiului financiar |
| Securitate | PDF factură stocat pe disc cu acces restricționat + backup criptat |

### 1.4 Comunicări de marketing (newsletter) — *dacă se activează*

| Aspect | Detaliu |
|---|---|
| Scop | Trimitere newsletter / oferte |
| Persoane vizate | Abonați care și-au dat consimțământul |
| Categorii de date | Email, eventual nume, preferințe |
| Temei legal | Art. 6(1)(a) — consimțământ (revocabil oricând) |
| Destinatari | Furnizor email `[DE COMPLETAT — SMTP / ESP]` |
| Transfer extra-UE | `[DE COMPLETAT în funcție de furnizor]` |
| Termen de stocare | Până la retragerea consimțământului / dezabonare |
| Securitate | Link de dezabonare în fiecare mesaj, evidența momentului consimțământului |
| Stare | **Momentan neactivat** — niciun script/flux de marketing nu rulează (vezi politica de cookie-uri §2.3) |

### 1.5 Email-uri tranzacționale (confirmare comandă, resetare parolă, verificare email)

| Aspect | Detaliu |
|---|---|
| Scop | Notificări legate strict de cont și comenzi |
| Temei legal | Art. 6(1)(b) — executarea contractului |
| Destinatari | Furnizor SMTP `[DE COMPLETAT]` |
| Termen de stocare | Logurile de trimitere: `[DE COMPLETAT — ex. 90 zile]` |

### 1.6 Securitatea site-ului, prevenirea fraudei, loguri tehnice

| Aspect | Detaliu |
|---|---|
| Scop | Detectarea abuzului, brute-force, fraudă la plată, depanare |
| Categorii de date | Adresă IP, user-agent, momente de acces, evenimente de autentificare, `cache_id` |
| Temei legal | Art. 6(1)(f) — interes legitim (securitatea rețelei și a informației) |
| Destinatari | Cloudflare (WAF / proxy), furnizor hosting/IT |
| Transfer extra-UE | Cloudflare Inc. (SUA) — SCC / Data Privacy Framework |
| Termen de stocare | Loguri aplicație `[DE COMPLETAT — ex. 90 zile]`; loguri Cloudflare conform politicii Cloudflare |

### 1.7 Analiză trafic (Umami, self-hosted)

| Aspect | Detaliu |
|---|---|
| Scop | Statistici agregate de utilizare a site-ului |
| Categorii de date | Date agregate: pagini vizitate, sursă, țară, tip dispozitiv. **Fără cookie-uri de tracking**, respectă „Do Not Track" |
| Temei legal | Art. 6(1)(a) — consimțământ (categoria „analiză" din bannerul de cookie-uri) |
| Destinatari | Niciunul — instanță Umami găzduită de operator |
| Transfer extra-UE | Nu |
| Termen de stocare | `[DE COMPLETAT — retenția configurată în Umami]` |

### 1.8 Formular de contact — *dacă există*

| Aspect | Detaliu |
|---|---|
| Scop | Răspuns la solicitări |
| Temei legal | Art. 6(1)(f) — interes legitim / Art. 6(1)(b) măsuri precontractuale |
| Termen de stocare | `[DE COMPLETAT — ex. 1 an de la ultima corespondență]` |

## 2. Drepturile persoanelor vizate — proceduri interne

| Drept | Cum se execută tehnic |
|---|---|
| Acces / portabilitate | Export din Admin + query Postgres pe `customer`, `order`, `company`, `employee` după email |
| Rectificare | Clientul din contul propriu sau operatorul din Admin |
| Ștergere („dreptul de a fi uitat") | Ștergere cont din Admin; **excepție**: facturile se păstrează 10 ani (obligație legală) — se anonimizează restul |
| Restricționare / opoziție | Marcare cont, oprire comunicări marketing |
| Retragere consimțământ | Marketing: link dezabonare; cookie-uri: pagina `/cookie-settings` |

Termen de răspuns: **max. 30 de zile** de la cerere (art. 12 GDPR).

## 3. De făcut (owner)

- [ ] Completează toate câmpurile `[DE COMPLETAT]`.
- [ ] Semnează DPA (acord de prelucrare) cu fiecare sub-împuternicit — vezi `13-sub-imputerniciti.md`.
- [ ] Confirmă dacă se colectează CNP la facturare (impact asupra 1.3).
- [ ] Stabilește retenția logurilor (aplicație, SMTP, Umami).
- [ ] Verifică pragul art. 37 pentru obligativitatea DPO.
- [ ] Actualizează textul paginii GDPR din Admin ca să corespundă acestui registru.

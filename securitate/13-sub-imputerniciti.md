> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Faza 4 (Legal & GDPR) din `planificare.md` §4. Legătură: §11 Registrul prelucrărilor,
> §2 (`01-model-amenintare-principii.md`).

# 13. Lista sub-împuterniciților (persoane împuternicite — GDPR art. 28)

> **DRAFT de la Claude — owner completează numele reale, țara de procesare și link-ul DPA.**
> Un sub-împuternicit = orice terț care prelucrează date personale **în numele** operatorului.
> Pentru fiecare este nevoie de: **contract de prelucrare (DPA)** + **garanții de transfer**
> dacă procesarea e în afara UE/SEE. Lista sintetică se include și în politica de
> confidențialitate publică (secțiunea „Destinatarii datelor").

## 1. Tabel sub-împuterniciți

| # | Furnizor | Serviciu | Categorii de date transferate | Locație procesare | Temei transfer extra-UE | DPA | Stare |
|---|---|---|---|---|---|---|---|
| 1 | `[DE COMPLETAT — nume furnizor SMTP / ESP]` | Trimitere email tranzacțional (confirmare comandă, resetare parolă, verificare email) | Email, nume, număr comandă, conținut mesaj | `[DE COMPLETAT]` | `[UE = nu e cazul / SUA = SCC/DPF]` | `[link/ref DPA]` | ⬜ de semnat |
| 2 | Colete Online `[DE CONFIRMAT denumirea juridică]` | Curierat / generare AWB | Nume, telefon, adresă livrare, valoare ramburs | România (UE) | Nu e cazul | `[link/ref DPA]` | ⬜ de semnat |
| 3 | Cloudflare, Inc. | Proxy / WAF / DNS / (opțional) Access pentru Admin | Adresă IP, user-agent, metadate cereri HTTP | SUA (edge global) | SCC + Data Privacy Framework | `cloudflare.com/cloudflare-customer-dpa/` | ⬜ de acceptat |
| 4 | `[DE COMPLETAT — PayU / Netopia / Stripe / EuPlătesc]` | Procesare plăți card | Nume, email, sumă, referință comandă. **Datele cardului merg direct la procesator, nu trec prin serverul operatorului** | `[DE COMPLETAT]` | `[DE COMPLETAT]` | `[link/ref DPA]` | ⬜ viitor (task plăți) |
| 5 | Google Ireland Ltd. / Google LLC | Autentificare „Login cu Google" (OAuth) — **doar** pentru clienții care aleg această opțiune | Email, nume, ID Google | Irlanda (UE) + SUA | Adequacy (Irlanda) / DPF (SUA) | `business.safety.google/adsprocessorterms/` | 🟡 activ (task 10) |
| 6 | `[DE COMPLETAT — furnizor găzduire / colocare / ISP, dacă serverul nu e 100% on-prem]` | Infrastructură de găzduire | Toate datele din baza de date (ca gazdă a serverului) | `[DE COMPLETAT]` | `[DE COMPLETAT]` | `[link/ref DPA]` | ⬜ de clarificat |
| 7 | `[DE COMPLETAT — contabil / firmă de contabilitate]` | Contabilitate, raportări fiscale | Facturi, date de facturare client | România (UE) | Nu e cazul | Contract de prestări servicii + clauze GDPR | ⬜ de verificat |
| 8 | ANAF (e-Factura) | Raportare fiscală obligatorie | Date factură | România | Nu e cazul | **Nu e sub-împuternicit** — este autoritate publică destinatară; prelucrare pe temei legal | n/a |
| 9 | `[DE COMPLETAT — furnizor S3 / stocare fișiere, dacă se folosește în loc de disc local]` | Stocare PDF facturi / imagini | Facturi PDF (PII + financiar) | `[DE COMPLETAT]` | `[DE COMPLETAT]` | `[link/ref DPA]` | ⬜ dacă e cazul |

Note:
- Umami este **self-hosted** de operator → nu este sub-împuternicit terț.
- Redis și Postgres rulează local (Docker pe serverul operatorului) → nu sunt sub-împuterniciți.

## 2. Cerințe pentru fiecare sub-împuternicit (art. 28)

- [ ] Contract scris (DPA) care impune: prelucrare doar pe instrucțiunile operatorului,
      confidențialitate, măsuri de securitate, notificarea breșelor, ștergere/returnare
      la final, audit, aprobarea sub-sub-împuterniciților.
- [ ] Garanții pentru transferul extra-UE (SCC / decizie de adecvare / DPF) unde e cazul.
- [ ] Evaluarea măsurilor de securitate ale furnizorului (certificări ISO 27001 / SOC 2 dacă există).

## 3. Text pentru politica de confidențialitate (secțiunea „Destinatarii datelor")

> De inserat/actualizat în pagina GDPR din Admin (handle `gdpr`), §4.

„Pentru a putea procesa comenzile și a ne îndeplini obligațiile legale, transmitem
date către următoarele categorii de destinatari: firma de curierat pentru livrare;
procesatorul de plăți pentru încasarea contravalorii comenzii; furnizorul serviciului
de email pentru notificări; ANAF pentru raportarea electronică a facturilor; contabilul
societății; furnizorul de infrastructură și servicii IT; iar dacă alegi autentificarea
cu Google, furnizorul acestui serviciu. Toți partenerii care prelucrează date în numele
nostru o fac pe baza unor contracte care asigură protecția datelor. Lista detaliată a
sub-împuterniciților este disponibilă la cerere, la adresa `[email GDPR]`."

## 4. De făcut (owner)

- [ ] Completează toate câmpurile `[DE COMPLETAT]` / `[DE CONFIRMAT]`.
- [ ] Descarcă și semnează/acceptă DPA-ul fiecărui furnizor activ (SMTP, Colete Online, Cloudflare, Google).
- [ ] Reia lista la integrarea procesatorului de plăți și la orice furnizor nou.
- [ ] Actualizează §4 din pagina GDPR (Admin) cu textul de la §3.
- [ ] Sincronizează cu `11-registru-prelucrari-gdpr.md` (coloana „Destinatari").

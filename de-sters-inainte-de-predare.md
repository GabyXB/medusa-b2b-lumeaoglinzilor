# De șters / curățat înainte de predarea proiectului

Document de audit. `TRANSFER.md` (scris separat) e pentru **noul owner**, ce
trebuie să știe despre infra. Documentul ăsta e pentru **tine, acum**,
înainte să predai: ce rămâne expus dacă predai repo-ul exact cum e azi.

**Status: decis punct cu punct cu owner-ul, 2026-09-22** (vezi
`documentatie/39-curatare-inainte-de-predare.md` pt. detalii de execuție).

**Actualizare ulterioară:** owner a cerut apoi ștergerea completă a
folderului `rollback/` (toate cele 60+ intrări istorice, inclusiv
backup-urile create azi pentru §4/§5/§7 de mai jos). Trimiterile la
`rollback/62-curatare-predare/...` din secțiunile de mai jos sunt acum
**dead links** — inclusiv `localitati-master/`, care fusese mutat acolo ca
backup la §7 și acum e șters definitiv, nu doar scos din repo. Vezi
`documentatie/39` §66 și CLAUDE.md (regula de rollback a fost scoasă).

Repo-ul nu are `.git` — nu există istoric ascuns de curățat, dar din același
motiv fiecare backup manual din `rollback/` e un fișier plat, citibil de
oricine primește folderul, nu o revizie îngropată.

## 1. CRITIC — secrete live, în clar, în backup-uri vechi din `rollback/`

**Status: owner curăță manual.** Neexecutat de aici.

Fiecare `backend/.env` a fost copiat înainte de editare, de multe ori, de-a
lungul proiectului (regula din CLAUDE.md). Asta înseamnă că secretele
**curente, încă active în producție**, apar în clar în mai multe fișiere
vechi:

| Fișier | Ce expune |
|---|---|
| `rollback/61-desecurizare-transfer/backend.env.before` | `JWT_SECRET`, `COOKIE_SECRET` (**identice cu cele active acum** în `backend/.env` — nu au fost rotite, doar parolele DB/Redis au fost scoase), plus parola VECHE Postgres/Redis |
| `rollback/60-eliminare-analytics/backend.env.bak` | idem + `SMTP_PASS`, `GOOGLE_CLIENT_SECRET`, `TELEGRAM_BOT_TOKEN`, `COLETE_ONLINE_CLIENT_SECRET` |
| `rollback/58-eliminare-payu/backend.env.bak` | idem + credențiale sandbox PayU |
| `rollback/53-export-saga-xml/backend.env.bak` | idem |
| `rollback/postgres-redis-expunere-fix/backend.env.bak` | idem |
| `rollback/36-cors-cleanup-prod/env.backend.before` | idem |
| `rollback/sec-b1-secrets/.env.bak` | `JWT_SECRET`/`COOKIE_SECRET` vechi (era `supersecret` — bug B1, deja fixat în cod, dar valoarea insecure rămâne vizibilă în istoric) |
| `rollback/task-10-google-auth/backend.env.bak` | idem |

**Recomandare, în ordinea asta:**
1. **Rotește TOATE secretele active** înainte de predare, cu
   `scripts/generate-secrets.sh` (nu scrie nimic în fișiere, doar afișează —
   copiezi manual în `.env`): `JWT_SECRET`, `COOKIE_SECRET`, parola Postgres,
   parola Redis. Pentru cele de la terți, regenerezi din panoul furnizorului:
   `SMTP_PASS` (Brevo), `GOOGLE_CLIENT_SECRET` (Google Cloud Console),
   `TELEGRAM_BOT_TOKEN` (@BotFather → revoke+regenerate), `COLETE_ONLINE_CLIENT_SECRET`
   (panou Colete Online).
   E mai sigur decât să speri că ai găsit toate copiile — un secret care a
   fost în clar în orice fișier, oricând, se tratează ca ars.
2. Abia după rotație, șterge sau anonimizează fișierele `.bak`/`.before` de
   mai sus (nu mai contează ce conțin, secretele din ele sunt deja moarte).

## 2. Acreditive legate de contul/mașina ta, nu de proiect

**Status: `TRANSFER.md` actualizat** (secțiunea Umami stale scoasă, exemplele
`docker save`/backup volume corectate). Fișierul de credențiale `cloudflared`
și revocarea tunelului vechi rămân manual, la tine (în afara repo-ului).

- **`C:\Users\pavel\.cloudflared\5af04810-fac6-4508-a1ec-fe4cedfdc8b0.json`**
  (calea din `infra/cloudflared/config.yml`) — fișierul de credențiale al
  tunelului Cloudflare, legat de **contul tău** Cloudflare. Nu se transferă;
  noul owner își creează tunel propriu (pașii sunt deja în comentariul din
  `config.yml`). După predare, șterge/revocă tunelul vechi
  (`medusa-lumeaoglinzilor`) din dashboard-ul Cloudflare — altfel rămâne activ
  și utilizabil de oricine are fișierul, indiferent ce se întâmplă cu repo-ul.
- **`TRANSFER.md`** conține în clar `MEILI_MASTER_KEY` și — stale acum —
  `UMAMI_APP_SECRET`/`UMAMI_DB_PASSWORD` (Umami a fost eliminat complet între
  timp, vezi `documentatie/38`; secțiunea aia din `TRANSFER.md` descrie
  containere care nu mai există). De actualizat înainte de predare (scoate
  referința Umami) și de tratat documentul ca sensibil — nu-l lăsa public
  după ce noul owner l-a citit o dată.

## 3. Referință moartă — `payu_docs/` (864K)

**Status: owner a decis să-l păstreze.** Neatins.

Documentație PayU scrapuită pentru integrarea task 34. PayU a fost eliminat
complet din proiect (`documentatie/36`) — nimic din cod nu mai citește
folderul ăsta. Candidat clar de șters.

## 4. Fișiere suspecte în `backend/static/` (upload-uri, nu cod)

**Status: șterse** (owner a confirmat direct, fără verificare DB). Erau:
`dani motanu.jpg`, `Comunism__ai__2026-02-03_1018.png` (4 variante). Backup
în `rollback/62-curatare-predare/static-uploads-test/`.

## 5. Notițe personale de lucru la rădăcina proiectului

**Status: șterse**, cu excepția `plan_migrare_server.md` și
`de_vorbit_cu_contabilul.md` (owner a cerut explicit păstrarea lor). Șterse:
`ramas.md`, `plan_control_de_la_distanta.md`, `adaugare_control_local.md`,
`out.json`, `apple-design-skill/`. (`ramas_scraping.md`, `checklist.md`,
`report.md`, `report_2026-09-17.md`, `security_audit.md` din lista inițială
nu mai existau deja pe disc la momentul execuției.) Backup în
`rollback/62-curatare-predare/`.

## 6. Date placeholder încă active (nu „de șters", ci „de completat")

**Status: lăsate intenționat pentru noul owner.**

- `backend/.env` → `INVOICE_ISSUER_*` — marcate explicit „DATE DE TEST,
  inlocuieste-le cu datele reale ale firmei" în comentariu. Dacă predarea
  înseamnă schimbare de firmă emitentă, astea trebuie actualizate (altfel
  facturile generate sunt nevalide legal).
- Paginile legale (`legal_page`, handle `terms`/`gdpr`/`cookies`) au încă
  marcajul `[DE REVIZUIT DE UN JURIST]` / `[TO BE REVIEWED BY A LAWYER]` —
  draft, nu text final.

## 7. `localitati-master/` (18M) — sursă brută, folosită o singură dată

**Status: mutat** din rădăcina proiectului în
`rollback/62-curatare-predare/localitati-master/` (nu șters ireversibil —
disponibil dacă vrei să regenerezi codurile poștale mai târziu). Derivatul
runtime, `storefront/src/lib/data/ro-postal-codes.json`, rămâne pe loc.

## Ce NU recomand să ștergi

`documentatie/`, `rollback/*.md` (fără `.bak`-urile cu secrete, tratate la
§1), `project_map/`, `tasks/`, `securitate/` — istoricul de decizii și
arhitectură e exact ce lipsește de obicei la o predare și ce face diferența
între „noul owner înțelege codul" și „noul owner re-descoperă totul de la
zero".

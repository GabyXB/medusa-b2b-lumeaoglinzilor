> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 15. Checklist go-live (P0 — trebuie bifate înainte de lansare)

> **Actualizat 2026-09-15** din `documentatie/` §19–22 (Faza 1–4 hardening,
> `rollback/19`–`28`) + verificare directă în `backend/.env`/`medusa-config.ts` (nu doar
> din memorie). `[x]` = confirmat făcut; `[~]` = parțial/de finalizat; `[ ]` = neatins.
> Punctele de infra Windows/acces nu pot fi verificate din acest mediu — rămân pe
> owner, checklist separat în `10-owner-ops-checklist.md`.

**Secrete & config**
- [x] `JWT_SECRET` & `COOKIE_SECRET` random, distincte, 64+ caractere, **fără** fallback în cod (B1) — verificat live în `.env` (2026-09-15), string-uri random de 64 caractere, diferite.
- [x] Fail-fast la lipsa oricărei variabile critice de mediu — `lib/assert-env.ts`, Faza 1 B1.
- [ ] `NODE_ENV=production` — nesetat/neverificabil de aici; storefront-ul rulează încă `next dev` (§29 SSR), nu build de producție.
- [~] CORS restrâns la domeniile reale, fără `localhost` / `docs.medusajs.com` (B8) — `.env.template` are exemplul corect (Faza 2), dar **`backend/.env` live încă include `localhost`/`panel.localhost`/`docs.medusajs.com`** alături de domeniile reale (verificat 2026-09-15) — normal cât timp mai dezvolți local, **de curățat obligatoriu înainte de lansarea finală**.
- [x] `.env` nu e în git; istoricul git curat de secrete — proiectul nu are deloc `.git` (vezi memoria `no_git_repo`), deci N/A ca risc de istoric; secretele trăiesc doar în `.env` local + backup-uri criptate.
- [x] Fără cont admin `admin@test.com` / parole demo în prod — admin real creat, `admin@test.com` șters (`rollback/22-admin-real-token-revocation.md`).
- [ ] **Datele emitentului facturii completate real** — verificat live 2026-09-15: `backend/.env` are încă `INVOICE_ISSUER_NAME=Firma Test SRL`, CUI fals `RO12345678`, `INVOICE_ISSUER_EMAIL=facturi@example.com` etc. **Blocant legal** — facturile emise acum au date fictive.

**Aplicație**
- [~] Schemă Zod (`.strict()`) pe toate rutele custom cu body/query (§4) — validare formulare storefront făcută (task 04); acoperire completă pe toate rutele API custom **neconfirmată explicit**, de revizuit.
- [x] `ensure-role.ts` rescris fail-closed + teste (B2) — Faza 1.
- [x] Audit IDOR pe toate rutele `/store/**/:id` (§5.4) — confirmate: companii (Faza 1 B2+IDOR), oferte + aprobări (Faza 3, `rollback/20`), angajați firmă (task 32, `P0 SECURITATE`, 4 atacuri blocate + protecție „ultimul admin"). Alte rute custom neauditate explicit nu au fost semnalate ca riscante, dar n-au trecere linie-cu-linie documentată.
- [x] Security headers pe storefront + Admin (via reverse proxy) (§6.1) — nginx HSTS+Permissions-Policy (`rollback/20`), CSP storefront (`rollback/19`) + Admin (`rollback/23`).
- [x] CSP măcar în Report-Only, cu plan de enforce — Report-Only activ pe ambele; **trecerea la enforce e P1, încă netratată** (vezi mai jos).
- [x] Cookie-uri auth: `HttpOnly` + `Secure` + `SameSite` — Faza 1 B7 (`middleware.ts`).
- [x] Erori: mesaje generice, fără stack traces; `x-powered-by` off (B3, §6.7) — Faza 1 B3 + Faza 2 error handling generic.
- [x] `pnpm audit` — zero `critical`/`high` nerezolvate — Faza 3.7, bump `next`/`nodemailer`.
- [~] Limite: body size, paginare, upload (tip + dimensiune) — paginare limitată (Bloc A A.3); validare tip/dimensiune la upload **neconfirmată explicit** ca implementată.

**Infra Windows** *(neverificabil din acest mediu — status raportat din documentație, nu re-verificat live acum)*
- [ ] Cont Windows non-admin pentru procese — owner, checklist separat.
- [ ] BitLocker activ + cheie salvată offline — owner.
- [ ] Windows Update automat — owner.
- [ ] Defender activ + Controlled Folder Access — owner.
- [x] Firewall: deny inbound; doar 80/443 de la Cloudflare; Postgres/Redis pe `127.0.0.1` — `rollback/21-postgres-redis-expunere-fix.md` + `rollback/20` (nginx/cloudflared).
- [ ] RDP dezactivat (sau doar prin VPN + MFA) — owner, nedocumentat.
- [~] Postgres: user non-superuser, `scram-sha-256`, loopback only — loopback confirmat (`rollback/21`); user/auth method neconfirmate explicit.
- [x] Redis: `requirepass` + `protected-mode` + loopback only — `rollback/21` + `maxmemory`/`allkeys-lru` adăugat (`rollback/24`).
- [x] Reverse proxy cu HTTPS (Caddy/nginx) SAU Cloudflare Tunnel — nginx + `cloudflared` (`rollback/20`).
- [x] Originul nu e accesibil direct (doar prin Cloudflare/proxy) — `rollback/20`.
- [ ] PM2/NSSM: procese ca serviciu, auto-restart, pornire la boot — nedocumentat, probabil neimplementat (owner sărit intenționat la task 27 din `28-alerte-telegram-i.md`: „proces down" amânat pentru că depinde de PM2/NSSM).
- [ ] Healthcheck + uptime monitoring extern — nedocumentat.
- [x] Backup zilnic criptat + restore testat — `rollback/27-backup-encrypted-h.md` (`age`, Postgres+static+facturi+.env, Task Scheduler creat **dezactivat** — de activat manual!). Copie offline/immutable separată — neconfirmată.
- [~] Alerte: proces down, disc plin, backup eșuat, login eșuat spike — **doar 2/4**: backup eșuat + admin nou creat DONE (`rollback/28`); proces down + login eșuat rămân explicit `TODO` (depind de PM2 și de rate-limiting la nivel de aplicație).
- [ ] UPS — owner, nedocumentat.

**Acces**
- [ ] 2FA pe: GitHub, Cloudflare, registrar domeniu, email firmă, hosting/S3 — owner, nedocumentat.
- [x] Admin Medusa în spatele Cloudflare Access / VPN (nu public) (B10) — `rollback/25-cloudflare-access-panel-g.md` (One-Time PIN pe `panel.*`).
- [ ] Parole admin 16+ caractere, unice, în password manager — owner, nedocumentat.
- [ ] DNSSEC + registrar lock — owner, nedocumentat.

**Legal**
- [x] Pagini Termeni & Condiții + Politică confidențialitate + Cookies publicate (task 05, task 18) — conținut redactat 2026-09-15, de completat cu datele firmei.
- [x] Banner cookies funcțional — vezi memoria `cookie_consent_infra`.
- [~] Registrul prelucrărilor + lista sub-împuterniciților — draft complet (`securitate/11`, `securitate/13`), câmpuri `[DE COMPLETAT]` rămase pentru owner.
- [x] Template notificare breșă pregătit — `securitate/12-notificare-bresa-anspdcp.md`.

**Înainte de a activa plăți (checklist adițional §7.3)**
- [ ] Model SAQ-A (redirect PayU), chestionar completat
- [ ] Verificare semnătură webhook implementată + testată cu semnătură falsă
- [ ] Status plată exclusiv din webhook, idempotent, verificare sumă+monedă+referință
- [ ] 3DS/SCA activ în panelul PayU
- [ ] Fără date card în loguri/DB/email (scrubber verificat)
- [ ] Secrete PayU în `.env`, sandbox testat integral
- [ ] Rate-limit + WAF pe `/checkout` și `/webhooks/*`
- [ ] Reconciliere zilnică + alerte fraudă
- [ ] Comenzi „pending" expiră + eliberează stoc
- [ ] Pen-test pe fluxul de plată
- [ ] Feature flag `PAYMENTS_ENABLED` + `ROLLBACK` dedicat
- [ ] 2FA pe contul merchant PayU, acces minim

---

## 16. Roadmap pe faze & efort estimat

### Faza P0 — blocant pentru go-live  (~6–9 zile)
1. B1 secrete + fail-fast + B8 `.env.template` — 0.5 z
2. B2 `ensure-role` fail-closed + teste — 1 z
3. §5.2 CORS prod — 0.25 z
4. §4 Zod pe toate rutele custom + limite body/paginare — 1.5 z
5. §5.4 audit IDOR + fix minim — 1.5 z
6. §6.1 security headers (proxy + next) — 1 z
7. §6.7 error handling / no stack traces — 0.5 z
8. §3 rate-limit edge (Cloudflare) + reverse proxy — 1 z
9. §8 hardening Windows/Postgres/Redis/proxy/backup — 2–3 z (o parte în paralel, ops)
10. §5.5 Admin în spatele Cloudflare Access / VPN — 0.5 z
11. §6.6 `pnpm audit` + `--frozen-lockfile` — 0.5 z
12. §2 pagini legale + registru GDPR — vezi task 05 + 0.5 z

### Faza P1 — prima lună  (~5–8 zile)
- §3 rate-limit la nivel de aplicație (Redis, lockout progresiv) — 1.5 z
- §4 politică parole (HIBP) + validare email — 0.75 z
- §5.5 sesiuni, roluri admin, MFA TOTP dacă nu s-a mers pe Cloudflare Access — 1 z
- §5.6 audit SSRF — 0.5 z
- §5.8 audit business logic B2B (spending limit / approval bypass) — 1 z
- §6.2 CSRF audit — 0.5 z
- §6.5 sanitizare template-uri email / PDF / pagini legale — 1 z
- §6.6 Renovate/Dependabot + CI gates + CodeQL + gitleaks — 1 z
- §10 logging centralizat + alerte + audit_log — 1.5 z
- §8.7 WAL/PITR + restore drill documentat — 1 z
- §11 pipeline deploy documentat + staging — 1 z
- CSP din Report-Only în enforce — 0.5 z

### Faza P2 — hardening continuu
- §7 integrare PayU completă cu tot checklist-ul (5–8 z, când decizi)
- ASR rules, PowerShell logging, FIM, network segmentation
- Failover / al doilea nod
- SBOM, depcheck, minimizare dependențe
- Pen-test extern
- Table-top incident anual

---

## 17. Rezumat — top 10 acțiuni cu cel mai mare impact

1. **Elimină `"supersecret"`** (B1) — altfel oricine e admin.
2. **Ascunde originul** — Cloudflare Tunnel / proxy + firewall; nimic pe internet direct.
3. **Admin în spatele Cloudflare Access / VPN** + 2FA (B10).
4. **Rate-limiting** pe login & checkout & webhook (§3).
5. **`ensure-role` fail-closed** + audit IDOR (B2, §5.4).
6. **Security headers + CSP** (§6.1).
7. **Backup offline/immutable testat** — singura apărare reală contra ransomware pe PC Windows.
8. **Postgres & Redis doar pe `127.0.0.1`** + parole (§8.3–8.4).
9. **Plăți: status doar din webhook semnat + idempotent + verificare sumă** (§7.3).
10. **Loguri + alerte** pe evenimente de securitate (§10) — ca să știi că ești atacat.

---

## 18. Mapare puncte cerute → status

Lista de verificări cerută explicit, mapată pe secțiunile de mai sus. „Nativ Medusa" =
acoperit de framework fără cod custom; „De făcut" = acțiune în plan; „De verificat" = trebuie
citit codul rutelor custom din `backend/src/api/**` înainte de a concluziona.

| # | Punct cerut | Ce oferă Medusa nativ | Status în proiect | Secțiune |
|---|-------------|-----------------------|-------------------|----------|
| 1 | Hide API keys | Publishable key e proiectată să fie publică; secret keys server-side | `key-exchange` expune **doar** publishable key (by design). Secrete backend în `.env` — **B1** (`"supersecret"`) de eliminat | §5.1, §12 |
| 2 | Enable RLS (row-level security) | Medusa **nu** folosește Postgres RLS; izolarea e la nivel de aplicație (scoping în workflows/rute) | Izolare pe `customer_id` / `company_id` prin link-uri + middleware. RLS pe DB = P2 opțional | §5.4, §8.3 |
| 3 | Test IDOR attacks | Scoping pe actor în rutele core; rutele custom trebuie verificate manual | **De verificat** fiecare rută din §5.7; test dedicat în `testare.md` | §5.4, §5.7 |
| 4 | Lock admin routes | `authenticate("user", ...)` pe `/admin/**`; `ensure-role` custom | **B2**: bug în `ensure-role.ts` (fail-open) — de făcut fail-closed | §5.3, §5.5 |
| 5 | User isolation (test) | Scoping customer/company | Test în `testare.md` (client A nu vede comenzi/oferte/adrese client B) | §5.4 |
| 6 | Block unauthenticated routes | Middleware `authenticate` per grup de rute | **De verificat** că fiecare rută custom store/admin are `authenticate` unde trebuie | §5.7 |
| 7 | Test SQL injection (doar check cod) | MikroORM parametrizează; risc doar la SQL brut (`knex.raw`, string interpolation) | **De verificat** grep după `raw(`, `knex`, query string-uri concatenate | §4, §5.7 |
| 8 | Remove sensitive logs in prod | `logger` Medusa; nivel configurabil | **De verificat** `console.log`/`logger.info` cu date sensibile; nivel `warn` în prod, fără stack traces la client | §6.7, §10 |
| 9 | Block field tampering | Validare `zod`/`MedusaRequest.validatedBody`; `allowed`/`fields` | **De verificat** rutele custom folosesc scheme de validare + nu acceptă câmpuri ne-așteptate (`price`, `is_admin`, `company_id`) | §4, §5.8 |
| 10 | Restrict file uploads | File module + provider; fără validare tip/dimensiune nativă strictă | **De făcut**: allowlist MIME + limită dimensiune + doar admin/utilizator autorizat; bucket proxy read-only | §5, README (bucket proxy) |
| 11 | Secure server logic | Workflows + hooks pe server; prețuri/totaluri calculate server-side | Verificare că spending limits / approvals / quote pricing nu pot fi ocolite din client | §5.8 |
| 12 | Trim API responses | `fields` explicit pe query; fără `fields=*` spre client | **De verificat** rutele store nu returnează `password_hash`, `metadata` intern, date alt client | §5.7, §6.7 |
| 13 | Secure auth sessions | JWT + cookie session; `httpOnly`; TTL configurabil | **De făcut**: `SameSite`, `Secure`, TTL scurt, rate-limit login, (2FA admin — P1) | §5.5, §6.2 |
| 14 | Scan dependencies | — | **De făcut**: `pnpm audit` în CI + Dependabot/Renovate | §6.6 |
| 15 | Test record access | — | Suite de teste IDOR/izolare în `testare.md`, rulată la fiecare release | §14, `testare.md` |

> Pașii marcați **„De verificat"** se fac citind `backend/src/api/**` — rezultatul se
> notează aici + în `testare.md`. Nu se modifică cod în această fază (task 07).

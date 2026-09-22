# Securitate — cuprins

Plan de verificare și hardening pentru proiect (livrabil `tasks/07-plan-securitate.md`).
Context: self-hosting pe PC Windows, Postgres + Redis local, PSP viitor PayU/Stripe/Netopia.
Fiecare punct are: **stare curentă · risc · recomandare · efort** (prioritate P0/P1/P2).

Împărțit în fișiere de ~60–160 linii. Arhiva monolitică originală: **`old_SECURITATE.md`** la rădăcină.

## Fișiere

| Fișier | Secțiuni (§) | Conținut |
|---|---|---|
| [`01-model-amenintare-principii.md`](01-model-amenintare-principii.md) | intro, §0–2 | Context deployment; model de amenințare (active, actori, suprafețe de atac); principii de bază; clasificarea datelor & GDPR. |
| [`02-rate-limiting-validare.md`](02-rate-limiting-validare.md) | §3–4 | Rate-limiting (login, checkout, verificare email, webhook) *(cerut explicit)*; data sanitizing / validare input, field tampering *(cerut explicit)*. |
| [`03-backend.md`](03-backend.md) | §5 (5.1–5.9) | Application security backend Medusa: secrete cu fallback periculos (`"supersecret"` — B1), CORS, bug `ensure-role.ts` (B2), IDOR / autorizare la nivel de obiect, hardening autentificare Admin, SSRF, listă rute custom de auditat, abuz business logic B2B, login Google OAuth. |
| [`04-storefront-headere.md`](04-storefront-headere.md) | §6 (6.1–6.7) | Application security storefront Next.js: security headers (lipsesc — CSP/HSTS/X-Frame-Options), CSRF / SameSite, `next.config.js`, middleware storefront, XSS *(cerut explicit)*, dependențe & supply chain, expunere erori / stack traces. |
| [`05-plati.md`](05-plati.md) | §7 (7.1–7.4) | Plata cu cardul (PayU / Stripe / Netopia): model PCI DSS SAQ-A, arhitectură integrare, checklist securitate plăți (webhook semnat, idempotent, verificare sumă), implementare în Medusa. |
| [`06-infrastructura-windows.md`](06-infrastructura-windows.md) | §8 (8.1–8.9) | Infrastructură self-hosting PC Windows: hardening OS, firewall, PostgreSQL, Redis, Docker, reverse proxy & TLS, backup & disaster recovery, disponibilitate/reziliență, rețea. |
| [`07-operare-logging-cicd.md`](07-operare-logging-cicd.md) | §9–11 | Identitate, acces & operare; logging, monitorizare & alertare; CI/CD & proces de deploy. |
| [`08-buguri-incident-testare.md`](08-buguri-incident-testare.md) | §12–14 | Bug-uri & probleme concrete găsite acum (de reparat); plan Incident Response (contacte, playbook-uri, post-mortem); testare de securitate recurentă. |
| [`09-golive-roadmap-mapare.md`](09-golive-roadmap-mapare.md) | §15–18 | Checklist go-live (P0); roadmap pe faze & efort estimat (P0/P1/P2); rezumat top 10 acțiuni cu impact; **§18 Mapare puncte cerute → status** (cele 15 puncte: Hide API keys, RLS, IDOR, lock admin routes, user isolation, unauth routes, SQLi, prod logs, field tampering, file upload, server logic, trim API responses, auth sessions, dependency scan, record access). |
| [`10-owner-ops-checklist.md`](10-owner-ops-checklist.md) | — | **Ce are owner-ul de făcut** (nu se poate din cod): Windows hardening, Cloudflare/Tunnel, firewall, Postgres/Redis, backup, 2FA, DNSSEC. Bifabil, P0/P1/P2. Plan de execuție general: `planificare.md` la rădăcină. |
| [`11-registru-prelucrari-gdpr.md`](11-registru-prelucrari-gdpr.md) | §11 | **Faza 4.** Registrul activităților de prelucrare (GDPR art. 30) — draft cu 8 activități (comenzi, cont, facturare, marketing, email tranzacțional, securitate, analiză, contact), temei art. 6, destinatari, retenție. Câmpuri `[DE COMPLETAT]` de owner. |
| [`12-notificare-bresa-anspdcp.md`](12-notificare-bresa-anspdcp.md) | §12 | **Faza 4.** Procedura de notificare a breșelor (GDPR art. 33–34) — când/cum se notifică, procedura internă 72h, registru intern de breșe, **template notificare ANSPDCP** + **template informare persoane vizate**. |
| [`13-sub-imputerniciti.md`](13-sub-imputerniciti.md) | §13 | **Faza 4.** Lista sub-împuterniciților (GDPR art. 28) — tabel furnizori (SMTP, Colete Online, Cloudflare, PSP, Google, hosting, contabil, S3), date transferate, locație, temei transfer extra-UE, DPA. Text gata de inserat în politica de confidențialitate. |
| [`14-audit-dependinte.md`](14-audit-dependinte.md) | §14 | **Faza 3.7 + 3.8.** `pnpm audit` (critical reparate: `next`, `nodemailer`; plan overrides pentru rest), **ciclu de testare la schimbări de dependințe**, proces recurent; analiză SSRF (niciun vector). |

## Mapare rapidă § → fișier

Referințele interne și cele din `tasks/`, `testare.md`, `ROLLBACK.md` folosesc numărul de
secțiune (ex. „§5.4", „§6.1", „vezi §3"). Numerele și titlurile sunt păstrate în fișiere.

| § | Fișier |
|---|---|
| §0 Model amenințare · §1 Principii · §2 Date & GDPR | `01-model-amenintare-principii.md` |
| §3 Rate-limiting · §4 Data sanitizing / validare | `02-rate-limiting-validare.md` |
| §5 Backend (5.1 secrete B1 · 5.2 CORS · 5.3 `ensure-role` B2 · 5.4 IDOR · 5.5 Admin auth · 5.6 SSRF · 5.7 rute custom · 5.8 business logic B2B · 5.9 Google OAuth) | `03-backend.md` |
| §6 Storefront + headere (6.1 headers · 6.2 CSRF · 6.3 `next.config` · 6.4 middleware · 6.5 XSS · 6.6 dependențe · 6.7 stack traces) | `04-storefront-headere.md` |
| §7 Plăți (7.1 PCI SAQ-A · 7.2 arhitectură · 7.3 checklist · 7.4 Medusa) | `05-plati.md` |
| §8 Infra Windows (8.1 OS · 8.2 firewall · 8.3 Postgres · 8.4 Redis · 8.5 Docker · 8.6 reverse proxy/TLS · 8.7 backup · 8.8 reziliență · 8.9 rețea · 8.10 analytics Umami / task 17) | `06-infrastructura-windows.md` |
| §9 Identitate & operare · §10 Logging & alertare · §11 CI/CD | `07-operare-logging-cicd.md` |
| §12 Bug-uri concrete · §13 Incident Response · §14 Testare recurentă | `08-buguri-incident-testare.md` |
| §15 Checklist go-live · §16 Roadmap faze · §17 Top 10 · §18 Mapare puncte cerute | `09-golive-roadmap-mapare.md` |
| §11 Registru prelucrări GDPR | `11-registru-prelucrari-gdpr.md` |
| §12 Notificare breșă ANSPDCP | `12-notificare-bresa-anspdcp.md` |
| §13 Sub-împuterniciți | `13-sub-imputerniciti.md` |
| §14 Audit dependințe (`pnpm audit`) + SSRF | `14-audit-dependinte.md` |

## Fișier înrudit

`testare.md` (la rădăcină) — instrucțiuni de testare pe 2 ramuri (funcțional + securitate),
numerotarea de securitate aliniată cu secțiunile de aici.

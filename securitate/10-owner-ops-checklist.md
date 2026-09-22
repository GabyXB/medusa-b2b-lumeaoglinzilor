> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Plan de execuție general: `planificare.md` la rădăcină.

# 10 — Ce ai TU de făcut (owner) — checklist ops

Astea NU pot fi făcute din cod / de Claude. Sunt acțiuni pe Windows, Cloudflare,
registrarul de domeniu și conturile tale. Împărțite în **P0 = blocant pentru
legarea domeniului** și **P1 = în prima lună după**.

Bifează pe măsură ce faci. Când toate P0 de aici + fazele 1–4 din `planificare.md`
sunt gata, Claude dă „GO" pentru migrare.

---

## A. Secrete & conturi — P0

- [ ] **Password manager** instalat (Bitwarden / KeePassXC / 1Password). Toate secretele de mai jos intră acolo, niciodată în fișiere text / chat / email.
- [x] Generează 2 secrete noi, distincte, 64+ caractere:
      `node -e "console.log(crypto.randomBytes(48).toString('base64'))"` (rulează de 2 ori)
      → pune-le în `backend/.env` de prod ca `JWT_SECRET=` și `COOKIE_SECRET=` (după ce Claude scoate fallback-ul — Faza 1.1). **(2026-09-12)** — generate, puse în `.env`, backend repornit.
- [ ] Parolă nouă `DATABASE_URL` — user Postgres dedicat, parolă lungă unică (vezi secțiunea D).
- [x] Șterge / redenumește contul admin de test (`admin@test.com`). Creează un admin real cu parolă 16+ caractere, unică, în password manager. **(2026-09-12)** — admin real creat (`gabibabi645@gmail.com`), `admin@test.com` șters; token-ul vechi al contului demo verificat ca fiind respins imediat (`401`) — vezi fix-ul de revocare token la §C.11 din `task_owner/02-owner-ops-p0.md` și `rollback/22-admin-real-token-revocation.md`.
- [ ] **2FA activat pe:**
  - [x] ~~Registrarul de domeniu~~ — nu se aplică: domeniul e cumpărat prin **Cloudflare Registrar**, nu registrar separat; acoperit de 2FA Cloudflare de mai jos.
  - [x] Cloudflare **(2026-09-12)**
  - [ ] GitHub — nu se aplică momentan (codul nu e pe GitHub, P1).
  - [x] Contul de email al firmei **(2026-09-12)** (contul cel mai critic — resetările de parolă trec prin el; ideal security key + recovery codes offline)
  - [ ] Contul de hosting / S3 — nu se aplică: hosting **100% local** (PC-ul acesta, apoi PC-ul de migrare), fără provider extern.
  - [ ] (mai târziu) contul merchant PayU — nu se aplică încă, PayU nefolosit momentan (F.1).
- [ ] Datele reale ale firmei pentru factură completate în `.env` (`INVOICE_ISSUER_*`) — vezi `backend/.env.template`.

## B. Domeniu & DNS — P0

- [x] Domeniul adăugat în Cloudflare — automat: domeniul e cumpărat direct prin **Cloudflare Registrar**.
- [x] **DNSSEC** activat. **(2026-09-12)**
- [x] **Registrar lock** (transfer lock) activat. **(2026-09-12)**
- [x] Decide structura de subdomenii cu Claude (`tasks/23-subdomenii-email-crm.md`) — **deja decis + implementat** în nginx la A.2 (`planificare_2.md`): `www` (storefront), `api` (API public), `panel` (Admin), `analytics` (Umami).
- [ ] Înregistrări DNS create, toate **proxied prin Cloudflare** (nor portocaliu), nu „DNS only" — se creează automat via `cloudflared tunnel route dns` la Secțiunea C, nu manual.

## C. Expunere & rețea — P0

Alege UNA din cele două (Tunnel e recomandat):

- [x] **Varianta 1 — Cloudflare Tunnel (`cloudflared`):** instalat pe PC, tunel către
      storefront (`:8000`) și backend (`:9000`). PC-ul **nu are niciun port deschis** spre
      internet. Router: zero port forwarding. **(2026-09-12)** — instalat, login, tunel
      creat, rute DNS ×4, testat manual live (toate 4 subdomenii OK prin tunel). **Serviciul
      Windows (`cloudflared service install`) NU se instalează pe acest PC** — migrare
      finală pe alt PC; până atunci pornire/oprire manuală
      (`cloudflared tunnel --config infra/cloudflared/config.yml run` /
      `infra/cloudflared/OPRIRE-TUNEL.md`).
- [ ] **Varianta 2 — reverse proxy + firewall:** nginx-ul existent expus pe 80/443, iar
      Windows Firewall acceptă inbound pe 80/443 **doar de la [range-urile Cloudflare](https://www.cloudflare.com/ips/)**.

În ambele cazuri:
- [ ] Windows Firewall: **default deny inbound**.
- [ ] Blocat inbound direct pe `9000`, `8000`, `5432` (Postgres), `6379` (Redis) din orice sursă externă.
      (Parțial: `5432`/`6379` nu mai ascultă public la nivel Docker de la 2026-09-12 — vezi §D/§E mai jos —, dar tot lipsește regula explicită de Windows Firewall pentru toate patru porturile.)
- [ ] Router: firmware la zi, parolă admin schimbată, UPnP dezactivat.
- [ ] **RDP dezactivat** (sau doar prin VPN + NLA + MFA, niciodată expus pe internet).
- [ ] SMBv1 dezactivat.
- [ ] Ideal: PC-ul serverului pe VLAN/subrețea separată de rețeaua personală.

## D. PostgreSQL — P0

- [x] ~~`postgresql.conf`: `listen_addresses = 'localhost'`~~ — **nu se aplică** în setup-ul Docker actual: ar rupe forward-ul de port al Docker către container. Izolarea „doar loopback pe host" e deja obținută la nivel Docker (`-p 127.0.0.1:5432:5432`, fix #21). Vezi `rollback/24-postgres-timeouts-redis-maxmemory.md`.
- [x] ~~User aplicație fără `SUPERUSER`~~ — **decizie owner (2026-09-12): se păstrează `postgres` superuser**, pentru flexibilitate de debug/fix rapid.
- [x] `pg_hba.conf`: `scram-sha-256`, fără `trust`, fără `md5`. **(2026-09-12, vezi `rollback/21-postgres-redis-expunere-fix.md`)** — linia catch-all rămâne `all` ca sursă (nu restrânsă la `127.0.0.1/32` în fișier), dar containerul nu mai publică portul decât pe `127.0.0.1`, deci echivalent practic; de restrâns și în `pg_hba.conf` dacă se dorește apărare suplimentară.
- [x] Parolă DB lungă unică în `.env` (nu `trust`). **(2026-09-12)**
- [x] Versiune Postgres suportată, patch-uri aplicate — `postgres:15`, versiune efectivă **15.19** (curentă). **(verificat 2026-09-12)**
- [x] `statement_timeout` (30s) + `idle_in_transaction_session_timeout` (60s) setate via `ALTER SYSTEM`. **(2026-09-12, vezi `rollback/24-postgres-timeouts-redis-maxmemory.md`)**

## E. Redis (container `medusa-redis`) — P0

- [x] `requirepass <parolă lungă>` — **chiar și pe localhost** — și `REDIS_URL=redis://:<parola>@localhost:6379` în `.env`. **(2026-09-12, vezi `rollback/21-postgres-redis-expunere-fix.md`)**
- [x] `protected-mode yes`. **(2026-09-12)**
- [x] Port mapping Docker = `127.0.0.1:6379:6379`, **nu** `6379:6379` (verifică `docker-compose` / comanda `docker run`). **(2026-09-12)**
- [x] `maxmemory 512mb` + `maxmemory-policy allkeys-lru` setate (anti-OOM al PC-ului) — valoare pentru PC-ul curent (16GB RAM); de recalculat pe PC-ul de producție (64GB) — vezi `server.md` la rădăcină. **(2026-09-12, vezi `rollback/24-postgres-timeouts-redis-maxmemory.md`)**
- [ ] P1: `rename-command` pentru `FLUSHALL`, `FLUSHDB`, `CONFIG`, `KEYS`, `DEBUG`.

## F. Windows OS — P0

- [ ] PC **dedicat serverului** — fără browsing/email/jocuri pe el.
- [ ] Windows 11 **Pro** minim (pentru BitLocker).
- [ ] **Windows Update** automat, reboot programat noaptea.
- [ ] **Cont Windows local non-admin dedicat** pentru procesele Node — `pnpm start` NU din cont de Administrator.
- [ ] **BitLocker** activ pe tot discul + cheia de recuperare salvată offline.
- [ ] **Microsoft Defender** activ: cloud protection, tamper protection, PUA blocking.
- [ ] NTP — ceas sincronizat (contează pentru TLS/JWT și corelarea logurilor).
- [ ] UAC la maxim.
- [ ] P1: Controlled Folder Access (anti-ransomware) pe folderele cu date/backup; reguli ASR; dezactivează servicii nefolosite (Print Spooler, WinRM, Remote Registry).

## G. Admin Medusa — acces restricționat — P0

- [x] **Cloudflare Access** policy pe `panel.lumeaoglinzilor.com/app` — allowlist email (`gabibabi645@gmail.com`), identity provider **One-Time PIN**, session 12h. Verificat live: formular „Log in to panel" → cod pe email → login Medusa normal. **(2026-09-12, vezi `rollback/25-cloudflare-access-panel-g.md`)**. Acoperă lipsa de MFA nativ în Medusa (E.3 din `planificare_2.md` nu se mai aplică).

## H. Backup & disponibilitate — P0

- [x] **`pg_dump` zilnic**, criptat (`age`), **script gata** (`infra/backup/backup.ps1`) + Task Scheduler creat — **dezactivat intenționat** (decizie owner 2026-09-12: doar date de test pe acest PC, activare la nevoie/migrare). **(vezi `rollback/27-backup-encrypted-h.md`)**
- [x] Backup fișiere: `backend/static/` (uploads), `facturi/`, `.env` — incluse în același `.zip` criptat (nu separat în password manager, dar tot criptat). **(2026-09-12)**
- [ ] **1 copie offline / immutable** — decizie owner: amânat, doar local pe acest PC momentan.
- [x] **Un restore de test** făcut — decriptare + restore SQL într-o bază separată, verificat `SELECT count(*) FROM product` = 19 rânduri. **(2026-09-12, vezi `rollback/27-backup-encrypted-h.md`)**
- [ ] Alertă dacă un backup a eșuat / lipsește de 24h — parte din secțiunea I, neimplementată.
- [ ] **Process manager**: PM2 (`pm2-windows-startup`) sau NSSM — Node ca serviciu, auto-restart la crash + la reboot.
- [ ] **Uptime monitoring extern**: UptimeRobot / Healthchecks.io / Better Stack pe `/health`.
- [ ] Monitorizare disc — alertă la 80% ocupare.
- [ ] P1: UPS (evită corupția DB la pană de curent); WAL archiving / PITR; restore drill trimestrial.

## I. Alerte minime — P0 (pot fi simple: webhook Discord/Telegram)

- [ ] proces down / restart repetat — necesită PM2/NSSM (sărit la H)
- [ ] rată mare de login eșuat (brute-force) — necesită middleware rate-limiting (E.1, P1)
- [ ] disc > 80%, RAM > 90%
- [x] backup eșuat — Telegram, **verificat live** (test cu eșec real de `pg_dump`). **(2026-09-12, vezi `rollback/28-alerte-telegram-i.md`)**
- [x] cont admin nou creat — subscriber `user.created` → Telegram (tipar identic `user-deleted.ts`, `tsc` curat, netestat live intenționat). **(2026-09-12)**
- [ ] (după plăți) webhook plată cu semnătură invalidă — nu se aplică încă

---

## P1 — prima lună după migrare (nu blochează GO)

- [ ] Cod în **git privat** (GitHub) + 2FA + branch protection pe `main`. Scanează istoricul de secrete (`gitleaks`) — dacă `.env` a fost vreodată comis, rotește tot.
- [ ] Schimbă parola default Umami (`admin`/`umami`) + actualizează `UMAMI_PASSWORD`.
- [ ] Renovate / Dependabot pentru update-uri de dependențe.
- [ ] CI: `pnpm audit` + `tsc --noEmit` + `next lint` + teste ca gate.
- [ ] VPN (WireGuard / Tailscale) pentru orice acces administrativ la server.
- [ ] Loguri centralizate (fișier rotit, nu pe discul care se poate umple) + retenție 90 zile.
- [ ] `audit_log` în aplicație (cine a schimbat prețul / a dat refund / a exportat clienți) — parte cod, dar decizia ta.
- [ ] Politică de retenție date (comenzi/facturi 10 ani lege contabilă; conturi inactive anonimizate).
- [ ] Procedură drepturi GDPR (acces / ștergere / portabilitate) — ce query-uri rulezi.
- [ ] Registrar: conturi separate personal vs. administrare magazin.

## P2 — hardening continuu

Vezi `securitate/09-golive-roadmap-mapare.md` §16 Faza P2 + `securitate/06...` §8.1 (ASR, PowerShell logging, FIM), §8.8 (failover / al doilea nod), pen-test extern, table-top incident anual.

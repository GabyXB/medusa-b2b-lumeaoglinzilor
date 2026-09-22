# Task owner 02 — Owner ops P0 (infra, blocant GO)

Sursă: `planificare_2.md` Bloc C. Checklist complet, bifabil, deja existent:
**`securitate/10-owner-ops-checklist.md`** — folosește-l ca listă de lucru
(are checkbox-uri `- [ ]`). Fișierul de față e doar rezumatul + starea curentă,
ca să știi ce mai ai concret de făcut vs. ce e deja decis/pregătit de Claude.

## Deja decis / pregătit (nu mai e de ales, doar de executat de tine)

- **C.1 — Cloudflare Tunnel ales** (nu varianta 2, reverse-proxy+firewall).
  Claude a pregătit `infra/cloudflared/config.yml` (ingress rules) și
  `infra/cloudflared/OPRIRE-TUNEL.md` (cum oprești tunelul). **Ție îți rămâne:**
  instalarea efectivă (`cloudflared login` → `tunnel create` → completezi
  `<TUNNEL_ID>` în `config.yml` → `tunnel route dns` ×4 → `service install`).
  Pași exacți în comentariul din `config.yml`.
- **A.2 (nginx) e gata** — portul nginx e deja legat doar pe `127.0.0.1`
  (nu mai e nimic public de blocat manual la firewall pentru nginx însuși).

## ✅ REZOLVAT 2026-09-12 — expunere din 2026-09-11 corectată

Detalii complete + verificare + rollback: `rollback/21-postgres-redis-expunere-fix.md`.
Rezumat: ambele containere recreate (fără pierdere de date — același volum Docker
reatașat), porturi legate doar pe `127.0.0.1`, Postgres cu parolă +
`pg_hba.conf` pe `scram-sha-256` (nu mai `trust`), Redis cu `requirepass`.
`backend/.env` (`DATABASE_URL`, `REDIS_URL`) actualizat, backend repornit și
verificat că boot-ează curat (`pnpm dev` → conexiuni Redis OK, `/health` → 200).

**Rămâne de făcut** (nu blocant la fel de urgent, dar tot P0 pentru GO — vezi
`securitate/10-owner-ops-checklist.md` secțiunile D/E): user Postgres dedicat
non-superuser, `statement_timeout`, `maxmemory`/`maxmemory-policy` pe Redis,
regulă explicită de Windows Firewall pe `5432`/`6379`/`9000`/`8000`.

<details>
<summary>Detaliile expunerii găsite live pe 2026-09-11 (istoric, deja corectate)</summary>

Nu erau teoretice — am testat direct pe mașina ta, atunci:

### Postgres (`medusa-postgres`) — cel mai grav
- `docker ps` → port `0.0.0.0:5432` (**public**, nu doar loopback).
- Conectare reușită cu `psql -U postgres` și **parolă goală** — user `postgres`
  (**superuser**) nu are absolut nicio parolă setată.
- Cont demo `admin@test.com` încă există în tabela `user`.
- **Practic: oricine din rețeaua ta locală (sau din internet, dacă routerul
  are vreun forward activ pe 5432) se poate conecta acum, fără parolă, cu
  drepturi depline pe toată baza de date.**
- De făcut (alege una, a doua fără prima nu ajunge):
  1. **Parolă**: `docker exec medusa-postgres psql -U postgres -c "ALTER USER postgres WITH PASSWORD '<parolă lungă>';"`,
     apoi `DATABASE_URL=postgres://postgres:<parolă>@localhost/medusa-b2b` în `backend/.env`.
  2. **Port doar local**: containerul trebuie recreat cu `-p 127.0.0.1:5432:5432`
     în loc de `-p 5432:5432` (verifică comanda exactă folosită la pornire —
     nu e în `comenzi.md`, probabil `docker run` manual sau alt compose).
  3. User dedicat non-superuser pentru aplicație (checklist secțiunea D) —
     separat, poate fi făcut după ce ai parola pusă.

### Redis (`medusa-redis`)
- Port `0.0.0.0:6379` (public) + **fără parolă** (`redis-cli ping` → `PONG`
  fără auth, `CONFIG GET requirepass` → gol).
- De făcut:
  1. `docker stop medusa-redis && docker rm medusa-redis`
  2. `docker run -d --name medusa-redis -p 127.0.0.1:6379:6379 redis:7-alpine redis-server --requirepass "<parolă lungă>" --protected-mode yes`
  3. `REDIS_URL=redis://:<parolă>@localhost:6379` în `backend/.env`.
  4. Actualizează comanda din `comenzi.md`.

Fix aplicat 2026-09-12, vezi secțiunea „✅ REZOLVAT" de mai sus.

</details>

## Restul checklist-ului (`securitate/10-owner-ops-checklist.md`), rezumat pe secțiuni

| Secțiune | Ce | Blocant GO |
|---|---|---|
| A | Password manager, secrete noi (`JWT_SECRET`/`COOKIE_SECRET`), parolă DB nouă, șters admin demo, 2FA (registrar/Cloudflare/email/hosting), date facturare reale în `.env` | Da |
| B | Domeniu în Cloudflare, DNSSEC, registrar lock, subdomenii, DNS proxied (nor portocaliu) | Da |
| C | Expunere & rețea — **ales Tunnel**, dar rămân: Windows Firewall default-deny inbound, blocat `9000`/`8000`/`5432`/`6379` din exterior, router (firmware/parolă/UPnP off), RDP off, SMBv1 off | Da |
| D | PostgreSQL: `listen_addresses=localhost`, user non-superuser, `pg_hba.conf` scram-sha-256 ✅ (2026-09-12), `statement_timeout` | Da |
| E | Redis: `requirepass` ✅, `protected-mode` ✅, port doar `127.0.0.1` ✅ (2026-09-12), rămâne `maxmemory` | Da |
| F | Windows: PC dedicat, Pro (BitLocker), cont non-admin pentru Node, Windows Update, Defender, UAC | Da |
| G | Cloudflare Access pe `panel.<domeniu>` (allowlist email/OTP) — folosește split-ul `api.`/`panel.` deja făcut la A.2 | Da |
| H | Backup criptat zilnic + copie offline + 1 restore de test + process manager (PM2/NSSM) + uptime monitoring | Da |
| I | Alerte minime (proces down, brute-force, disc/RAM, backup eșuat, admin nou) | Da |

## C.11 — Procedură offboarding admin — ✅ REZOLVAT 2026-09-12

> Bug confirmat 2026-09-10: în Medusa 2.19, ștergerea unui user din Admin **nu**
> îi revocă token-ul bearer existent. Investigația din 2026-09-12 (la ștergerea
> contului demo `admin@test.com`) a arătat că problema e mai gravă decât
> „`deleteUsers()` nu atinge `auth_identity`" — chiar și pe ruta reală
> `DELETE /admin/users/:id` (care folosește `removeUserAccountWorkflow` și
> **chiar șterge** `auth_identity` corect), tokenul JWT deja emis **tot rămâne
> valid** până la expirare (implicit 24h), pentru că JWT-urile Medusa sunt
> stateless — semnătura + expirarea sunt singurele verificate, nimic din
> ștergerea din DB nu invalidează un token deja emis.
>
> **Fix implementat, verificat live de 3 ori (creare admin de test → token →
> ștergere → cerere cu tokenul vechi → `401` imediat):** listă neagră de
> tokenuri revocate în cache-ul Redis existent (`Modules.CACHE`).
> - `src/lib/revoked-admin-token.ts` — prefix cheie + TTL (86400s = `jwtExpiresIn` implicit).
> - `src/api/middlewares/revoke-token-on-user-delete.ts` — pe `DELETE /admin/users/:id`,
>   **înainte** de a lăsa cererea la handler, caută `auth_identity` legat de
>   user și scrie revocarea în cache (sincron, evită race-ul cu workflow-ul
>   care șterge `auth_identity` aproape imediat după).
> - `src/api/middlewares/revoked-admin-token.ts` — pe orice `/admin/*`, verifică
>   dacă `auth_identity_id`-ul din tokenul cererii e în lista neagră → `401`
>   dacă da; fail-open dacă Redis e indisponibil (nu blochează tot Admin-ul).
> - `src/subscribers/user-deleted.ts` — fallback pentru ștergeri care NU trec
>   prin ruta standard de Admin (ex. un script care rulează `deleteUsersWorkflow`
>   direct) — acolo `auth_identity` chiar rămâne queryable, deci fallback-ul
>   are treabă reală de făcut.
> - Înregistrare middleware: `src/api/admin/middlewares.ts`.
>
> Nu mai e nevoie de rotire manuală de `JWT_SECRET` la offboarding — ștergerea
> din Admin e suficientă și revocă instant. Rotirea rămâne opțiune doar pentru
> un incident mai larg (compromitere `JWT_SECRET` însuși, sau revocare în masă).
>
> Ref: `securitate/03-backend.md` §5.5. Detalii + verificare + rollback:
> `rollback/22-admin-real-token-revocation.md`.

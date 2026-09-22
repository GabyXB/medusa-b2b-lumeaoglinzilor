> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 9. Identitate, acces & operare

| Măsură | Detaliu | Prio |
|---|---|---|
| **Password manager** pentru toate secretele (Bitwarden/1Password/KeePassXC) | fără parole în fișiere text, chat, email | P0 |
| **2FA peste tot** | email firmă, GitHub, Cloudflare, registrar domeniu, PayU merchant, S3/hosting, Windows (Windows Hello / dispozitiv) | P0 |
| **Email firmă = cont critic** | reset de parolă pt. toate serviciile trece prin el. 2FA cu security key, recovery codes offline | P0 |
| Conturi separate: personal vs. administrare magazin | | P1 |
| Principiul „need to know" | cine chiar are nevoie de acces admin Medusa / DB / server? | P0 |
| Offboarding | listă de ce trebuie revocat când pleacă cineva | P1 |
| Acces server doar prin VPN (WireGuard / Tailscale) — nimic administrativ pe internet public | | P0 |
| Laptopurile de pe care se administrează: disk encryption, antivirus, update, screen lock | | P1 |
| Jurnal de acces admin (cine, când, ce) | | P1 |

---

## 10. Logging, monitorizare & alertare

| Ce | Detaliu | Prio |
|---|---|---|
| **Loguri centralizate** | Toate logurile (Node, proxy, Postgres, Windows Event Log) într-un loc: fișier rotit + opțional Grafana Loki / self-hosted. Nu pe același disc care poate fi umplut | P1 |
| **Loguri de securitate dedicate** | login reușit/eșuat, lockout, 403, schimbare parolă/email, acces admin, webhook plată, refund, eroare 5xx | P0 |
| **Fără date sensibile în loguri** | scrubber pt. parole, tokene, PAN, CVV, cookie-uri, email-uri complete (mascare) | P0 |
| **Retenție loguri** | 90 zile minim (investigație post-breșă); loguri de plată mai mult | P1 |
| **Alerte în timp real** (email/Telegram/Discord webhook) pe: | | |
| · spike 4xx/5xx | posibil atac / scanare | P1 |
| · rată mare de login eșuat | brute-force | P0 |
| · webhook plată cu semnătură invalidă | tentativă fraudă | P0 |
| · proces down / restart repetat | | P0 |
| · disc > 80%, RAM > 90%, CPU susținut | | P0 |
| · backup eșuat | | P0 |
| · modificare fișiere critice (`.env`, `medusa-config.ts`, `next.config.js`) — File Integrity Monitoring (ex. `osquery`, Defender, sau hash cron) | | P1 |
| · cont admin nou creat | | P0 |
| · login din geo/IP neobișnuit | | P2 |
| **Uptime monitoring extern** | UptimeRobot / Better Stack / Healthchecks.io — te anunță când site-ul e jos înainte să afle clienții | P0 |
| **Dashboard** | un status simplu: procese, DB, disc, ultimul backup, cereri/min | P2 |
| **Audit trail aplicație** | tabel `audit_log` pt. acțiuni sensibile în Admin (cine a schimbat prețul, a dat refund, a exportat clienți) | P1 |

---

## 11. CI/CD & proces de deploy

| Măsură | Detaliu | Prio |
|---|---|---|
| **Cod în git privat** (GitHub) cu 2FA, branch protection pe `main`, review obligatoriu | | P0 |
| **`.env` NU în git** — verifică `.gitignore`; scanează istoricul (`git log -p -- .env`, `gitleaks`) pt. secrete deja commituite; dacă da → rotește-le | | P0 |
| **Secret scanning** — `gitleaks` / GitHub secret scanning în CI | | P0 |
| **SAST** — CodeQL (gratis pt. repo GitHub) pe fiecare PR | | P1 |
| **`pnpm audit` + `tsc --noEmit` + `next lint` + teste** ca gate CI | | P1 |
| **Build reproductibil** — `--frozen-lockfile`, versiuni Node/pnpm fixate | | P0 |
| **Deploy = pas documentat**, nu „editez direct în prod" | script: pull → install frozen → migrate → build → restart via PM2 | P0 |
| **Migrații DB** — backup înainte de fiecare `db:migrate` în prod (deja: `start` rulează `init-backend`) | | P0 |
| **Rollback plan** per release (procesul `ROLLBACK.md` deja existent) | | P0 |
| **Feature flags** pentru funcții riscante (plăți: `PAYMENTS_ENABLED`) | | P1 |
| **Staging** — mediu separat identic cu prod pt. testat (măcar `backend/.env.test` există pt. integration tests) | | P1 |
| **Fără `console.log` cu date sensibile** — lint rule | | P2 |
| **Semnare commit-uri** (GPG/SSH) opțional | | P2 |

---

> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 12. Bug-uri & probleme concrete găsite acum (de reparat)

| # | Fișier | Problemă | Severitate | Fix |
|---|---|---|---|---|
| B1 | `backend/medusa-config.ts:19-20` | `JWT_SECRET` / `COOKIE_SECRET` cu fallback `"supersecret"` (+ în `.env.template`) | **Critic** | Elimină fallback, fail-fast la lipsă, secrete random 64+ ch, valori distincte |
| B2 | `backend/src/api/middlewares/ensure-role.ts:25` | `if (company?.employees?.length === 0) return next()` → fail-open / bypass autorizare + posibil crash pe `providerIdentity` undefined | **Înalt** | Rescrie fail-closed; verifică apartenența la firma din `:id`; 403 pe orice caz nedeterminat; teste |
| B3 | `backend/src/api/key-exchange/route.ts:21` | `res.status(500).json({ error: error.message })` — leak mesaj eroare | Mediu | Mesaj generic + log intern; rută publică neautentificată — confirmă că e ok să expună cheia publishable (da, e „publishable", dar limitează prin CORS) |
| B4 | `backend/src/api/admin/customers/[id]/set-password/route.ts` | Validare parolă doar `length >= 8`, fără complexitate/HIBP; verifică că doar rol autorizat poate apela (nu orice user admin) | Mediu | Zod schema, min 12, HIBP check, `ensureAdminRole` |
| B5 | `backend/src/api/admin/customers/[id]/change-email/route.ts` | Validare email doar `typeof string`; declanșează reset password token — posibil abuz | Mediu | `z.string().email()`, rate-limit, audit log |
| B6 | `storefront/next.config.js` | Zero security headers; `ignoreBuildErrors: true`; `logging.fetches.fullUrl: true`; `remotePatterns` larg | Mediu | `headers()` cu setul din §6.1; plan de eliminat `ignoreBuildErrors`; `fullUrl: false` în prod |
| B7 | `storefront/src/middleware.ts:105` | cookie `_medusa_cache_id` fără `httpOnly/secure/sameSite`; `fetch` neprotejat la erori | Scăzut | adaugă flag-uri cookie; try/catch cu fallback |
| B8 | `backend/.env.template` | livrează secrete demo (`supersecret`) și CORS demo (`docs.medusajs.com`) | Mediu | placeholdere evidente `__CHANGE_ME__`, comentarii de avertisment |
| B9 | General | Fără rate-limiting (§3) | **Înalt** | 3 straturi |
| B10 | General | Fără MFA admin, Admin expus public (§5.5) | **Înalt** | Cloudflare Access / VPN |

> Fiecare fix urmează procesul din `CLAUDE.md`: explici ce schimbi, aștepți confirmarea, un
> fișier pe rând, `ROLLBACK` înainte de cod.

---

## 13. Incident Response — plan (scris ACUM, nu în timpul incidentului)

### Contacte & resurse (de completat)
- Responsabil tehnic: __________
- ANSPDCP (notificare breșă date, 72h): https://www.dataprotection.ro — formular online
- Suport PayU / bancă acceptatoare: __________
- Cloudflare / registrar / hosting: __________
- Backup: unde, cum se restaurează → §8.7 runbook

### Playbook-uri
| Scenariu | Primii pași |
|---|---|
| **Cont admin compromis** | 1. Rotește `JWT_SECRET`+`COOKIE_SECRET` (invalidează toate sesiunile) 2. Resetează parolele admin 3. Verifică audit log: ce s-a modificat 4. Verifică conturi admin noi/necunoscute 5. Verifică webhook-uri / chei API adăugate |
| **Ransomware pe PC** | 1. Deconectează de la rețea 2. **NU** plăti 3. Restore din backup offline pe hardware curat 4. Analiză cum a intrat (RDP? phishing? dependență?) 5. Notificare breșă dacă datele au fost exfiltrate |
| **Breșă de date (exfiltrare)** | 1. Conține (revocă acces, izolează) 2. Determină scope: ce date, câți clienți 3. Notifică ANSPDCP în 72h 4. Notifică persoanele afectate dacă risc ridicat 5. Documentează cronologie |
| **Fraudă la plată / card testing** | 1. Activează Cloudflare „Under Attack" 2. Rate-limit agresiv pe `/checkout` 3. Contactează PayU 4. Blochează IP/pattern-uri 5. Review comenzi suspecte manual |
| **DoS** | 1. Cloudflare „Under Attack Mode" 2. Verifică că originul e ascuns (doar Cloudflare ajunge la el) 3. Rate-limit edge |
| **Dependență vulnerabilă (0-day tip Log4Shell)** | 1. `pnpm why <pkg>` 2. patch/override versiune 3. rebuild+redeploy 4. verifică loguri pt. exploatare anterioară |

### După fiecare incident
- Post-mortem fără vină (blameless): ce s-a întâmplat, de ce, ce prevenim.
- Actualizează acest document.

---

## 14. Testare de securitate — recurentă

| Activitate | Frecvență | Unealtă |
|---|---|---|
| `/security-review` pe branch (Claude Code) | fiecare feature semnificativ | built-in |
| `pnpm audit` (backend + storefront) | săptămânal + în CI | pnpm |
| Scanare secrete în repo | fiecare commit (CI) | gitleaks / GitHub |
| SAST | fiecare PR | CodeQL |
| Scanare vulnerabilități pe host (porturi, servicii, versiuni) | lunar | nmap din exterior, Nessus Essentials / OpenVAS |
| Scanare headere & TLS | lunar | securityheaders.com, ssllabs.com, Mozilla Observatory |
| Test manual OWASP Top 10 pe fluxuri cheie (login, checkout, quote, admin) | trimestrial + înainte de plăți | manual / Burp Suite Community / OWASP ZAP |
| Pen-test extern (plătit) | înainte de go-live plăți + anual | firmă specializată |
| Restore drill backup | trimestrial | manual |
| Review conturi & acces | trimestrial | manual |
| Review reguli firewall / Cloudflare | trimestrial | manual |
| Table-top incident (simulare) | anual | manual |
| Review acest document | trimestrial | — |

---

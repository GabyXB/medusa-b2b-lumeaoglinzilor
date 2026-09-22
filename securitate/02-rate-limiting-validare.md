> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 3. Rate-limiting  *(cerut explicit)*

**Stare curentă:** Backend (`medusa-config.ts`) și storefront tot fără rate-limiting propriu.
Singurul „throttle" aplicativ e TTL-ul de 600s pe codul de verificare email
(`email-code-verification`). **Edge (Cloudflare) — parțial, 2026-09-12**: regulă de rate
limiting pe `/auth/*` (`api.lumeaoglinzilor.com`), ~2 req/10s/IP — plan **Free** permite
doar **1 regulă**, `period` fix 10s, `mitigation_timeout` fix 10s (nu 60s/600s cum era
recomandarea inițială). `/checkout` + `/store/carts/*/complete` + limita globală **rămân
neacoperite** la Cloudflare (ar necesita Pro, $20/lună, pentru mai multe reguli). Detalii:
`rollback/26-cloudflare-rate-limiting-auth.md`. Reverse proxy (rând 2) și aplicație (rând 3)
din tabelul de mai jos rămân neimplementate.

**Risc:**
- Brute-force / credential stuffing pe `/auth/customer/emailpass` și `/auth/user/emailpass` (login admin).
- Card testing pe checkout (crucial după integrarea PayU — atacatorii testează mii de carduri furate).
- Spam pe formulare: creare cont, cerere ofertă (`/store/quotes`), mesaje quote, reset parolă.
- Enumerare: `/store/companies/:id`, `/store/orders/:id/...` — cerere repetată de ID-uri.
- DoS trivial: un singur PC Windows, resurse finite; 50 req/s susținut poate satura Node/Postgres.

**Recomandare — 3 straturi:**

| Strat | Ce | Cum | Prio |
|---|---|---|---|
| **Edge (Cloudflare)** | Rate limiting + „Under Attack Mode" + Bot Fight Mode + WAF managed rules | Cloudflare Free are 1 regulă de rate-limit gratuită; Pro ($20/lună) dă WAF complet. Reguli: `/auth/*` 10 req/min/IP, `/checkout` & `/store/carts/*/complete` 20 req/min/IP, global 200 req/min/IP | P0 |
| **Reverse proxy (Caddy/nginx pe PC)** | Rate-limit + connection limit ca plasă de siguranță dacă cineva ocolește Cloudflare (accesează IP-ul direct) | Caddy `rate_limit` plugin sau nginx `limit_req_zone`. **Obligatoriu**: blochează tot traficul care nu vine de la range-urile Cloudflare (vezi §8.4) | P0 |
| **Aplicație (Medusa)** | Rate-limit granular pe user/actor, nu doar IP (IP-uri se rotesc) | Middleware Express custom în `src/api/middlewares.ts` cu `rate-limiter-flexible` (store în Redis-ul existent). Chei: `login:<email>`, `quote:<customer_id>`, `reset:<email>`. Lockout progresiv: 5 greșeli → 1 min, 10 → 15 min, 20 → 1h | P1 |

**Ținte concrete de limitat (aplicație):**
```
POST /auth/*/emailpass            → 5 / 15 min / (email+IP), apoi lockout exponențial
POST /auth/*/emailpass/reset      → 3 / oră / email
POST /store/customers             → 3 / oră / IP (creare cont)
POST /store/quotes                → 10 / oră / customer
POST /store/quotes/:id/messages   → 30 / oră / customer
POST /store/carts/:id/complete    → 10 / 10 min / IP   (anti card-testing)
POST /webhooks/*                  → 300 / min / IP (PSP legit e sub asta; peste = suspect)
GET  /store/*                     → 120 / min / IP (catalog browsing normal)
```

**Efort total:** Cloudflare 0.5 zi · reverse proxy 0.5 zi · middleware app 1–1.5 zile.

---

## 4. Data sanitizing / validare input  *(cerut explicit)*

**Stare curentă (mixtă):**
- ✅ Rutele B2B principale folosesc `validateAndTransformBody` + Zod (`src/api/store/companies/validators.ts`, `quotes/validators.ts` etc.) și `validateAndTransformQuery` cu `queryConfig` — **model bun**.
- ✅ ORM-ul Medusa (MikroORM) parametrizează query-urile → SQL injection improbabil pe rutele care folosesc `query.graph(...)`.
- ⚠️ **Rute admin custom cu validare manuală, minimă:**
  - `src/api/admin/customers/[id]/set-password/route.ts` — verifică doar `length < 8`, `typeof`. Fără complexitate, fără listă de parole compromise.
  - `src/api/admin/customers/[id]/change-email/route.ts` — `typeof === "string"`, `trim().toLowerCase()`, dar fără regex/validare format email real.
  - `src/api/admin/products/[id]/variants/inventory-items/batch/route.ts` — de auditat (input batch).
  - `src/api/key-exchange/route.ts` — expune `error.message` brut în răspuns 500 (vezi §6.7).
- ⚠️ Rutele care iau `req.params.id` și fac `filters: { id }` fără verificarea că resursa aparține actorului autentificat → **IDOR potențial** (vezi §5.4).
- ❓ Colete Online (`/store/colete-online/counties`, `/cities`) — parametri de căutare oraș/județ, de verificat dacă sunt sanitizați înainte de a fi trimiși la API-ul extern.

**Risc:** injection (SQL pe rute care ar construi query brut, NoSQL/operator injection în filtre),
mass assignment (câmpuri neintenționate acceptate din body și scrise în DB), XSS stocat (payload
salvat în „mesaj quote" / „nume firmă" și randat mai târziu), path traversal la generarea numelor
de fișier (facturi/uploads), abuz de parametri de paginare (`limit=999999` → DoS).

**Recomandare:**

| Măsură | Detaliu | Efort | Prio |
|---|---|---|---|
| Schemă Zod pe **fiecare** rută custom cu body/query | Fără excepții. Include rutele admin de mai sus. `.strict()` pe obiecte → respinge câmpuri necunoscute (anti mass-assignment) | 1 zi | P0 |
| Allowlist de câmpuri la scriere | Nu face spread `...req.body` în `create/update` de model; enumeră explicit câmpurile permise | 0.5 zi | P0 |
| Limite pe paginare | `limit` max 100, `offset` max rezonabil, în `queryConfig` | 0.25 zi | P0 |
| Validare email reală | `z.string().email()` + normalizare; opțional verificare MX | 0.25 zi | P1 |
| Politică parole | min 12 caractere, verificare contra listei „Have I Been Pwned" (k-anonymity API, gratis, fără a trimite parola) sau listă locală top-10k; blochează parole = email | 0.5 zi | P1 |
| Sanitizare output text liber | Câmpuri text libere (mesaje quote, note) — stochează brut, dar **escapează la randare** (React o face; atenție la `dangerouslySetInnerHTML` — confirmat: **nu apare în codul sursă**, doar în build framework) | verificare 0.25 zi | P0 |
| Sanitizare nume fișier | La salvarea facturii/upload: `path.basename`, allowlist `[a-zA-Z0-9._-]`, fără `..`, generează nume server-side (UUID) | 0.5 zi | P1 |
| Limită dimensiune body | `express.json({ limit: '100kb' })` global; upload separat cu limită proprie | 0.25 zi | P0 |
| Validare tipuri fișier upload | Verifică magic bytes (nu doar extensia/Content-Type), allowlist MIME, limită dimensiune, respinge SVG (XSS) sau servește-l cu `Content-Disposition: attachment` + CSP | 0.5 zi | P1 |

---

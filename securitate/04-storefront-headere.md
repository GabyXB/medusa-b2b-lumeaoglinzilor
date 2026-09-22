> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 6. Application security — Storefront (Next.js) + headere

### 6.1 Security headers — LIPSESC COMPLET
**Stare:** `storefront/next.config.js` **nu are** funcție `headers()`. Zero CSP, HSTS,
X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.

**Risc:** clickjacking (site-ul în `<iframe>` pe pagină de phishing), MIME sniffing, XSS fără
niciun strat de mitigare (CSP), downgrade HTTP, leak de referrer către terți.

**Recomandare (P0)** — adaugă în `next.config.js` `async headers()` (sau, mai bine, în reverse
proxy ca să acopere și Admin-ul):

| Header | Valoare propusă | Note |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | doar după ce HTTPS e 100% stabil |
| `Content-Security-Policy` | `default-src 'self'; img-src 'self' data: https://<media-host>; script-src 'self' 'unsafe-inline' <cloudflare/analytics dacă e> ...; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://secure.payu.ro; object-src 'none'` | **de calibrat** — Next are inline scripts; ideal cu nonce. Începe cu `Content-Security-Policy-Report-Only` + endpoint de raportare, apoi enforce |
| `X-Frame-Options` | `DENY` | redundant cu `frame-ancestors` dar bun pt. browsere vechi |
| `X-Content-Type-Options` | `nosniff` | |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(self "https://secure.payu.ro")` | |
| `Cross-Origin-Opener-Policy` | `same-origin` | |
| `X-DNS-Prefetch-Control` | `off` | |

Pentru **Admin** (servit de backend): aceleași headere via reverse proxy; CSP-ul Admin e mai
strict (nu are nevoie de domenii terțe).

**Efort:** 1 zi (CSP-ul cere iterație cu Report-Only ~1 săptămână în paralel).

### 6.2 CSRF / SameSite
**Stare:** Medusa folosește Bearer token JWT + opțional sesiune cookie. Storefrontul (server
actions Next) ține tokenul în cookie (`_medusa_jwt` de regulă). `SameSite` de confirmat.

**Risc:** dacă autentificarea se bazează pe cookie trimis automat și nu există token anti-CSRF sau
`SameSite`, un site terț poate declanșa acțiuni (creare comandă, schimbare adresă).

**Recomandare (P0/P1):**
- Cookie-uri auth: `HttpOnly`, `Secure`, `SameSite=Lax` (minim) sau `Strict` pentru admin.
- Preferă `Authorization: Bearer` (nu se trimite cross-site automat) pentru apeluri din server actions.
- Pentru mutații declanșate de formular: verifică `Origin`/`Referer` header server-side.
- CORS strict (§5.2) e prima linie.
- **Efort:** 0.5 zi audit + fix.

### 6.3 `next.config.js` — alte observații
| Item | Stare | Risc | Recomandare | Prio |
|---|---|---|---|---|
| `typescript: { ignoreBuildErrors: true }` | Activ | Erori de tip (inclusiv de securitate: `any` pe input) trec în prod | Rezolvă erorile, apoi `false`. Măcar rulează `tsc --noEmit` în CI ca gate | P1 |
| `logging.fetches.fullUrl: true` | Activ | URL-uri complete (cu query params, potențial token) în loguri | `false` în prod | P1 |
| `images.remotePatterns` cu `*.s3.*.amazonaws.com`, `github.com` | Larg | Next Image proxy poate fi folosit ca open proxy / SSRF limitată / abuz bandă | Restrânge la exact host-ul de media folosit | P2 |
| `eslint` în build | De verificat `next.config` / `package.json` | — | `next lint` ca gate CI | P2 |

### 6.4 Storefront middleware (`src/middleware.ts`)
**Stare:** rulează pe Edge, face `fetch` la backend cu `x-publishable-api-key`, setează cookie
`_medusa_cache_id` (UUID). `matcher` exclude `api`, `_next`, assets.

**Risc:** minor. `_medusa_cache_id` fără `HttpOnly`/`Secure`/`SameSite` explicit. Cache poisoning
pe `regionMap` dacă backendul răspunde manipulat (dar e propriul backend).

**Recomandare (P2):** adaugă `{ httpOnly: true, secure: true, sameSite: 'lax' }` la `cookies.set`.
Gestionează erorile de `fetch` (dacă backendul e jos, middleware aruncă → tot site-ul 500).
**Efort:** 0.25 zi.

### 6.5 XSS  *(cerut explicit)*
**Stare:** storefront React 19 + Next 15 → escaping automat al `{expr}`. **`dangerouslySetInnerHTML`
NU apare în codul sursă** (`storefront/src`, `backend/src`) — doar în artefacte `.next` (framework).
Bine.

**Vectori rămași de verificat:**
| Vector | Risc | Verificare / mitigare | Prio |
|---|---|---|---|
| Conținut paginilor legale (`legal-page`) dacă e randat ca HTML | XSS stocat dacă un admin compromis / editor injectează `<script>` | Randează ca Markdown sanitizat (nu HTML brut), sau `DOMPurify` dacă e HTML. Confirmă cum e randat acum (task 05) | P0 |
| Mesaje quote / note / nume firmă / nume produs în Admin | XSS stocat în panoul Admin (React escapează, dar atenție la orice `innerHTML`, `dompurify` lipsă, librării de tabele) | Grep în `src/admin` după `innerHTML`, `dangerouslySetInnerHTML`; menține escaping | P1 |
| PDF facturi (dacă generare din HTML template) | Injection în PDF / SSRF prin `<img src>` extern în template | Template cu date escapate, fără resurse remote, renderer izolat | P1 |
| Email templates (`smtp-notifications/templates.ts`) | HTML injection în email (nume/adresă client nesanitizate în template) | Escape HTML pe toate variabilele interpolate în template email | P1 |
| Parametri URL reflectați (mesaje de eroare, search) | XSS reflectat | React acoperă; evită `dangerouslySetInnerHTML` pe orice vine din `searchParams` | P0 |
| SVG upload servit inline | XSS | Servește uploads cu `Content-Disposition: attachment` + `Content-Security-Policy: sandbox`; sau blochează SVG | P1 |
| CSP ca plasă de siguranță | — | vezi §6.1 — cea mai bună mitigare generală XSS | P0 |

**Efort:** 1 zi audit + fix pe template-uri email/PDF/legal.

### 6.6 Dependențe & supply chain
**Stare:** `pnpm` 10, lockfile prezent în ambele servicii. Fără `pnpm audit` documentat, fără
Dependabot/Renovate (repo nu e pe Railway CI vizibil).

**Risc:** CVE într-o dependență tranzitivă (sute de pachete); pachet compromis (typosquatting,
maintainer hijack) livrat la `pnpm install`.

**Recomandare:**
| Măsură | Detaliu | Efort | Prio |
|---|---|---|---|
| `pnpm audit` | Rulează acum în `backend/` și `storefront/`; rezolvă `high`/`critical`. Repetă săptămânal | 0.5 zi inițial | P0 |
| Renovate / Dependabot | Automat PR-uri de update; grupate, cu changelog | 0.5 zi | P1 |
| Lockfile frozen la deploy | `pnpm install --frozen-lockfile` — nicio schimbare surpriză | 0.1 zi | P0 |
| `pnpm config set audit-level` + CI gate | Build-ul pică la vulnerabilitate critică | 0.25 zi | P1 |
| Verificare integritate | pnpm verifică deja checksum din lockfile; păstrează lockfile-ul în git, review la modificări | — | P0 |
| Minimizare | Elimină dependențe nefolosite (`depcheck`) | 0.5 zi | P2 |
| SBOM | `pnpm licenses list` / CycloneDX pentru inventar | 0.5 zi | P2 |
| Fixare versiune Node/pnpm | `engines` în package.json + `.nvmrc`; aceleași versiuni dev/prod | 0.1 zi | P1 |
| `NODE_OPTIONS`, `--frozen`, fără `postinstall` scripts neștiute | `pnpm config set enable-pre-post-scripts false` sau review scripturilor | 0.25 zi | P2 |

### 6.7 Expunere erori / stack traces
**Stare:** `key-exchange/route.ts` întoarce `res.status(500).json({ error: error.message })` —
mesaj de eroare brut către client. Medusa în general ascunde stack-urile în prod dacă
`NODE_ENV=production`, dar de confirmat pentru toate rutele custom.

**Risc:** leak de detalii interne (căi de fișier, versiuni, structură DB, mesaje ORM) → recon
pentru atacator.

**Recomandare (P0):**
- `NODE_ENV=production` obligatoriu în prod (afectează și optimizări).
- Rute custom: `catch` → loghează intern complet, răspunde cu mesaj generic + `request_id`.
- Error handler global care nu scurge stack-uri.
- Dezactivează `x-powered-by` (Next: `poweredByHeader: false`; Express: `app.disable('x-powered-by')`).
- Pagini de eroare custom (404/500) fără detalii.
- **Efort:** 0.5 zi.

---

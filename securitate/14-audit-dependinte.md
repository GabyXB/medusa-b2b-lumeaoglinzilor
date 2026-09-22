> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Faza 3.7 (`pnpm audit`) + 3.8 (SSRF) din `planificare.md`. Legătură: §6.6
> (`04-storefront-headere.md`), §5.6/§5.7 (`03-backend.md`).

# 14. Audit dependințe (`pnpm audit`) + SSRF — 2026-09-10

## 0. Rezumat

| | backend | storefront |
|---|---|---|
| critical | 0 | **2** (ambele `next` — rezolvate) |
| high | 50 | 56 |
| moderate | 40 | 37 |
| low | 7 | 6 |

**Reparat în acest pas (P0):**
- `storefront`: `next` + `eslint-config-next` `15.5.18` → **`15.5.25`**.
- `backend`: `nodemailer` `9.0.5` → **`9.1.1`** (`^9.0.5` → `^9.1.1` în `package.json`).

**Restul (~100 high) = aproape integral tooling de build/dev transitiv** — nu se
încarcă în procesul de producție. Plan de remediere mai jos (§3), de programat de owner
ca un pas separat, cu ciclul de testare din §4.

**SSRF (3.8): niciun vector exploatabil găsit** — detalii §5.

---

## 1. CRITICAL — `next@15.5.18` (rezolvat)

Trei avize care se aplicau versiunii instalate:

| Aviz | Impact | Relevanță aici |
|---|---|---|
| Unauthenticated **RCE pe servere Windows** | Execuție cod la distanță, fără autentificare | 🔴 **Maximă** — deployment-ul e self-hosting pe Windows |
| **SSRF** în Server Actions pe servere custom + în rewrites (destination hostname controlat de atacator) | Cereri server-side către ținte alese de atacator | Medie — nu folosim rewrites cu hostname dinamic, dar Server Actions da |
| **RCE** în Image Optimization API cu fișiere AVIF | Execuție cod prin `/_next/image` | Medie — `remotePatterns` deja restrâns (Faza 2.3), dar patch-ul e necesar |

**Acțiune:** bump la `15.5.25` (ultima linie 15.5.x; patched `>=15.5.24`). Rămâne pe
minor-ul 15.5 — fără salt de major/minor, risc de regresie minim. `next@16.x` există
dar e un upgrade separat, de evaluat ulterior.

---

## 2. HIGH runtime (transitive) — recomandate, neurgente

Nu se pot repara prin bump direct (vin prin dependințe de-ale altor pachete). Se
rezolvă cu `pnpm.overrides` / `resolutions` — **de aplicat împreună, cu testare** (§4).

| Pachet | Prin | Problemă | Fix propus |
|---|---|---|---|
| `axios` (11 avize) | `medusajs-launch-utils` (wrapper de boot `await-backend` / `launch-storefront`) | proto-pollution, leak `Proxy-Authorization` la redirect, ReDoS, MITM via `config.proxy` | `overrides: { axios: ">=1.15.1" }` în **ambele** proiecte. Rulează doar la boot, nu per-request → risc practic redus. |
| `multer` (3 avize) | `@medusajs/medusa` | DoS la upload (field names, FD leak) | `overrides: { multer: ">=2.3.0" }` în backend. Upload-ul de fișiere e în Admin (autentificat). |
| `form-data` | `axios` → `medusajs-launch-utils` | CRLF injection în multipart | se rezolvă odată cu `axios` (sau `overrides: { "form-data": ">=4.0.6" }`). |
| `sharp@^0.33.5` | dependință **directă** storefront (+ `next`) | CVE-uri moștenite libvips/libheif | bump direct `sharp` la `^0.34` (sau `^0.35`) în `storefront/package.json`. `next` își aduce propriul `sharp` — de verificat că nu apar 2 versiuni. |

## 2.1 HIGH build/dev-only — accept, monitorizare

Nu ajung în bundle-ul de producție și nu rulează în serverul live. Se remediază
natural la upgrade-urile de tooling (Next / Medusa CLI / ESLint / Jest / Babel).

`minimatch`, `brace-expansion`, `browserslist`, `js-yaml`, `postcss`, `nanoid`,
`picomatch`, `glob`, `rollup`, `vite`, `serialize-javascript`, `flatted`, `fast-uri`,
`immutable`, `lodash` (via `@graphql-codegen`), `jws` (via `@medusajs/cli`),
`path-to-regexp` (via `@medusajs/test-utils`).

Opțional, pentru a curăța zgomotul din audit: `overrides` pe `brace-expansion >=2.1.2`
și `minimatch >=3.1.3` (ReDoS clasic, foarte răspândit tranzitiv, low-risk override).

---

## 3. Plan de remediere pentru rest (owner, pas separat)

1. **Pass „overrides runtime"** — adaugă în `pnpm.overrides` (backend + storefront):
   `axios >=1.15.1`, `form-data >=4.0.6`, `multer >=2.3.0` (backend), și bump direct
   `sharp` la `^0.34` în storefront. Apoi **ciclul de testare §4**.
2. **Pass „curățenie tooling"** (opțional) — `overrides` pe `brace-expansion` +
   `minimatch`. Ciclul §4 (mai ales build-urile).
3. **Upgrade Next 16** — proiect separat (breaking changes posibile), nu în lotul de securitate.
4. **Recurent** — vezi §6.

---

## 4. CICLU DE TESTARE după o schimbare de dependințe

> De rulat integral după **fiecare** pas din §3 (și e cel executat acum pentru
> bump-ul `next` + `nodemailer`). Ordine: întâi backend, apoi storefront.
> Backup înainte: `package.json` + `pnpm-lock.yaml` ale proiectului atins
> (procesul din `ROLLBACK.md`).

### 4.1 Backend
```bash
cd backend
pnpm install                       # lockfile în sync
npx tsc --noEmit                    # 0 erori
pnpm build                          # medusa build + postBuild — trebuie să treacă
pnpm medusa exec ./src/scripts/<orice script no-op>.ts   # boot-check: modulele + middleware-urile se încarcă
# dacă există DB de test:
pnpm test:unit
pnpm test:integration:modules
```
Manual, cu backend-ul pornit (`pnpm dev`):
- Admin se încarcă la `http://localhost:9000/app`, login OK.
- O comandă de test → se generează **factura PDF** + se trimite **emailul de confirmare**
  (atinge `nodemailer` — verifică în MailHog / logurile SMTP).
- Un upload de fișier în Admin (imagine produs) funcționează (atinge `multer`, dacă s-a schimbat).

### 4.2 Storefront
```bash
cd storefront
pnpm install
npx tsc --noEmit                    # 0 erori
pnpm lint                           # next lint — fără erori noi
pnpm build                          # await-backend + next build — trebuie să treacă
```
Manual, cu ambele pornite (`pnpm dev`):
- Pagina principală + o pagină de produs + `/store` se randează, **imaginile de produs
  se încarcă** (atinge `sharp` / `next/image`).
- Flux checkout complet: adaugă în coș → adrese → livrare → (plată mock) → comandă plasată.
- Login + register + „resetare parolă" (atinge Server Actions Next).
- `middleware.ts`: acces pe `/` fără prefix de țară → redirect corect la `/ro`.
- Fără erori în consola browserului / în terminalul `next`.

### 4.3 Regresie securitate (rapid)
- `curl -I http://localhost:8000/ro` → cele 6 headere de securitate încă prezente (Faza 2.3).
- `pnpm audit` (ambele) → numărul de `critical` / `high` a **scăzut**, niciunul nou.

### 4.4 La final
- Actualizează: `ROLLBACK.md`, `planificare.md`, `testare.md` §2.0, `documentatie/19` §31,
  acest fișier (§0 + tabelul din §2).

### 4.5 Rezultatul rulării pentru bump-ul `next` + `nodemailer` (2026-09-10)

| Verificare | Backend | Storefront |
|---|---|---|
| `tsc --noEmit` | ✅ 0 erori | ✅ 0 erori |
| build (`pnpm build` / `next build`) | ✅ | ✅ (toate rutele, inclusiv pagini legale) |
| `next lint` | — | ✅ (2 warning-uri preexistente `exhaustive-deps`, 0 erori) |
| boot-check (`pnpm medusa exec`) | ✅ module + middleware OK, `nodemailer` 9.1.1 loadable | — |
| `pnpm test:unit` | ✅ 18/18 (4 suites) | — |
| `pnpm test:integration:*` | ⏭ sărit — nu există DB de test în acest mediu | — |
| re-`pnpm audit` | critical 0→0 · high 50→49 (`nodemailer` 0 avize) | **critical 2→0** · high 56→52 · moderate 37→31 |

**Verificat suplimentar live 2026-09-10** (storefront repornit cu `next@15.5.25`):
`/ro` + `/ro/store` + `/ro/account` + `/ro/search` + paginile legale + `/cookie-settings`
= toate 200; PDP = 200; **optimizarea de imagini `/_next/image` = 200, PNG real 1200px**
(sharp funcțional pe next 15.5.25); headerele de securitate intacte; linkurile legale din
register + bannerul de cookie prezente în HTML. Detalii: `testare.md` §2.0.1.

**Rămas de făcut manual în browser** (interacțiune reală): submit checkout end-to-end cu
plată + emailul de confirmare comandă (nodemailer), submit register cu bifă, click în
bannerul de cookie + persistență, widget-ul Admin „Cont client".

---

## 5. SSRF (3.8) — analiză

**Concluzie: niciun vector SSRF exploatabil.**

Toate cererile HTTP server-side pleacă spre host-uri **fixe**, cu base URL din env sau
constante — clientul nu poate schimba host-ul:

| Loc | Host | Sursă URL |
|---|---|---|
| `modules/fx-rate/bnr-client.ts` | `curs.bnr.ro` | constantă |
| `lib/hibp.ts` | `api.pwnedpasswords.com/range/<prefix>` | `<prefix>` = primele 5 caractere hex din SHA-1(parolă) — **nu** poate schimba host-ul |
| `modules/colete-online/client.ts` | `api.colete-online.ro` / `auth.colete-online.ro` | constante; parametrii (județ/oraș) merg doar în query string, validați |
| `lib/umami.ts`, `api/admin/analytics/*` | `UMAMI_*` | env (config server) |
| `lib/storage-config.ts` | `S3_*` / `MINIO_*` | env |
| `modules/search/client.ts` | `MEILISEARCH_*` | env |
| `workflows/invoice/steps/generate-invoice.ts` | `invoice.pdf_url` re-fetch | `file.url` setat de modulul File la upload — **nu** e input de user |
| storefront `middleware.ts`, `lib/data/*` | `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | env |
| `next/image` (`/_next/image?url=`) | doar host-uri din `remotePatterns` | restrâns în Faza 2.3 |

Parametrii `fetchImpl` din `hibp.ts` / `bnr-client.ts` / `search/client.ts` sunt
**puncte de injecție pentru teste** (DI), nu input de rețea.

**Recomandare minoră (defense-in-depth, nu SSRF):** `company.logo_url` este
`z.string().optional()` fără constrângere de format (`api/{admin,store}/companies/validators.ts`).
Valoarea e **stocată și randată ca `<img src>`**, niciodată fetch-uită server-side —
deci nu e SSRF; dar o valoare `javascript:` / `data:` ar fi respinsă mai curat cu
`z.string().url()` + gardă `^https?://`. De prins la un viitor pas de validare.

---

## 6. Proces recurent (P1)

- `pnpm audit` în backend + storefront **înainte de fiecare deploy** + lunar.
- La deploy: `pnpm install --frozen-lockfile` (fără rezolvări noi neintenționate).
- De activat pe repo: Renovate sau Dependabot (grupat, cu CI) — vezi `07-operare-logging-cicd.md`.
- `critical` → patch imediat; `high` runtime → în ≤ 1 săptămână; `high` dev-only → la
  următorul upgrade de tooling.

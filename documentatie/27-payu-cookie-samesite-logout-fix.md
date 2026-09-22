## §39 — Fix real #3 PayU: delogare la întoarcerea din plată (`SameSite=Strict`) (2026-09-17)

Al treilea bug real găsit la testarea manuală task 34 (vezi `documentatie/25-payu-payment-provider.md`
pt bug-urile #1 „pagina de retur" și #2 „cookie coș stale"; `documentatie/26-fix-crash-free-shipping-layout.md`
pt crash-ul incidental nelegat de PayU).

**Simptom**: după o plată PayU, la revenirea pe site (click pe „continuă" din
pagina PayU), clientul aparent „era delogat" — butonul „Comenzile mele" arăta
formularul de login în loc de dashboard.

**Cauză, demonstrată direct din documentația oficială PayU** (`developers.payu.com/europe/docs/payment-flows/`,
verificată live cu TinyFish, nu doar din mirror-ul local `payu_docs/`): fluxul
real e `site → PayU (rezumat comandă) → banca (3DS) → PayU → continueUrl (site)`
— o navigare cross-site cu mai multe hop-uri, terminată printr-un click efectiv
al clientului pe un link din pagina PayU (confirmat de owner: „am apăsat să
continui"). Aceasta e o navigare top-level GET, cross-site, genuină — **nu un
artefact al unui browser anume** (verificat că se întâmplă identic în mai multe
browsere, nu doar Brave, cum s-a suspectat inițial).

`_medusa_jwt` și `_medusa_cart_id` erau ambele setate cu `sameSite: "strict"`
(`storefront/src/lib/data/cookies.ts`). Un cookie `Strict` NU se trimite deloc
pe o navigare top-level cross-site — comportament standard, aplicat identic de
orice browser modern. Deci cererea de aterizare pe `/order/payu-return` sosea
FĂRĂ `_medusa_jwt`; `(main)/layout.tsx` apela `retrieveCustomer()` și primea
`null` pt acel render. Router Cache-ul client-side al Next.js App Router
reutilizează layout-ul comun (nu-l re-execută la fiecare navigare client-side
ulterioară), deci starea „delogat" persista și la click-ul următor pe „Comenzile
mele" — client-ul trebuia să se logheze din nou.

**Fix**: `sameSite: "strict"` → `"lax"` pt ambele cookie-uri
(`setAuthToken`/`setCartId` din `cookies.ts`). `Lax` tot blochează cookie-ul pe
cereri cross-site care schimbă starea (POST/PUT/DELETE — cazul relevant pt
CSRF), dar îl permite pe navigări GET top-level ca asta — e chiar valoarea
implicită Chrome pt cookie-uri fără `SameSite` explicit, deci o alegere
standard, nu o relaxare reală de securitate.

**Notă operațională**: cookie-urile deja setate în browsere (din sesiuni
dinainte de fix) rămân `Strict` până la următoarea reautentificare/recreare a
coșului — atributul nu se poate schimba retroactiv pe un cookie existent.
Pt retest, owner trebuie fie să se relogheze, fie cookie-ul se va reseta
natural la următorul login/checkout nou.

**Fișier modificat**: `storefront/src/lib/data/cookies.ts` (2 funcții).
Verificat: `tsc --noEmit` curat.

Rollback: `rollback/39-payu-cookie-samesite-logout-fix.md`.

## §40 — Audit de securitate SCA/SAST/DAST (fără agenți AI) + fix `axios` (2026-09-17)

Prima rulare efectivă a mediului de pentest pregătit anterior (`security_audit.md`):
`pnpm audit`/`trivy fs`/`retire` (SCA), `semgrep`/`gh codeql` (SAST), `nikto`/`nuclei`/
`zap-baseline.py` (DAST) — pe `backend` și `storefront`, doar contra `localhost`.
Agenții AI (PentAGI, PentestGPT) intenționat neexecutați (cer chei LLM). Raport complet:
`report_2026-09-17.md` la rădăcina proiectului.

**Rezultat**: nicio vulnerabilitate critică/exploatabilă direct confirmată. 3 găsiri
semgrep + 3 găsiri CodeQL, toate verificate manual și confirmate **fals-pozitive**
(credențiale sandbox publice PayU, JSON-LD deja escapat corect, `htmlToText` folosit doar
pt alternativa text/plain a emailului — nu e re-randat ca HTML, SHA-1 în `hibp.ts` e
cerut de protocolul k-anonymity al Have I Been Pwned, nu folosit pt parole stocate).
`trivy`: 0 secrete, 0 misconfigurări. `nuclei`: 0 potriviri (7036 template-uri) pe ambele
servicii. ZAP baseline: 0 FAIL pe ambele, doar WARN minore (headere opționale).

**Singurul fix real aplicat**: `axios@1.12.2` (vulnerabil — prototype pollution, SSRF via
bypass NO_PROXY, leak `Proxy-Authorization`) venea transitiv din
`medusajs-launch-utils@0.0.18` (pachetul de `init-backend`/`await-backend`/
`launch-storefront`, shared între `backend` și `storefront`). Upstream a fixat deja în
`0.1.0` (bump intern `axios` → `^1.20.0`; diff verificat manual: doar bump-uri de
dependințe + redactare mesaje de eroare la log, nicio schimbare de comportament CLI).

**Fișiere modificate**: `backend/package.json` + `storefront/package.json`
(`"medusajs-launch-utils": "0.0.18"` → `"0.1.0"`), urmat de `pnpm install` în ambele
(regenerează `pnpm-lock.yaml`). Verificat: `pnpm audit` confirmă `axios@1.12.2` eliminat
din ambele lockfile-uri (93→63 advisories backend, 89→59 storefront — restul rămase sunt
doar în devDependencies de build/test, fără expunere la runtime). Binarul
`medusajs-launch-utils` testat manual (`awaitBackendReady.js`) — funcționează identic.

Rollback: `rollback/29-axios-launch-utils-bump.md`.

## §41 — Retest DAST cu poarta SITE_ACCESS dezactivată + fix soft-404 (`middleware.ts`) (2026-09-17)

Continuă §40. La cerere, am dezactivat temporar `SITE_ACCESS_ENABLED` (`.env.local`) și
am reluat DAST-ul (nikto/nuclei/zap) contra storefront-ului "ca după lansare" (fără gate
de PIN). nuclei + ZAP: la fel de curate ca înainte (0 potriviri / 0 FAIL). nikto a
descoperit ceva real: orice cale necunoscută **cu punct** (`/events5.nsf`, `/bigconf.cgi`
etc.) returna **HTTP 200** cu conținutul paginii "not found" în loc de 404 — cauza fiind
`middleware.ts:195` (`pathname.includes(".")` prea permisiv, lăsa segmentul necunoscut să
devină literal valoarea `[countryCode]`, iar homepage-ul nu validează acel parametru,
spre diferență de pagina de produs care apelează `notFound()`).

**Fix**: `pathname.includes(".")` → regex cu listă explicită de extensii
(`txt|xml|json|ico|jpg|jpeg|png|webp`), acoperind exact fișierele reale de la rădăcina
`app/` (`robots.ts`, `sitemap.ts`, `opengraph-image.jpg`, `twitter-image.jpg`,
`llms.txt/`). Orice altă cale cu punct trece acum prin fluxul normal de redirect + 404.

**Verificat**: `tsc --noEmit` curat · `/events5.nsf` → 307→`/ro/events5.nsf`→404 (corect,
înainte era 200) · `/robots.txt` + `/sitemap.xml` tot 200 (bypass păstrat) · poarta PIN
re-activată și storefront restartat, confirmat comportament original (`/`→`/site-access`).
Raport complet: `report_2026-09-17.md` §3 (retest) + §7 (fix).

**Fișier modificat**: `storefront/src/middleware.ts` (1 condiție). Fișier config
modificat temporar și restaurat: `storefront/.env.local` (`SITE_ACCESS_ENABLED`
false→true, doar pt durata retestării).

Rollback: `rollback/30-soft-404-middleware-fix.md`.

## §42 Fix autocompletare adresă checkout (clienți logați) + curățare i18n RO

Pornit de la reclamația proprietarului: design storefront prea simplu/neintuitiv, string-uri
EN sub `/ro`, și datele nu se completează automat la checkout pentru clienți care au mai
comandat. Partea de design urmează separat via `/impeccable` (P1/P2 rămase din `critici.md`);
aici doar cele două bug-uri concrete, verificate prin agent de investigație read-only.

**Bug A (cauza principală a lipsei de autocompletare)**: `retrieveCustomer()`
(`storefront/src/lib/data/customer.ts`) cerea explicit `fields: "*employee, *orders"` la
`/store/customers/me` — în Medusa v2 un `fields` explicit înlocuiește setul implicit, deci
`customer.addresses` venea mereu `undefined`. `shipping-address-form/index.tsx` făcea
`customer?.addresses.filter(...)` (doar `customer` era optional-chained), care arunca
`TypeError` la render și rupea complet efectul de autocompletare + dropdown-ul de adrese
salvate. Afecta orice client logat (consumer sau angajat companie), nu doar B2B.
**Fix**: adăugat `*addresses` la `fields`; `customer?.addresses?.filter(...)`.

**Nu e reparat în acest task** (semnalat, nu urgent): `billing-address-form/index.tsx` nu are
deloc fallback pe adresele salvate ale clientului — se completează doar din
`cart.billing_address`. Rămâne pe backlog dacă proprietarul îl cere separat.

**i18n**: 4 string-uri hardcodate în engleză sub `/ro`, găsite printr-o trecere nouă (nu cea
din `critici.md`, deja parțial rezolvată):
- `skeleton-account-button/index.tsx` — "Log in" vizibil la fiecare încărcare de pagină
  (pre-hidratare), acum `t("logIn")` din namespace-ul `Account` (cheie deja existentă).
- `approved-list.tsx` / `pending-list.tsx` / `rejected-list.tsx` (approval-requests-admin-list)
  — toate trei aveau `<Text>No requests</Text>` hardcodat; cheie nouă `Approvals.noRequests`
  adăugată în `messages/{ro,en}/account.json`, folosită via `getTranslations("Approvals")`.

**Verificat**: `npx tsc --noEmit` (storefront) curat; JSON-urile editate validate cu
`JSON.parse`.

**Fișiere modificate (8)**: `storefront/src/lib/data/customer.ts`,
`storefront/src/modules/checkout/components/shipping-address-form/index.tsx`,
`storefront/src/modules/skeletons/components/skeleton-account-button/index.tsx`,
`storefront/src/modules/account/components/approval-requests-admin-list/{pending,approved,rejected}-list.tsx`,
`storefront/messages/{ro,en}/account.json`.

Rollback: `rollback/40-checkout-autofill-i18n-fix.md`.

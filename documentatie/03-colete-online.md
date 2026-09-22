> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 8. Colete Online — client HTTP + căutare județ/oraș (Faza 2 din `roadmap.md`, checkpoint 1)

Primul pas din implementarea livrării prin Colete Online (agregator de curierat RO). Scop **doar dev/staging** — nicio integrare cu API-ul de producție în acest checkpoint, la cererea explicită de a lucra izolat de producție.

### Ce s-a construit

| Fișier | Rol |
|---|---|
| `backend/src/lib/romanian-counties.ts` | **Nou.** Listă statică, cele 41 de județe + București — date administrative fixe, nu se schimbă, deci nu are rost un apel extern pentru ele. |
| `backend/src/modules/colete-online/client.ts` | **Nou.** `ColeteOnlineClient` — autentificare OAuth2 client_credentials (doar staging), token cache-uit prin modulul de Cache al Medusa (Redis dacă `REDIS_URL` e setat, altfel in-memory), metoda `searchCity(county, needle)`. |
| `backend/src/modules/colete-online/index.ts` | **Nou.** Factory `createColeteOnlineClient(container)` — nu e un `Module()` înregistrat (nu are modele de date încă), doar cablează clientul la cache+logger din container. |
| `backend/src/api/store/colete-online/counties/route.ts` | **Nou.** `GET /store/colete-online/counties` — servește lista statică. |
| `backend/src/api/store/colete-online/cities/route.ts` | **Nou.** `GET /store/colete-online/cities?county=&q=` — proxy către Colete Online, cu cache 24h (`ICacheService`), fără să expunem `clientSecret` către storefront. |
| `backend/src/api/store/colete-online/middlewares.ts` | **Nou.** Validare Zod pe query (`county` obligatoriu, `q` minim 2 caractere). |
| `backend/src/api/store/middlewares.ts` | **Modificat** — înregistrare rute noi (backup în `rollback/colete-online-phase1/`). |
| `backend/.env.template` | **Modificat** — secțiune nouă comentată `COLETE_ONLINE_*` (backup în `rollback/colete-online-phase1/`). |

### Sursa informațiilor despre API (fără acces la docs oficiale)

Documentația oficială (`docs.api.colete-online.ro`) e un SPA randat în JS, inaccesibil prin fetch simplu (confirmat din nou — nici cu Chrome deschis nu s-a putut extrage conținutul, pagina afișează doar titlul fără JS executat corect la research). Shape-ul API-ului (auth, base URL staging/producție, endpoint-uri) a fost dedus din librăria terță de referință [`ag84ark/colete-online-ro-php`](https://github.com/ag84ark/colete-online-ro-php) (auth: `POST https://auth.colete-online.ro/token`, client_credentials, token ~2h; base staging: `https://api.colete-online.ro/v1/staging`; căutare oraș: `GET /search/city/{countryCode}/{county}/{needle}`).

**Descoperire importantă, diferă de planul din roadmap:** API-ul Colete Online **nu are un endpoint de tip „listă orașe pentru un județ"** — `searchCity` cere obligatoriu un `needle` (text). Nu poți popula un dropdown complet de orașe doar din județ, ca în plan. Adaptare: județul rămâne dropdown (listă statică), dar orașul devine **typeahead** (căutare pe măsură ce utilizatorul tastează), nu un al doilea dropdown pre-populat. Rămâne de implementat în storefront.

### Netestat live

Fără `COLETE_ONLINE_CLIENT_ID`/`COLETE_ONLINE_CLIENT_SECRET` (cont de staging încă neconfigurat), auth-ul real n-a putut fi verificat. Testat doar comportamentul fără credențiale — eroare curată (`unexpected_state`, mesaj clar), nu un stack trace. Câmpurile din răspunsul `searchCity` (`localityName`, `countyName`, `countyCode`) sunt din README-ul librăriei PHP, **neconfirmate** printr-un răspuns real.

**Verificat funcțional** (fără credențiale reale):
- `GET /store/colete-online/counties` → 200, lista completă de județe.
- `GET /store/colete-online/cities?county=Ilfov&q=drag` → `400 invalid_data` dacă lipsește `q`; `unexpected_state` cu mesaj clar dacă lipsesc credențialele.
- `npx tsc --noEmit` — fără erori noi introduse (cele două erori pre-existente din `integration-tests/utils/admin.ts` și `manage-items-section.tsx` nu au legătură cu această schimbare).

### Următorii pași (neterminat)

- Cont Colete Online + credențiale de staging — pas manual, de la utilizator.
- Fulfillment Provider Medusa custom (`calculatePrice`, `createFulfillment`/AWB).
- Hook pe `order.placed`.
- Storefront: cascada județ (dropdown) → oraș (typeahead), integrată în `shipping-address`.

Rollback: vezi `ROLLBACK.md`, secțiunea „Colete Online integration - Phase 1".

## 8b. Colete Online — Fulfillment Provider (Faza 2, checkpoint 2, doar staging)

Am obținut documentația oficială reală (`docs.api.colete-online.ro`, OAS3, salvată local de utilizator) — checkpoint-ul 1 fusese scris fără acces la ea, dedus dintr-o librărie PHP terță. Documentația oficială a scos la iveală două diferențe față de codul scris în checkpoint 1:

1. **Autentificare**: API-ul real cere header `Authorization: Basic base64(clientId:clientSecret)` + body JSON `{"grant_type": "client_credentials"}` — nu `application/x-www-form-urlencoded` cu `client_id`/`client_secret` în body, cum era scris inițial (dedus greșit din librăria PHP).
2. **Răspunsul `searchCity`**: e `{"data": [...], "pagination": {...}}`, nu un array direct.

Ambele corectate în `client.ts`.

### Ce s-a construit/modificat

| Fișier | Rol |
|---|---|
| `backend/src/modules/colete-online/client.ts` | **Modificat.** Fix auth + fix parsare `searchCity`. Metode noi: `getServices`, `getPrice`, `createOrder`, `getOrderStatus`, `getAwbDocument` (binar). Cache-ul de token e acum opțional (`ICacheService` dacă e disponibil — cazul rutelor store; altfel caching în memoria instanței — cazul fulfillment provider-ului, care nu primește `cache` din containerul Medusa). |
| `backend/src/modules/colete-online/fulfillment-service.ts` | **Nou.** `ColeteOnlineFulfillmentService extends AbstractFulfillmentProviderService` — `getFulfillmentOptions` (din `/service/list`), `calculatePrice`, `validateFulfillmentData` (calculează greutatea/dimensiunile pachetului din coș, le salvează pe `data` pentru `createFulfillment`), `createFulfillment` (creează AWB real), `cancelFulfillment` (no-op documentat — API-ul Colete Online **nu are endpoint de anulare comandă**, confirmat din doc-ul oficial). |
| `backend/src/modules/colete-online/index.ts` | **Modificat.** Export default devine `ModuleProvider(Modules.FULFILLMENT, { services: [ColeteOnlineFulfillmentService] })`, păstrând `createColeteOnlineClient` pentru rutele store existente. |
| `backend/medusa-config.ts` | **Modificat.** Bloc nou `[Modules.FULFILLMENT]`, cu providerul `manual` păstrat explicit alături de `colete-online`. |
| `backend/.env.template` | **Modificat.** Secțiune nouă `COLETE_ONLINE_SENDER_*` — adresa fixă de expediere a magazinului, obligatorie pe fiecare cerere către Colete Online (API-ul nu are alt mod de a afla adresa expeditorului). |

### Limitare de adresă — REZOLVAT (2026-08-27, secțiunea 15)

Vezi secțiunea 15: câmp separat „Număr" la checkout + fix la maparea București + tratare grațioasă „fără preț". Testat live pe API-ul de staging.

### Netestat live (istoric)

La momentul checkpoint-ului 2, fără credențiale de staging în `.env`. Ulterior userul le-a adăugat; testarea live e acoperită de secțiunea 15.

### Următorii pași

- Adăugare `COLETE_ONLINE_CLIENT_ID`/`COLETE_ONLINE_CLIENT_SECRET`/`COLETE_ONLINE_SENDER_*` reale în `.env` (manual, de la utilizator) — apoi test live: creare fulfillment pe o comandă reală din Admin, verificare AWB generat.
- Endpoint admin de descărcare AWB (peste `client.getAwbDocument()`).
- Webhook status live — rămâne pentru go-live (necesită endpoint public, nu are sens pe `localhost`).

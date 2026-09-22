# Fulfillment: Colete Online

## What it is

**Colete Online** (`api.colete-online.ro`) is a Romanian courier-aggregator API: a single API surface that fronts multiple physical couriers (the setup script comment names DPD, Cargus, FanCourier as examples pulled from its live `/service/list` response — this project does **not** integrate with any courier's API directly). One account with Colete Online gives access to quoting, booking and tracking across all couriers it aggregates, instead of building and maintaining a separate integration per courier.

No official Medusa fulfillment plugin exists for it, so it's implemented as a custom Medusa v2 fulfillment provider module:

```
backend/src/modules/colete-online/
  client.ts               — low-level HTTP client for the Colete Online API
  fulfillment-service.ts  — AbstractFulfillmentProviderService implementation Medusa calls
  status.ts                — order-status → delivery-state classifier
  index.ts                 — ModuleProvider registration + a factory for request-scoped clients
```

Registered in `backend/medusa-config.ts`:

```ts
[Modules.FULFILLMENT]: {
  resolve: "@medusajs/medusa/fulfillment",
  options: {
    providers: [
      { resolve: "@medusajs/medusa/fulfillment-manual", id: "manual" },
      { resolve: "./src/modules/colete-online", id: "colete-online" },
    ],
  },
},
```

## ⚠️ Staging-only, by explicit instruction

`client.ts` hardcodes the staging base URL and does **not** call production, even when `COLETE_ONLINE_ENV=production` is set:

```ts
const STAGING_BASE_URL = "https://api.colete-online.ro/v1/staging";
const AUTH_URL = "https://auth.colete-online.ro/token";
```

```ts
if (process.env.COLETE_ONLINE_ENV === "production") {
  this.logger.warn(
    "COLETE_ONLINE_ENV=production is set, but this build only calls the Colete Online staging API - production support isn't implemented yet."
  );
}
```

The code comment is explicit that this was a deliberate instruction ("dev only, no production calls"), not an oversight — but it means **going live requires implementing the production base URL switch**, this isn't just a config flip today. Anyone picking this module up for a production launch should treat that as the first task, not assume `COLETE_ONLINE_ENV=production` already does something.

## The API-docs-vs-live-behavior problem

Several type comments record that the official OAS3 docs at `docs.api.colete-online.ro` don't match what the staging API actually returns, verified by live calls on 2026-08-26:

| Endpoint | Docs say | Live staging returns |
|---|---|---|
| `GET /search/city/...` | `{ data, pagination }` | `{ list, count }` |
| `POST /order/price` | `{ price, service }` | `{ selected, list }` |
| status event `comment` field | `Record<string, string>` (per-locale) | sometimes a plain `string` |

This isn't a one-off note — `status.ts` handles the `comment` mismatch defensively:

```ts
/**
 * `comment` is typed as Record<string, string> (per-locale text), but the
 * staging API has been observed returning it as a plain string instead -
 * Object.values() on a string splits it into individual characters, which
 * silently corrupted both the problem-keyword match and the stored history
 * details. Handle both shapes defensively rather than trusting the type.
 */
function commentValues(comment: ColeteOnlineStatusEvent["comment"]): string[] {
  if (!comment) return [];
  if (typeof comment === "string") return [comment];
  if (typeof comment === "object") return Object.values(comment).filter(Boolean);
  return [];
}
```

**Takeaway for future work on this integration:** don't trust the official docs' response shapes without a live staging call to confirm — this has already caused a real bug (character-splitting of a string comment).

## Client interface (`client.ts`)

`ColeteOnlineClient` wraps six operations, all authenticated via OAuth2 client-credentials:

```ts
async searchCity(county: string, needle: string, opts?): Promise<ColeteOnlineCity[]>
async getServices(type = "domestic"): Promise<ColeteOnlineService[]>
async getPrice(orderBody: OrderBody): Promise<ColeteOnlinePriceQuote>
async createOrder(orderBody: OrderBody): Promise<ColeteOnlineOrderResult>
async getOrderStatus(uniqueId: string): Promise<ColeteOnlineOrderStatus>
async getAwbDocument(uniqueId: string): Promise<ArrayBuffer>
```

### Auth: cached client-credentials token

```ts
private async getAccessToken(): Promise<string> {
  if (this.cache) {
    const cached = await this.cache.get<string>(TOKEN_CACHE_KEY);
    if (cached) return cached;
  } else if (this.memoryToken && this.memoryToken.expiresAt > Date.now()) {
    return this.memoryToken.value;
  }
  // ... POST to AUTH_URL with Basic auth, cache the resulting bearer token
```

Token TTL comes from the auth response's `expires_in` minus a 60s safety margin, or falls back to `TOKEN_TTL_FALLBACK_SECONDS` (observed ~2h lifetime, minus 60s) if the response doesn't include it. When Medusa's `ICacheService` (Redis-backed in production, in-memory otherwise — see [architecture.md](architecture.md)) is available it's used; the fulfillment-provider path doesn't have cache injected (provider constructors only receive `{ logger }`), so it falls back to an in-instance `Map`-based cache there.

A subtle but real gotcha, documented in-code:

```ts
// .trim(): a stray trailing space in COLETE_ONLINE_CLIENT_SECRET in .env
// makes the auth endpoint reject the credentials with 401 invalid_client.
this.clientId = (process.env.COLETE_ONLINE_CLIENT_ID || "").trim();
this.clientSecret = (process.env.COLETE_ONLINE_CLIENT_SECRET || "").trim();
```

### Price quote caching

`getPrice()` is cached for 90 seconds, keyed on route (sender/recipient address) + package weight/dims — deliberately **not** on the specific courier requested:

```ts
// A single delivery-step page load asks for a price quote per courier
// option (one calculatePrice() call each) even though /order/price already
// returns every courier's price in one response - caching collapses those
// into a single upstream call. Also smooths out re-visiting the delivery
// step shortly after. Short-lived since courier rates can change.
const PRICE_CACHE_TTL_SECONDS = 90;
```

This matters operationally: a checkout page rendering 9 shipping options doesn't fire 9 upstream price calls — the first call populates the cache and the other 8 read from it, because `calculatePrice()` in `fulfillment-service.ts` always requests the unfiltered `bestPrice` list regardless of which specific option triggered it.

### Status polling is rate-limited upstream

```ts
/**
 * Colete Online rate-limits this endpoint to one request per hour per
 * uniqueId/awb (documented on the endpoint itself) - callers must not poll
 * a given uniqueId more often than that, or a 429 with a `Retry-After`
 * header is returned.
 */
async getOrderStatus(uniqueId: string): Promise<ColeteOnlineOrderStatus>
```

Any future polling job/subscriber that checks delivery status must respect this — polling more than once/hour per AWB will get 429s.

## Fulfillment provider (`fulfillment-service.ts`)

`ColeteOnlineFulfillmentService extends AbstractFulfillmentProviderService`, identifier `"colete-online"` (combined with the module `id` from config, the full Medusa provider id is `colete-online_colete-online`).

### Price calculation

```ts
async calculatePrice(
  optionData: CalculateShippingOptionPriceDTO["optionData"],
  data: CalculateShippingOptionPriceDTO["data"],
  context: CalculateShippingOptionPriceContext
): Promise<CalculatedShippingOptionPrice> {
  const address = context.shipping_address;
  if (!address) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Colete Online: cannot calculate price without a shipping address.");
  }
  // ... builds an OrderBody from the address + item weights, requesting "bestPrice"
  let quote;
  try {
    quote = await this.client_.getPrice(orderBody);
  } catch (error) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Livrarea nu poate fi calculată pentru această adresă. Verifică strada, numărul, orașul și codul poștal."
    );
  }
  // if a specific courier was requested via optionData.colete_online_service_id,
  // pick that entry out of quote.list instead of quote.selected —
  // and error rather than silently fall back to a different courier's price
  ...
}
```

Any upstream error (unresolvable address, unserviced route, weight out of range) is caught and turned into a Romanian user-facing `MedusaError` instead of a raw 500.

### Fulfillment creation and the missing cancel endpoint

```ts
/**
 * The Colete Online API has no cancel/delete-order endpoint (confirmed from
 * the official OAS3 docs: only /order, /order/price, /order/status/{id},
 * /order/awb/{id} exist for the Order group) - cancelFulfillment is a
 * documented no-op, not an integration gap.
 */
async cancelFulfillment(fulfillment: Record<string, unknown>): Promise<any> {
  this.logger_.warn(
    `Colete Online API has no order-cancellation endpoint - fulfillment ${...} must be canceled manually from the Colete Online account.`
  );
  return {};
}
```

**Operational consequence:** once an AWB is created via `createOrder`, it cannot be cancelled through the API. If an order needs to be cancelled after fulfillment, someone has to log into the Colete Online dashboard/account directly and cancel it there. There's no code path or admin UI action in this repo that does it automatically — that has to stay a manual runbook step for whoever operates the store.

`createReturnFulfillment` similarly just throws `"Colete Online: return fulfillments are not supported yet."` — returns aren't implemented.

### Address mapping — the hardest part of this integration

`mapAddressToRecipient` converts a Medusa address into the shape Colete Online expects, and this is where most of the integration's real complexity lives:

- **Street/number split**: Medusa stores the street as one free-text line (`address_1`); Colete Online wants `street` and `number` as separate fields. `splitStreetAndNumber` uses a regex to pull a trailing number off the end.
- **Block/entrance/floor/apartment split**: the storefront packs these into `address_2` as a labeled string (`"Bl. X, Sc. Y, Et. Z, Ap. W"`, produced by `combineAddress2` in `storefront/src/lib/util/address.ts` — the label regex here must stay in sync with that function). Unmatched free text is kept as `leftover` and passed through as `additionalInfo` rather than dropped, to not silently lose data on addresses saved before this format existed.
- **Diacritics stripping**: Romanian ă/â/î/ș/ț (both comma-below and legacy cedilla Unicode forms) are stripped to ASCII via explicit `\u` escapes rather than literal glyphs, specifically so the mapping can't silently break if the source file's encoding gets mangled.
- **Bucharest sector quirk**: Colete Online models each Bucharest sector as its own *county* (`countyName: "Sectorul N"`, `countyCode: "SN"`, `localityName: "Bucuresti"`), while the storefront sends province `"București"` + city `"Sectorul N"`. `normalizeCityCounty` swaps these two fields specifically for Bucharest addresses — this was verified against the live staging API, not inferred from docs.
- **Postal code whitespace**: `(address.postal_code ?? "").replace(/\s+/g, "")` — the API rejects postal codes with any whitespace, including a case explicitly called out in a comment (`" 022698 "` → `"The postal code format is not valid for the given country"`).

### AWB lifecycle

1. **Quote** — `calculatePrice()` at checkout, cached 90s per route/weight.
2. **Book** — `createFulfillment()` calls `client.createOrder()`, which returns `{ awb, uniqueId, estimatedPickupDate, service }`. These are stored on the Medusa fulfillment's `data` and as a tracking label (`tracking_number: result.awb`; `tracking_url`/`label_url` are left empty — no code here fetches/generates them at creation time).
3. **Track** — `client.getOrderStatus(uniqueId)` returns a `{ summary, history }` payload; `status.ts`'s `classifyColeteOnlineStatus()` reduces the event history to one of four states: `"delivered"` (code `20800`), `"in_transit"` (code `> 19999`), `"pending"` (codes `9000`–`19999`, pre-pickup admin steps), or `"problem"` (best-effort keyword match against Romanian free text — `"anulat"`, `"refuzat"`, `"retur"`, `"avariat"`, etc. — since the API exposes no dedicated error/cancellation status code).
4. **Label** — `client.getAwbDocument(uniqueId)` fetches the raw AWB PDF bytes (`raw: true` on the request, returns `ArrayBuffer` instead of parsed JSON).

The `"problem"` classification is explicitly flagged in-code as a heuristic, not a guarantee:

> PROBLEM_KEYWORDS below is a best-effort fallback agreed with the store owner: it can miss phrasings the courier hasn't used yet, so treat "problem" as a hint to check the raw event text, not a guaranteed classification.

## Store-facing proxy routes

`backend/src/api/store/colete-online/`:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/store/colete-online/counties` | Returns the static Romanian county list (`ROMANIAN_COUNTIES` from `src/lib/romanian-counties.ts`) — no external call, no auth. |
| `GET` | `/store/colete-online/cities?county=&q=` | Proxies `client.searchCity()`, cached 24h server-side (`colete-online:cities:<county>:<q>` cache key) since locality data rarely changes. |

`GetColeteOnlineCitiesSchema` (in `middlewares.ts`) requires `county` (non-empty) and `q` (min length 2) via Zod validation.

Security note visible in the code: the cities route deliberately does **not** forward the upstream error text to the client on failure —

```ts
} catch (error) {
  // Rută publică — nu expune textul erorii de la API-ul extern (securitate §6.7).
  req.scope.resolve(ContainerRegistrationKeys.LOGGER).error(
    `[colete-online/cities] căutare oraș eșuată (county="${county}", q="${q}")`,
    error as Error
  );
  throw new MedusaError(
    MedusaError.Types.UNEXPECTED_STATE,
    "Serviciul de localități este temporar indisponibil. Încearcă din nou."
  );
}
```

This references `securitate/` §6.7 in the project's Romanian security plan — the rule is: public/unauthenticated routes must never leak a third-party API's raw error text to the client, only a generic message, with the real error logged server-side.

## Configuration

| Env var | Purpose |
|---|---|
| `COLETE_ONLINE_CLIENT_ID` | OAuth2 client-credentials id |
| `COLETE_ONLINE_CLIENT_SECRET` | OAuth2 client-credentials secret (trimmed at read time — see gotcha above) |
| `COLETE_ONLINE_ENV` | `staging` / `production` — currently has **no effect** on which base URL is called (always staging); only triggers a startup warning when set to `production` |
| `COLETE_ONLINE_SENDER_NAME` | Fixed pickup-address contact name (the store) |
| `COLETE_ONLINE_SENDER_PHONE` | Fixed pickup-address contact phone |
| `COLETE_ONLINE_SENDER_COMPANY` | Fixed pickup-address company name (optional) |
| `COLETE_ONLINE_SENDER_EMAIL` | Fixed pickup-address contact email (optional) |
| `COLETE_ONLINE_SENDER_POSTAL_CODE` | Pickup address postal code |
| `COLETE_ONLINE_SENDER_CITY` | Pickup address city |
| `COLETE_ONLINE_SENDER_COUNTY` | Pickup address county |
| `COLETE_ONLINE_SENDER_STREET` | Pickup address street |
| `COLETE_ONLINE_SENDER_NUMBER` | Pickup address street number |

Every `createOrder`/`getPrice` call sends a **fixed sender address** built from these env vars (`getSenderAddress()`) — the store only has one pickup point, no per-warehouse routing.

## Setup script: `setup-colete-online-shipping.ts`

Run via `pnpm medusa exec ./src/scripts/setup-colete-online-shipping.ts` (or however this project's `ExecArgs` scripts are invoked). Referenced in-code as implementing "roadmap.md Faza 2". What it does, idempotently (safe to re-run):

1. Finds the stock location whose address has `country_code: "ro"`.
2. Links it to the default sales channel if not already linked.
3. Links the `colete-online_colete-online` fulfillment provider to that stock location.
4. Creates a `"România delivery"` fulfillment set with a `"România"` service zone (country-level geo zone) if it doesn't exist yet.
5. Calls `client.getServices("domestic")` to fetch the live courier list from Colete Online, then creates **one Medusa shipping option per courier** (`price_type: "calculated"`, `data: { colete_online_service_id: service.id }`) — so checkout shows "DPD - Standard", "FanCourier - Standard", etc. as separate choices, rather than one auto-picked "best price" option.
6. If an old single `bestPrice` shipping option exists from before this per-courier model, it's deleted.
7. Skips couriers that already have a shipping option (diffs `existingServiceIds` against the live list), so re-running only adds newly-available couriers.

## Known limitations / edge cases to know about

- **Staging-only** — see the warning above; going to production needs a code change, not just an env flip.
- **No cancellation** — manual, out-of-band process required.
- **No returns** — `createReturnFulfillment` throws unconditionally.
- **Status endpoint rate limit** — 1 request/hour per `uniqueId`; any future automated status-polling subscriber/job must respect this or will be 429'd.
- **"Problem" detection is a keyword heuristic** in Romanian text, agreed with the store owner as a best-effort classification — it can miss delivery problems phrased in ways not in `PROBLEM_KEYWORDS`.
- **Docs-vs-live mismatches** — don't trust the official OAS3 docs' example response shapes without confirming against a live staging call first; two mismatches are already known and handled (`searchCity`, `getPrice`), a third field type mismatch (`comment`) is handled defensively.
- **Address mapping is lossy-tolerant, not lossless** — `address_2` parsing keeps unmatched text as `additionalInfo` rather than dropping it, but it depends on the storefront's `combineAddress2` format staying in sync with the regexes in `splitAddress2`.

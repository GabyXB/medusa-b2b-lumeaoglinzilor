# FX Rate (`fx-rate` module)

## What it does

Fetches the official daily RON exchange rate from **BNR** (Banca Națională a României — the National Bank of Romania), caches it in memory, and exposes a `convert(amount, from, to)` method that applies a merchant markup and rounds in the merchant's favor. It has no database model and no persistence — it's a pure service module, registered purely for its logic, not for storage.

Module location: `backend/src/modules/fx-rate/`
- `bnr-client.ts` — fetches and parses the BNR XML feed.
- `rounding.ts` — the "round in the merchant's favor" money-rounding rule.
- `service.ts` — `FxRateService`: in-memory cache + markup + conversion.
- `currencies.ts` — the fixed list of currencies this feature supports.
- `index.ts` — module registration (`FX_RATE_MODULE = "fx_rate"`).
- `__tests__/` — unit specs for `rounding.ts` and `bnr-client.ts`.

It was built for **task 12**, described in the code as a "preț automat" (auto-price) feature: a button in the Admin product-price grid that, given a price typed in one currency, fills in the other two currencies automatically using the current BNR rate plus markup, instead of a merchandiser having to look up and calculate multi-currency prices by hand.

## Fetching and parsing BNR rates

BNR publishes an official daily rate feed as XML, once a day around 13:00. `bnr-client.ts` deliberately avoids adding an XML-parsing dependency for this — the code comment explains the reasoning: the feed's format is stable and simple enough that a regex over `<Rate>` tags is sufficient.

```ts
// backend/src/modules/fx-rate/bnr-client.ts
const BNR_XML_URL = "https://curs.bnr.ro/nbrfxrates.xml";

export type BnrRates = Record<string, number>;

export async function fetchBnrRates(fetchImpl: typeof fetch = fetch): Promise<BnrRates> {
  const res = await fetchImpl(BNR_XML_URL);
  if (!res.ok) {
    throw new Error(`BNR fx-rate fetch failed: ${res.status} ${res.statusText}`);
  }
  const xml = await res.text();
  const rates = parseBnrRates(xml);
  if (Object.keys(rates).length === 0) {
    throw new Error("BNR fx-rate response contained no <Rate> entries — check BNR_XML_URL");
  }
  return rates;
}

export function parseBnrRates(xml: string): BnrRates {
  const rates: BnrRates = {};
  const rateTagRe = /<Rate\s+([^>]*?)>([^<]*)<\/Rate>/g;
  let match: RegExpExecArray | null;
  while ((match = rateTagRe.exec(xml))) {
    const [, attrs, rawValue] = match;
    const currencyMatch = /currency="([A-Z]{3})"/.exec(attrs);
    if (!currencyMatch) continue;
    const multiplierMatch = /multiplier="(\d+)"/.exec(attrs);
    const multiplier = multiplierMatch ? Number(multiplierMatch[1]) : 1;
    const value = Number(rawValue.trim());
    if (!Number.isFinite(value) || multiplier <= 0) continue;
    rates[currencyMatch[1]] = value / multiplier;
  }
  return rates;
}
```

Feed shape being parsed:

```xml
<Cube date="2026-09-08">
  <Rate currency="EUR">5.2523</Rate>
  <Rate currency="USD">4.5224</Rate>
  <Rate currency="HUF" multiplier="100">1.4419</Rate>
</Cube>
```

Two edge cases handled explicitly:
- **`multiplier` attribute.** Some low-value currencies (e.g. HUF) publish a rate per 100 units rather than per 1 unit; when present, the raw rate is divided by the multiplier so every entry in the returned map is consistently "RON per 1 unit of that currency". Absent means 1 (not relevant for EUR/USD, but handled anyway since the parser is generic over the whole feed).
- **Zero rates parsed = hard error, not a silently empty cache.** The client's own comment explains why this matters operationally: `fetchBnrRates` explicitly throws if it parses zero `<Rate>` entries, rather than returning an empty map. This is a deliberate anti-silent-failure choice — BNR has moved this exact endpoint before (the comment notes the old `https://www.bnr.ro/nbrfxrates.xml` now redirects to an HTML homepage instead of XML), and without this guard a URL change would silently degrade into "curs indisponibil" (rate unavailable) failures downstream with no clear signal about the root cause. With the guard, the failure surfaces immediately and points at `BNR_XML_URL`.

## In-memory caching, markup, and conversion

```ts
// backend/src/modules/fx-rate/service.ts
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const FX_MARKUP = 0.02; // 2% over the pure BNR rate

class FxRateService {
  private cache: CacheEntry | null = null;

  async getRonRates(): Promise<BnrRates> {
    if (this.cache && Date.now() - this.cache.fetchedAt < ONE_DAY_MS) {
      return this.cache.rates;
    }
    const rates = await fetchBnrRates();
    this.cache = { rates, fetchedAt: Date.now() };
    return rates;
  }

  async convert(amount: number, from: string, to: string, step = 0.25): Promise<number> {
    if (from === to) {
      return roundMerchantFavoring(amount, step);
    }
    const rates = await this.getRonRates();
    const ronAmount = from === "ron" ? amount : amount * this.rateFor(rates, from);
    const rawInTarget = to === "ron" ? ronAmount : ronAmount / this.rateFor(rates, to);
    return roundMerchantFavoring(rawInTarget * (1 + FX_MARKUP), step);
  }

  private rateFor(rates: BnrRates, currencyCode: string): number {
    const rate = rates[currencyCode.toUpperCase()];
    if (!rate) {
      throw new Error(`BNR nu publică un curs pentru moneda "${currencyCode}"`);
    }
    return rate;
  }
}
```

Conversion always pivots through RON, since that's what BNR publishes rates against — converting EUR→USD, for example, goes EUR→RON→USD internally.

**⚠️ Operational note for a multi-instance Railway deployment:** the cache is a plain in-memory class field, with **no database persistence and no shared cache (Redis, etc.)**. The service's own comment addresses this directly: *"Pe Railway cu mai multe instanțe, fiecare instanță are propriul cache; acceptabil pentru un curs care oricum se schimbă o dată/zi"* ("On Railway with multiple instances, each instance has its own cache; acceptable for a rate that changes once a day anyway"). Concretely this means:
- Each running server process fetches BNR independently and caches for 24h from its own first fetch — instances won't have identical cache-refresh timestamps, but since the underlying rate itself only changes once a day, this rarely produces a user-visible discrepancy.
- A restart clears the cache for that instance; the next `convert()` call re-fetches from BNR (one extra network round-trip, not an error condition).
- If BNR is down when a fresh instance's cache is empty, `convert()` propagates the fetch error (502 at the API layer — see below) rather than silently using a stale or default rate.

The 2% markup (`FX_MARKUP`) is a flat constant in code, not an env var — the comment marks it explicitly as `(task 12 — "de clarificat")`, i.e. flagged during development as a value the business should confirm/revisit, currently hardcoded pending that decision.

## Rounding: "in the merchant's favor"

```ts
// backend/src/modules/fx-rate/rounding.ts
export function roundMerchantFavoring(amount: number, step = 0.25): number {
  if (step <= 0) {
    throw new Error("roundMerchantFavoring: step must be positive");
  }
  const cents = Math.round(amount * 100);
  const stepCents = Math.round(step * 100);
  const roundedCents = Math.ceil(cents / stepCents) * stepCents;
  return roundedCents / 100;
}
```

The rule: any converted amount is rounded **up** to the nearest multiple of `step` (default `0.25`), never down — e.g. `12.11 → 12.25`, `12.30 → 12.50`, `12.60 → 12.75`, `12.80 → 13.00`. A price already exactly on-step (e.g. `12.25`) is left unchanged. This is a standard psychological-pricing pattern (round-number price points) combined with a business rule that a currency conversion should never *undercharge* relative to the true converted value.

The implementation works in **integer cents**, not on the float `amount` directly — the comment is explicit about why: floating-point arithmetic on money (`0.1 + 0.2 !== 0.3` being the canonical example) can introduce off-by-a-fraction-of-a-cent artifacts that `Math.ceil` on a raw float would then round incorrectly at a step boundary. Converting to integer cents first sidesteps that entirely.

## Supported currencies

```ts
// backend/src/modules/fx-rate/currencies.ts
export type AutoPriceCurrency = "ron" | "eur" | "usd";
export const AUTO_PRICE_CURRENCIES: AutoPriceCurrency[] = ["ron", "eur", "usd"];
```

Fixed to exactly RON/EUR/USD — the comment notes this was an explicit answer from the business owner to a "needs clarification" question during task 12, and that it's deliberately **not** read from Medusa's `store.supported_currencies` so the auto-price feature never tries to convert into a currency BNR doesn't publish a relevant rate for.

## API route

```
GET /admin/fx-rate/convert?from=ron&amount=123.45
→ { from, amount, results: { ron, eur, usd } }
```

`backend/src/api/admin/fx-rate/convert/route.ts`, validated by a Zod schema (`AdminFxRateConvert`: `from` must be one of the three supported currencies, `amount` coerced to a positive number):

```ts
export const GET = async (req, res) => {
  const parsed = AdminFxRateConvert.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: "Parametri invalizi pentru conversie", errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const { from, amount } = parsed.data;
  const fxRate = req.scope.resolve<FxRateService>(FX_RATE_MODULE);
  try {
    const entries = await Promise.all(
      AUTO_PRICE_CURRENCIES.map(async (to) => [to, await fxRate.convert(amount, from, to)] as const)
    );
    res.json({ from, amount, results: Object.fromEntries(entries) });
  } catch (e) {
    res.status(502).json({ message: "Curs BNR indisponibil. Încearcă din nou mai târziu." });
  }
};
```

Two things worth noting:
- `results` includes the **source currency too** (re-rounded the same way as the targets), specifically so the calling UI can display a consistent full row without special-casing "don't overwrite the field the merchandiser just typed into."
- On failure, the server logs the real error detail but returns a generic message to the client (`"Curs BNR indisponibil..."`) — the code comment cites this as a deliberate choice per the project's own security notes (§6.7): don't leak internal error detail (e.g. a raw fetch/DNS error string) to the client.

## Consumer: the auto-price injector (Admin product price grid)

This is the actual feature the module exists for. `backend/src/admin/lib/auto-price-injector.ts` (~265 lines) is a client-side script that injects a "⇄ Preț automat" button into Medusa Admin's native product-price grid ("DataGrid"), and on click:

1. Scans the DOM for price `<input>` cells (`data-field="variants.<i>.prices.<currency>"`), grouping them per variant row.
2. For each row with at least one filled currency but not all three, picks the first filled currency (RON → EUR → USD priority) as the conversion source.
3. Calls `GET /admin/fx-rate/convert?from=<source>&amount=<value>` for that row.
4. Writes the converted values into the other currency `<input>`s, dispatching a native `input` event so React's `react-hook-form` state (which the grid uses internally) picks up the change, then blurs the field so the grid commits it.

This is DOM injection rather than a normal Medusa Admin **widget** because, per the code's own comment, Medusa 2.17.2's dashboard doesn't expose a widget injection zone inside the product-creation wizard or the price grid itself — so a widget mounted in the always-present `topbar` zone instead reaches into the grid's DOM directly. The comment flags this as inherently fragile (depends on internal grid markup that could change on a Medusa upgrade) and documents the specific DOM anchors it relies on, plus points to `documentatie/16-buton-pret-automat-inline.md` for an upgrade checklist and a documented fallback plan if the grid's internal structure changes in a future Medusa version.

A `MutationObserver` re-runs the injection whenever the grid's DOM changes (route navigation inside the SPA doesn't trigger a full page reload), gated to only the relevant routes (`isPriceGridRoute`: product-create page, or a `/products/:id/prices` / `/products/:id/variants/:variantId/prices` route) and only when a price-grid input is actually present on the page.

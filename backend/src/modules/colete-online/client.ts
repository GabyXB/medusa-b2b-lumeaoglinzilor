import { ICacheService, Logger } from "@medusajs/framework/types";

/**
 * Endpoint shapes below are taken from the official Colete Online API docs
 * (docs.api.colete-online.ro, OAS3 spec) - confirmed directly, not inferred.
 *
 * Only the staging API is wired up here on purpose (per explicit instruction:
 * dev only, no production calls) - production support is a follow-up once
 * this integration is ready to go live.
 */
const STAGING_BASE_URL = "https://api.colete-online.ro/v1/staging";
const AUTH_URL = "https://auth.colete-online.ro/token";

const TOKEN_CACHE_KEY = "colete-online:access-token";
const TOKEN_TTL_FALLBACK_SECONDS = 2 * 60 * 60 - 60; // observed token lifetime is ~2h

const PRICE_CACHE_KEY_PREFIX = "colete-online:price:";
// A single delivery-step page load asks for a price quote per courier
// option (one calculatePrice() call each) even though /order/price already
// returns every courier's price in one response - caching collapses those
// into a single upstream call. Also smooths out re-visiting the delivery
// step shortly after. Short-lived since courier rates can change.
const PRICE_CACHE_TTL_SECONDS = 90;

export type ColeteOnlineCity = {
  localityName: string;
  countyName: string;
  countyCode: string;
  [key: string]: unknown;
};

export type ColeteOnlineService = {
  id: number;
  courierName: string;
  name: string;
  extraOptions?: { id: number; name: string; requiredFields: string[]; optionalFields: string[] }[];
};

export type OrderAddressObject = {
  contact?: {
    name?: string;
    phone?: string;
    phone2?: string;
    company?: string;
    email?: string;
  };
  address?: {
    countryCode?: string;
    postalCode?: string;
    city?: string;
    county?: string;
    countyCode?: string;
    street?: string;
    number?: string;
    block?: string;
    entrance?: string;
    intercom?: string;
    floor?: string;
    apartment?: string;
    landmark?: string;
    additionalInfo?: string;
  };
  shippingPoint?: { id: number; countryCode?: string };
  validationStrategy?: "priceMinimal" | "minimal";
};

export type OrderBody = {
  sender: OrderAddressObject | { addressId: number };
  recipient: OrderAddressObject | { addressId: number };
  packages: {
    type: 1 | 2;
    content: string;
    list: { weight: number; width: number; height: number; length: number }[];
  };
  service: {
    selectionType?: "directId" | "bestPrice" | "grade";
    serviceIds?: number[];
    activationId?: string;
  };
  extraOptions?: Record<string, unknown>[];
};

export type ColeteOnlinePriceResult = {
  price: { total: number; noVat: number; displayPrice?: number };
  service: { id: number; courierName: string; name: string; activationId?: string };
};

/**
 * Verified live against the real staging API on 2026-08-26: /order/price
 * returns `{ selected, list }`, NOT the bare `{ price, service }` shown in
 * the official docs' example for this endpoint - same docs-vs-live mismatch
 * pattern as searchCity.
 */
export type ColeteOnlinePriceQuote = {
  selected: ColeteOnlinePriceResult;
  list: ColeteOnlinePriceResult[];
};

export type ColeteOnlineOrderResult = {
  service: ColeteOnlinePriceResult;
  awb: string;
  uniqueId: string;
  estimatedPickupDate: string;
};

export type ColeteOnlineStatusEvent = {
  dateTime: string;
  unixDateTime: number;
  statusTextParts?: Record<string, { name?: string; reason?: string }>;
  // Docs say per-locale Record<string, string>, but the staging API has been
  // observed returning a plain string instead - keep both in the type so
  // callers don't trust the docs shape blindly (see status.ts commentValues).
  comment?: Record<string, string> | string;
  code: number;
};

/** Confirmed schema per the official OAS3 docs example for /order/status/{uniqueId}. */
export type ColeteOnlineOrderStatus = {
  summary: { uniqueId: string; awb: string };
  history: ColeteOnlineStatusEvent[];
};

type ColeteOnlineClientDeps = {
  logger: Logger;
  cache?: ICacheService;
};

export class ColeteOnlineClient {
  private clientId: string;
  private clientSecret: string;
  private cache?: ICacheService;
  private logger: Logger;
  private memoryToken?: { value: string; expiresAt: number };
  private memoryPriceCache = new Map<string, { value: ColeteOnlinePriceQuote; expiresAt: number }>();

  constructor({ cache, logger }: ColeteOnlineClientDeps) {
    // .trim(): a stray trailing space in COLETE_ONLINE_CLIENT_SECRET in .env
    // makes the auth endpoint reject the credentials with 401 invalid_client.
    this.clientId = (process.env.COLETE_ONLINE_CLIENT_ID || "").trim();
    this.clientSecret = (process.env.COLETE_ONLINE_CLIENT_SECRET || "").trim();
    this.cache = cache;
    this.logger = logger;

    if (process.env.COLETE_ONLINE_ENV === "production") {
      this.logger.warn(
        "COLETE_ONLINE_ENV=production is set, but this build only calls the Colete Online staging API - production support isn't implemented yet."
      );
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.cache) {
      const cached = await this.cache.get<string>(TOKEN_CACHE_KEY);
      if (cached) {
        return cached;
      }
    } else if (this.memoryToken && this.memoryToken.expiresAt > Date.now()) {
      return this.memoryToken.value;
    }

    if (!this.clientId || !this.clientSecret) {
      throw new Error(
        "COLETE_ONLINE_CLIENT_ID / COLETE_ONLINE_CLIENT_SECRET are not set - cannot authenticate with Colete Online."
      );
    }

    const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64");
    const response = await fetch(AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${credentials}`,
      },
      body: JSON.stringify({ grant_type: "client_credentials" }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Colete Online auth failed (${response.status}): ${body}`);
    }

    const data = (await response.json()) as { access_token: string; expires_in?: number };
    const ttl = data.expires_in ? Math.max(data.expires_in - 60, 60) : TOKEN_TTL_FALLBACK_SECONDS;

    if (this.cache) {
      await this.cache.set(TOKEN_CACHE_KEY, data.access_token, ttl);
    } else {
      this.memoryToken = { value: data.access_token, expiresAt: Date.now() + ttl * 1000 };
    }

    return data.access_token;
  }

  private async request<T>(
    path: string,
    options?: {
      method?: "GET" | "POST";
      searchParams?: Record<string, string | number | undefined>;
      body?: unknown;
      raw?: boolean;
    }
  ): Promise<T> {
    const token = await this.getAccessToken();
    const url = new URL(`${STAGING_BASE_URL}${path}`);
    for (const [key, value] of Object.entries(options?.searchParams ?? {})) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    const response = await fetch(url, {
      method: options?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: options?.raw ? "application/octet-stream, application/pdf, */*" : "application/json",
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Colete Online request to ${path} failed (${response.status}): ${body}`);
    }

    if (options?.raw) {
      return (await response.arrayBuffer()) as unknown as T;
    }

    return response.json() as Promise<T>;
  }

  /**
   * Locality search scoped to a county name, e.g. searchCity("Ilfov", "draga").
   * The API has no "list all cities in county X" endpoint - `needle` is required.
   *
   * Verified live against the real staging API on 2026-08-26: the response shape
   * is `{ list, count }`, NOT the `{ data, pagination }` shown in the official
   * docs' example for this endpoint - the docs example doesn't match live staging.
   */
  async searchCity(
    county: string,
    needle: string,
    opts?: { limit?: number; page?: number }
  ): Promise<ColeteOnlineCity[]> {
    const path = `/search/city/RO/${encodeURIComponent(county)}/${encodeURIComponent(needle)}`;
    const result = await this.request<{ list: ColeteOnlineCity[]; count: number }>(path, {
      searchParams: { limit: opts?.limit ?? 20, page: opts?.page },
    });
    return result.list;
  }

  async getServices(
    type: "domestic" | "domesticToPoint" | "domesticFromPoint" | "import" | "export" = "domestic"
  ): Promise<ColeteOnlineService[]> {
    return this.request<ColeteOnlineService[]>("/service/list", { searchParams: { type } });
  }

  async getPrice(orderBody: OrderBody): Promise<ColeteOnlinePriceQuote> {
    const cacheKey = this.getPriceCacheKey(orderBody);

    if (this.cache) {
      const cached = await this.cache.get<ColeteOnlinePriceQuote>(cacheKey);
      if (cached) {
        return cached;
      }
    } else {
      const cached = this.memoryPriceCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
      }
    }

    const result = await this.request<ColeteOnlinePriceQuote>("/order/price", {
      method: "POST",
      body: orderBody,
    });

    if (this.cache) {
      await this.cache.set(cacheKey, result, PRICE_CACHE_TTL_SECONDS);
    } else {
      this.memoryPriceCache.set(cacheKey, {
        value: result,
        expiresAt: Date.now() + PRICE_CACHE_TTL_SECONDS * 1000,
      });
    }

    return result;
  }

  /**
   * Price only depends on the route (sender/recipient address) and package
   * weight/dimensions - not on contact details or which specific service was
   * requested (calculatePrice always asks for the full "bestPrice" list, see
   * fulfillment-service.ts). Keying on just those fields lets quotes for the
   * same route be reused across different customers/carts too.
   */
  private getPriceCacheKey(orderBody: OrderBody): string {
    const addressOf = (party: OrderAddressObject | { addressId: number }) =>
      "address" in party ? party.address : party;

    return (
      PRICE_CACHE_KEY_PREFIX +
      JSON.stringify({
        sender: addressOf(orderBody.sender),
        recipient: addressOf(orderBody.recipient),
        packages: orderBody.packages,
      })
    );
  }

  async createOrder(orderBody: OrderBody): Promise<ColeteOnlineOrderResult> {
    return this.request<ColeteOnlineOrderResult>("/order", {
      method: "POST",
      body: orderBody,
    });
  }

  /**
   * Colete Online rate-limits this endpoint to one request per hour per
   * uniqueId/awb (documented on the endpoint itself) - callers must not poll
   * a given uniqueId more often than that, or a 429 with a `Retry-After`
   * header is returned.
   */
  async getOrderStatus(uniqueId: string): Promise<ColeteOnlineOrderStatus> {
    return this.request<ColeteOnlineOrderStatus>(`/order/status/${encodeURIComponent(uniqueId)}`);
  }

  /** Returns the raw AWB document bytes (PDF/label). */
  async getAwbDocument(uniqueId: string): Promise<ArrayBuffer> {
    return this.request<ArrayBuffer>(`/order/awb/${encodeURIComponent(uniqueId)}`, { raw: true });
  }
}

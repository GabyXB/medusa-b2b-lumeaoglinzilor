import { Logger } from "@medusajs/framework/types";
import {
  AbstractFulfillmentProviderService,
  MedusaError,
} from "@medusajs/framework/utils";
import {
  CalculateShippingOptionPriceContext,
  CalculateShippingOptionPriceDTO,
  CalculatedShippingOptionPrice,
  CreateFulfillmentResult,
  CreateShippingOptionDTO,
  FulfillmentDTO,
  FulfillmentItemDTO,
  FulfillmentOption,
  FulfillmentOrderDTO,
  ValidateFulfillmentDataContext,
} from "@medusajs/framework/types";
import { ColeteOnlineClient, OrderBody } from "./client";

type InjectedDependencies = {
  logger: Logger;
};

/**
 * The Colete Online API has no cancel/delete-order endpoint (confirmed from
 * the official OAS3 docs: only /order, /order/price, /order/status/{id},
 * /order/awb/{id} exist for the Order group) - cancelFulfillment is a
 * documented no-op, not an integration gap.
 */
export class ColeteOnlineFulfillmentService extends AbstractFulfillmentProviderService {
  static identifier = "colete-online";

  protected logger_: Logger;
  protected client_: ColeteOnlineClient;

  constructor({ logger }: InjectedDependencies) {
    super();
    this.logger_ = logger;
    this.client_ = new ColeteOnlineClient({ logger });
  }

  async getFulfillmentOptions(): Promise<FulfillmentOption[]> {
    try {
      const services = await this.client_.getServices("domestic");
      return services.map((service) => ({
        id: `colete-online-${service.id}`,
        colete_online_service_id: service.id,
        name: `${service.courierName} - ${service.name}`,
      }));
    } catch (error) {
      this.logger_.warn(`Colete Online: failed to load service list - ${error.message}`);
      return [];
    }
  }

  async validateOption(): Promise<boolean> {
    return true;
  }

  async canCalculate(_data: CreateShippingOptionDTO): Promise<boolean> {
    return true;
  }

  async validateFulfillmentData(
    optionData: Record<string, unknown>,
    data: Record<string, unknown>,
    context: ValidateFulfillmentDataContext
  ): Promise<any> {
    const totalWeight = context.items.reduce(
      (sum, item) => sum + (item.variant?.weight ?? 1000) * Number(item.quantity ?? 1),
      0
    );
    const maxDim = context.items.reduce(
      (dims, item) => ({
        width: Math.max(dims.width, item.variant?.width ?? 10),
        height: Math.max(dims.height, item.variant?.height ?? 10),
        length: Math.max(dims.length, item.variant?.length ?? 10),
      }),
      { width: 10, height: 10, length: 10 }
    );

    return {
      ...data,
      // Persist the courier the customer picked (it arrives here only as
      // optionData) so createFulfillment() - which receives just `data` - can
      // pass it as directId to Colete Online instead of falling back to
      // bestPrice and shipping via whatever courier is cheapest.
      colete_online_service_id:
        optionData?.colete_online_service_id ?? data?.colete_online_service_id,
      colete_online_package: {
        weightGrams: totalWeight,
        ...maxDim,
      },
    };
  }

  async calculatePrice(
    optionData: CalculateShippingOptionPriceDTO["optionData"],
    data: CalculateShippingOptionPriceDTO["data"],
    context: CalculateShippingOptionPriceContext
  ): Promise<CalculatedShippingOptionPrice> {
    const address = context.shipping_address;
    if (!address) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Colete Online: cannot calculate price without a shipping address."
      );
    }

    this.logger_.info(
      `Colete Online: raw shipping address - ` +
        `country_code=${JSON.stringify(address.country_code)} ` +
        `postal_code=${JSON.stringify(address.postal_code)} ` +
        `province=${JSON.stringify(address.province)} ` +
        `city=${JSON.stringify(address.city)} ` +
        `address_1=${JSON.stringify(address.address_1)}`
    );

    const totalWeightGrams = context.items.reduce(
      (sum, item) => sum + (item.variant?.weight ?? 1000) * Number(item.quantity ?? 1),
      0
    );

    // Always request the full "bestPrice" list (never a directId filter)
    // even though this option maps to one specific courier: /order/price
    // returns every courier's price in a single response, and the client
    // caches by route+weight - requesting the same unfiltered body for every
    // shipping option means the 9 courier options on a checkout page share
    // one upstream call instead of firing one each.
    const orderBody = this.buildOrderBody({
      recipient: this.mapAddressToRecipient(address, address.phone ?? undefined),
      weightKg: Math.max(totalWeightGrams / 1000, 0.1),
      serviceIds: [],
    });

    this.logger_.info(
      `Colete Online: /order/price recipient.address = ${JSON.stringify(
        (orderBody.recipient as { address?: unknown }).address
      )}`
    );

    let quote: Awaited<ReturnType<ColeteOnlineClient["getPrice"]>>;
    try {
      quote = await this.client_.getPrice(orderBody);
    } catch (error) {
      // Address not resolvable by the courier nomenclature, route not
      // serviced, weight out of range, upstream error... - surface a clean,
      // user-facing message instead of a raw 500.
      this.logger_.warn(`Colete Online: /order/price failed - ${error.message}`);
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Livrarea nu poate fi calculată pentru această adresă. Verifică strada, numărul, orașul și codul poștal."
      );
    }

    if (!quote.selected && (!quote.list || quote.list.length === 0)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Niciun curier nu poate livra la această adresă."
      );
    }

    const requestedServiceIds = this.extractServiceIds(optionData);

    let selected = quote.selected;
    if (requestedServiceIds.length > 0) {
      const match = quote.list.find((entry) => entry.service.id === requestedServiceIds[0]);
      if (!match) {
        // This courier can't service the given route/weight - don't fall
        // back to a different courier's price under this option's name.
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Acest curier nu deservește adresa selectată. Alege alt curier."
        );
      }
      selected = match;
    }

    return {
      calculated_amount: selected.price.total,
      is_calculated_price_tax_inclusive: true,
    };
  }

  async createFulfillment(
    data: Record<string, unknown>,
    _items: Partial<Omit<FulfillmentItemDTO, "fulfillment">>[],
    order: Partial<FulfillmentOrderDTO> | undefined,
    fulfillment: Partial<Omit<FulfillmentDTO, "provider_id" | "data" | "items">>
  ): Promise<CreateFulfillmentResult> {
    const address = fulfillment.delivery_address ?? order?.shipping_address;
    if (!address) {
      throw new Error("Colete Online: cannot create fulfillment without a delivery address.");
    }

    const pkg = (data?.colete_online_package as
      | { weightGrams: number; width: number; height: number; length: number }
      | undefined) ?? { weightGrams: 1000, width: 10, height: 10, length: 10 };

    const orderBody = this.buildOrderBody({
      recipient: this.mapAddressToRecipient(address, address.phone ?? undefined, order?.email),
      weightKg: Math.max(pkg.weightGrams / 1000, 0.1),
      dims: pkg,
      serviceIds: this.extractServiceIds(data),
    });

    const result = await this.client_.createOrder(orderBody);

    return {
      data: {
        awb: result.awb,
        uniqueId: result.uniqueId,
        estimatedPickupDate: result.estimatedPickupDate,
        courierName: result.service?.service?.courierName,
      },
      labels: [
        {
          tracking_number: result.awb,
          tracking_url: "",
          label_url: "",
        },
      ],
    };
  }

  async cancelFulfillment(fulfillment: Record<string, unknown>): Promise<any> {
    this.logger_.warn(
      `Colete Online API has no order-cancellation endpoint - fulfillment ${
        (fulfillment as any)?.uniqueId ?? ""
      } must be canceled manually from the Colete Online account.`
    );
    return {};
  }

  async getFulfillmentDocuments(): Promise<any> {
    return [];
  }

  async createReturnFulfillment(): Promise<CreateFulfillmentResult> {
    throw new Error("Colete Online: return fulfillments are not supported yet.");
  }

  async getReturnDocuments(): Promise<any> {
    return [];
  }

  async getShipmentDocuments(): Promise<any> {
    return [];
  }

  async retrieveDocuments(): Promise<any> {
    return undefined;
  }

  private extractServiceIds(source: Record<string, unknown> | undefined): number[] {
    const id = source?.colete_online_service_id;
    return typeof id === "number" ? [id] : [];
  }

  private mapAddressToRecipient(
    address: {
      first_name?: string | null;
      last_name?: string | null;
      company?: string | null;
      phone?: string | null;
      city?: string | null;
      province?: string | null;
      postal_code?: string | null;
      country_code?: string | null;
      address_1?: string | null;
      address_2?: string | null;
    },
    phoneOverride?: string,
    email?: string
  ) {
    const { street, number } = this.splitStreetAndNumber(address.address_1 ?? "");
    const { city, county, countyCode } = this.normalizeCityCounty(
      address.city ?? "",
      address.province ?? ""
    );

    // Colete Online rejects values with stray whitespace ("The postal code
    // format is not valid for the given country" for e.g. " 022698 "), so
    // every field is trimmed and the postal code has all inner spaces removed.
    const clean = (v?: string | null) => (v ?? "").trim();
    const address2 = this.splitAddress2(address.address_2);

    return {
      contact: {
        name: `${clean(address.first_name)} ${clean(address.last_name)}`.trim() || "Client",
        phone: clean(phoneOverride || address.phone),
        company: clean(address.company) || undefined,
        email: clean(email) || undefined,
      },
      address: {
        countryCode: clean(address.country_code).toUpperCase() || "RO",
        postalCode: (address.postal_code ?? "").replace(/\s+/g, ""),
        city: clean(city),
        county: clean(county),
        countyCode: countyCode ? clean(countyCode) : undefined,
        street: clean(street),
        number: clean(number),
        block: address2.block || undefined,
        entrance: address2.entrance || undefined,
        floor: address2.floor || undefined,
        apartment: address2.apartment || undefined,
        additionalInfo: address2.leftover || undefined,
      },
      validationStrategy: "minimal" as const,
    };
  }

  /**
   * `address_2` packs bloc/scara/etaj/apartament as "Bl. <x>, Sc. <x>, Et.
   * <x>, Ap. <x>" (storefront's `combineAddress2`, see
   * `storefront/src/lib/util/address.ts` - keep the labels/regex in sync).
   * Whatever doesn't match one of those labels (e.g. free-text notes on an
   * address saved before this feature existed) is kept as `leftover` and
   * passed through as `additionalInfo` instead of being dropped.
   */
  private splitAddress2(address2?: string | null): {
    block: string;
    entrance: string;
    floor: string;
    apartment: string;
    leftover: string;
  } {
    const value = address2 ?? "";
    const partRe: Record<"block" | "entrance" | "floor" | "apartment", RegExp> = {
      block: /Bl\.?\s*([^,]+)/i,
      entrance: /Sc\.?\s*([^,]+)/i,
      floor: /Et\.?\s*([^,]+)/i,
      apartment: /Ap\.?\s*([^,]+)/i,
    };

    const result = { block: "", entrance: "", floor: "", apartment: "", leftover: "" };
    let leftover = value;
    for (const key of Object.keys(partRe) as (keyof typeof partRe)[]) {
      const match = value.match(partRe[key]);
      if (match) {
        result[key] = match[1].trim();
        leftover = leftover.replace(match[0], "");
      }
    }
    result.leftover = leftover
      .replace(/,\s*,/g, ",")
      .replace(/^[,\s]+|[,\s]+$/g, "")
      .trim();
    return result;
  }

  /**
   * Strip Romanian diacritics so values match Colete Online's ASCII
   * nomenclature. Uses explicit \u escapes (not literal glyphs / NFD) so it
   * can't silently break if the source file's encoding is mangled.
   * Covers both the comma-below (U+0218/U+0219, U+021A/U+021B) and the legacy
   * cedilla (U+015E/U+015F, U+0162/U+0163) forms of ș / ț.
   */
  private stripDiacritics(value: string): string {
    return value
      .replace(/[ăâàáãā]/g, "a")
      .replace(/[ĂÂÀÁÃĀ]/g, "A")
      .replace(/[îìíī]/g, "i")
      .replace(/[ÎÌÍĪ]/g, "I")
      .replace(/[șşšś]/g, "s")
      .replace(/[ȘŞŠŚ]/g, "S")
      .replace(/[țţť]/g, "t")
      .replace(/[ȚŢŤ]/g, "T")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Reconcile the storefront's static RO locality list with Colete Online's
   * nomenclature. Verified live against the staging API (2026-08):
   *
   * - Bucharest: Colete Online models each **sector as a county**
   *   (`countyName` "Sectorul N", `countyCode` "SN") with `localityName`
   *   "Bucuresti". The storefront sends province "București" + city
   *   "Sectorul N", so they must be swapped: county <- "Sectorul N",
   *   city <- "Bucuresti".
   * - Diacritics are ignored by the API's matching, but we strip them anyway
   *   so logs and the AWB payload are consistent.
   * - The postal code is still validated strictly against street/city/county
   *   by the API - a mismatch there surfaces as a clean pricing error, not
   *   something this mapping can fix.
   */
  private normalizeCityCounty(
    rawCity: string,
    rawCounty: string
  ): { city: string; county: string; countyCode?: string } {
    const county = this.stripDiacritics(rawCounty);
    const city = this.stripDiacritics(rawCity);

    if (/^bucuresti$/i.test(county) || /^bucuresti$/i.test(city)) {
      const sector =
        rawCity.match(/(\d)/)?.[1] ?? rawCounty.match(/(\d)/)?.[1];
      return sector
        ? { city: "Bucuresti", county: `Sectorul ${sector}`, countyCode: `S${sector}` }
        : { city: "Bucuresti", county: "Bucuresti" };
    }

    return { city, county };
  }

  /** Medusa stores the street as one free-text line; Colete Online wants street/number split. */
  private splitStreetAndNumber(address1: string): { street: string; number: string } {
    const match = address1.match(/^(.*?)[,]?\s*(?:nr\.?\s*)?(\d+[A-Za-z]?)\s*$/i);
    if (match && match[1].trim()) {
      return { street: match[1].trim(), number: match[2] };
    }
    return { street: address1.trim() || "N/A", number: "1" };
  }

  private buildOrderBody(params: {
    recipient: ReturnType<ColeteOnlineFulfillmentService["mapAddressToRecipient"]>;
    weightKg: number;
    dims?: { width: number; height: number; length: number };
    serviceIds: number[];
  }): OrderBody {
    return {
      sender: this.getSenderAddress(),
      recipient: params.recipient,
      packages: {
        type: 2,
        content: "Comanda din magazin online",
        list: [
          {
            weight: params.weightKg,
            width: params.dims?.width ?? 10,
            height: params.dims?.height ?? 10,
            length: params.dims?.length ?? 10,
          },
        ],
      },
      service:
        params.serviceIds.length > 0
          ? { selectionType: "directId", serviceIds: params.serviceIds }
          : { selectionType: "bestPrice", serviceIds: [] },
      extraOptions: [],
    };
  }

  /** Fixed pickup address for the store, configured via env - Colete Online requires a sender on every request. */
  private getSenderAddress() {
    return {
      contact: {
        name: process.env.COLETE_ONLINE_SENDER_NAME || "",
        phone: process.env.COLETE_ONLINE_SENDER_PHONE || "",
        company: process.env.COLETE_ONLINE_SENDER_COMPANY || undefined,
        email: process.env.COLETE_ONLINE_SENDER_EMAIL || undefined,
      },
      address: {
        countryCode: "RO",
        postalCode: process.env.COLETE_ONLINE_SENDER_POSTAL_CODE || "",
        city: process.env.COLETE_ONLINE_SENDER_CITY || "",
        county: process.env.COLETE_ONLINE_SENDER_COUNTY || "",
        street: process.env.COLETE_ONLINE_SENDER_STREET || "",
        number: process.env.COLETE_ONLINE_SENDER_NUMBER || "",
      },
      validationStrategy: "minimal" as const,
    };
  }
}

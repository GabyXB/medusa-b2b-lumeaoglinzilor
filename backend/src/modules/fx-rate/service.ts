import { fetchBnrRates, type BnrRates } from "./bnr-client";
import { roundMerchantFavoring } from "./rounding";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Adaos peste cursul pur BNR, pentru risc valutar (task 12 — "de clarificat"). */
export const FX_MARKUP = 0.02;

type CacheEntry = { rates: BnrRates; fetchedAt: number };

/**
 * Modul fără model/persistență — doar un serviciu cu cache in-memory (BNR
 * publică o dată/zi, un refresh mai des nu ar aduce date noi). Pe Railway cu
 * mai multe instanțe, fiecare instanță are propriul cache; acceptabil pentru
 * un curs care oricum se schimbă o dată/zi.
 */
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

  /**
   * Convertește `amount` din moneda `from` în `to`, prin RON (pivotul BNR),
   * aplică adaosul {@link FX_MARKUP} și rotunjește în favoarea comerciantului
   * la pasul `step`. Codurile de monedă sunt cele Medusa (lowercase: ron/eur/usd).
   */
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

export default FxRateService;

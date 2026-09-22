/**
 * Client minimal pentru cursul valutar oficial BNR (XML, gratuit, publicat o
 * dată pe zi, în jurul orei 13:00). Nu adaugă o dependență de parser XML —
 * formatul BNR e stabil și simplu, un regex pe tag-urile `<Rate>` e suficient:
 *
 *   <Cube date="2026-09-08">
 *     <Rate currency="EUR">5.2523</Rate>
 *     <Rate currency="USD">4.5224</Rate>
 *     <Rate currency="HUF" multiplier="100">1.4419</Rate>
 *     ...
 *   </Cube>
 *
 * `multiplier` apare doar la valute cu curs mic per unitate (ex. 100 HUF) —
 * absent înseamnă 1. Nu e cazul nostru (EUR/USD), dar îl gestionăm oricum.
 *
 * URL verificat live (2026-09-08): vechiul `https://www.bnr.ro/nbrfxrates.xml`
 * redirectează acum spre homepage (HTML, nu XML) — endpoint-ul curent e
 * `https://curs.bnr.ro/nbrfxrates.xml`. Dacă BNR îl mută din nou, eroarea de
 * mai jos (`res.ok` fals sau 0 rate parsate) va apărea clar în loguri, nu
 * silențios.
 */

const BNR_XML_URL = "https://curs.bnr.ro/nbrfxrates.xml";

/** Curs = câți RON valorează 1 unitate din moneda respectivă. Chei: cod ISO uppercase. */
export type BnrRates = Record<string, number>;

export async function fetchBnrRates(fetchImpl: typeof fetch = fetch): Promise<BnrRates> {
  const res = await fetchImpl(BNR_XML_URL);
  if (!res.ok) {
    throw new Error(`BNR fx-rate fetch failed: ${res.status} ${res.statusText}`);
  }
  const xml = await res.text();
  const rates = parseBnrRates(xml);
  if (Object.keys(rates).length === 0) {
    // Ex.: BNR și-a mutat din nou URL-ul și am primit HTML în loc de XML —
    // vrem o eroare explicită, nu un cache gol care lasă conversia să pice
    // tăcut mai târziu cu "curs indisponibil".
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

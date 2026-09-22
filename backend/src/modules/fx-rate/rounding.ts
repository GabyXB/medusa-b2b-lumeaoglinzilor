/**
 * Task 12 ("preț automat" multi-valută) — rotunjire "în favoarea comerciantului":
 * orice rezultat de conversie e rotunjit ÎN SUS la cel mai apropiat multiplu de
 * `step` (implicit 0.25), niciodată în jos, ex: 12.11 -> 12.25, 12.30 -> 12.50,
 * 12.60 -> 12.75, 12.80 -> 13.00. Un preț deja pe pas (ex: 12.25) rămâne neschimbat.
 *
 * Lucrează pe cenți întregi ca să evite artefactele de virgulă mobilă
 * (0.1 + 0.2 !== 0.3) pe care le-ar introduce math direct pe `amount`.
 */
export function roundMerchantFavoring(amount: number, step = 0.25): number {
  if (step <= 0) {
    throw new Error("roundMerchantFavoring: step must be positive");
  }

  const cents = Math.round(amount * 100);
  const stepCents = Math.round(step * 100);
  const roundedCents = Math.ceil(cents / stepCents) * stepCents;

  return roundedCents / 100;
}

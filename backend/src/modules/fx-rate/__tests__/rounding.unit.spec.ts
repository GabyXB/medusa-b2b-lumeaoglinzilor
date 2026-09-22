import { roundMerchantFavoring } from "../rounding";

describe("roundMerchantFavoring", () => {
  // Exemplele din tasks/12-pret-automat-multi-valuta.md
  it.each([
    [12.11, 12.25],
    [12.3, 12.5],
    [12.6, 12.75],
    [12.8, 13.0],
  ])("rotunjește %s -> %s (pas implicit 0.25)", (input, expected) => {
    expect(roundMerchantFavoring(input)).toBe(expected);
  });

  it("nu modifică o valoare deja pe pas", () => {
    expect(roundMerchantFavoring(12.25)).toBe(12.25);
    expect(roundMerchantFavoring(13)).toBe(13);
  });

  it("respectă un pas custom", () => {
    expect(roundMerchantFavoring(12.01, 0.1)).toBe(12.1);
    expect(roundMerchantFavoring(12.1, 0.1)).toBe(12.1);
    expect(roundMerchantFavoring(12.0, 1)).toBe(12);
    expect(roundMerchantFavoring(12.01, 1)).toBe(13);
  });

  it("respinge un pas nepozitiv", () => {
    expect(() => roundMerchantFavoring(1, 0)).toThrow();
    expect(() => roundMerchantFavoring(1, -0.25)).toThrow();
  });
});

// Intl has no glyph for RON (returns the ISO code "RON"), unlike most
// currencies; override with the actual symbol used in Romania.
const SYMBOL_OVERRIDES: Record<string, string> = {
  ron: "lei",
};

export const getCurrencySymbol = (currency_code: string) => {
  const code = currency_code.toLowerCase();
  if (SYMBOL_OVERRIDES[code]) return SYMBOL_OVERRIDES[code];

  return (
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency_code,
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value || currency_code
  );
};

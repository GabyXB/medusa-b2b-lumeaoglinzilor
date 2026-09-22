/**
 * Monedele acoperite de butonul „preț automat" (task 12). Răspuns explicit al
 * owner-ului la „de clarificat": RON, EUR, USD. Nu se citește din
 * `store.supported_currencies` ca să nu tragem valute fără curs BNR relevant.
 */
export type AutoPriceCurrency = "ron" | "eur" | "usd";
export const AUTO_PRICE_CURRENCIES: AutoPriceCurrency[] = ["ron", "eur", "usd"];

// Central, env-driven config for invoice generation. Everything the merchant
// might need to change without a code deploy lives here as an `INVOICE_*` var.
// The issuer data below is intentionally test data in `.env` - replace with the
// real company details before go-live.

export type InvoiceIssuer = {
  name: string;
  cui: string;
  reg_com: string;
  address: string;
  iban: string;
  bank: string;
  phone: string;
  email: string;
};

export type InvoiceConfig = {
  issuer: InvoiceIssuer;
  series: string;
  /** Template, e.g. "{series}-{year}-{seq:5}" -> "FCT-2026-00042". */
  numberFormat: string;
  /** Single VAT rate applied to the whole invoice, as a percentage (e.g. 19). */
  vatRate: number;
  /** Whether stored order totals already include VAT (Medusa totals do). */
  pricesIncludeVat: boolean;
  paymentMethodLabel: string;
  /** Sub-folder (in the file storage) where invoice PDFs are saved. */
  fileDir: string;
};

const str = (key: string, fallback = "") =>
  (process.env[key] ?? "").trim() || fallback;

export const getInvoiceConfig = (): InvoiceConfig => ({
  issuer: {
    name: str("INVOICE_ISSUER_NAME", "Firma Test SRL"),
    cui: str("INVOICE_ISSUER_CUI", "RO12345678"),
    reg_com: str("INVOICE_ISSUER_REG_COM", "J40/1234/2020"),
    address: str(
      "INVOICE_ISSUER_ADDRESS",
      "Str. Exemplu nr. 1, București, România"
    ),
    iban: str("INVOICE_ISSUER_IBAN", "RO49AAAA1B31007593840000"),
    bank: str("INVOICE_ISSUER_BANK", "Banca Test"),
    phone: str("INVOICE_ISSUER_PHONE", ""),
    email: str("INVOICE_ISSUER_EMAIL", ""),
  },
  series: str("INVOICE_SERIES", "FCT"),
  numberFormat: str("INVOICE_NUMBER_FORMAT", "{series}-{year}-{seq:5}"),
  vatRate: Number(str("INVOICE_VAT_RATE", "19")) || 0,
  pricesIncludeVat: str("INVOICE_PRICES_INCLUDE_VAT", "true") !== "false",
  paymentMethodLabel: str(
    "INVOICE_PAYMENT_METHOD_LABEL",
    "Ramburs / numerar la livrare"
  ),
  fileDir:
    str("INVOICE_FILE_DIR", "facturi")
      .replace(/^\/+|\/+$/g, "")
      .trim() || "facturi",
});

/** Render "{series}-{year}-{seq:5}" with the allocated sequence number. */
export const formatInvoiceNumber = (
  format: string,
  series: string,
  year: number,
  seq: number
): string =>
  format
    .replace(/\{series\}/g, series)
    .replace(/\{year\}/g, String(year))
    .replace(/\{seq(?::(\d+))?\}/g, (_, pad) =>
      pad ? String(seq).padStart(Number(pad), "0") : String(seq)
    );

import { isValidPhoneNumber, type CountryCode } from "libphonenumber-js"
import { z } from "zod"
import { isValidPassword as isPasswordRuleValid } from "./password-policy"

/**
 * Client-side form validation for the storefront.
 *
 * Every validator returns either `undefined` (valid) or a **message key** from the
 * `Validation` namespace in `messages/{en,ro}/common.json` — never a hard-coded
 * string — so callers do `t(err)` with `useTranslations("Validation")`.
 *
 * This is UX-only. Medusa still validates everything server-side; nothing here is
 * a security boundary.
 */

export type FieldError = string | undefined

type BaseOpts = { required?: boolean }

const isBlank = (v?: string | null): boolean => !v || !v.trim()

export function validateRequired(value?: string | null): FieldError {
  return isBlank(value) ? "required" : undefined
}

const emailSchema = z.string().email()

export function validateEmail(
  value?: string | null,
  { required = true }: BaseOpts = {}
): FieldError {
  if (isBlank(value)) return required ? "required" : undefined
  return emailSchema.safeParse(value!.trim()).success ? undefined : "invalidEmail"
}

/**
 * International phone validation via libphonenumber-js.
 * Accepts E.164 (`+40712345678`), and national formats for `country`
 * (default `RO`, so `0712345678` is valid too).
 */
export function validatePhone(
  value?: string | null,
  { required = true, country = "RO" }: BaseOpts & { country?: string } = {}
): FieldError {
  if (isBlank(value)) return required ? "required" : undefined
  const cc = (country || "RO").toUpperCase() as CountryCode
  try {
    return isValidPhoneNumber(value!.trim(), cc) ? undefined : "invalidPhone"
  } catch {
    return "invalidPhone"
  }
}

// Per-country postal code rules. RO is exactly 6 digits.
const POSTAL_PATTERNS: Record<string, RegExp> = {
  RO: /^\d{6}$/,
  DE: /^\d{5}$/,
  FR: /^\d{5}$/,
  IT: /^\d{5}$/,
  ES: /^\d{5}$/,
  PT: /^\d{4}(-\d{3})?$/,
  AT: /^\d{4}$/,
  BE: /^\d{4}$/,
  BG: /^\d{4}$/,
  HU: /^\d{4}$/,
  CZ: /^\d{3}\s?\d{2}$/,
  SK: /^\d{3}\s?\d{2}$/,
  PL: /^\d{2}-\d{3}$/,
  NL: /^\d{4}\s?[A-Za-z]{2}$/,
  GB: /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s?\d[A-Za-z]{2}$/,
  US: /^\d{5}(-\d{4})?$/,
}
const GENERIC_POSTAL = /^[A-Za-z0-9][A-Za-z0-9 -]{1,10}$/

export function validatePostalCode(
  value?: string | null,
  { required = true, country = "RO" }: BaseOpts & { country?: string } = {}
): FieldError {
  if (isBlank(value)) return required ? "required" : undefined
  const cc = (country || "RO").toUpperCase()
  const pattern = POSTAL_PATTERNS[cc] ?? GENERIC_POSTAL
  return pattern.test(value!.trim()) ? undefined : "invalidPostalCode"
}

// Romanian VAT / CUI: optional "RO" prefix + 2..10 digits.
const VAT_PATTERN = /^(RO)?\d{2,10}$/i

export function validateVat(
  value?: string | null,
  { required = true }: BaseOpts = {}
): FieldError {
  if (isBlank(value)) return required ? "required" : undefined
  return VAT_PATTERN.test(value!.trim().replace(/\s/g, ""))
    ? undefined
    : "invalidVat"
}

// Romanian trade register number, both notations:
//  - legacy slashed:  "J40/1234/2020"
//  - new ONRC compact: "J2020001212330" (letter J/F/C + 10..14 digits:
//    2-digit county + serial + year, no separators)
const REG_NUMBER_LEGACY = /^[A-Za-z]?\d{1,2}\s*\/\s*\d{1,7}\s*\/\s*\d{4}$/
const REG_NUMBER_NEW = /^[JFC]\d{10,14}$/i

export function validateRegNumber(
  value?: string | null,
  { required = true }: BaseOpts = {}
): FieldError {
  if (isBlank(value)) return required ? "required" : undefined
  const normalized = value!.trim().replace(/\s+/g, "")
  return REG_NUMBER_LEGACY.test(normalized) || REG_NUMBER_NEW.test(normalized)
    ? undefined
    : "invalidRegNumber"
}

// Romanian IBAN: "RO" + 2 check digits + 4-letter bank code + 16 alphanumeric.
const IBAN_RO_PATTERN = /^RO\d{2}[A-Z]{4}[A-Z0-9]{16}$/i

/** Optional field: only validated when non-blank (no "required" state). */
export function validateIban(value?: string | null): FieldError {
  if (isBlank(value)) return undefined
  return IBAN_RO_PATTERN.test(value!.trim().replace(/\s/g, ""))
    ? undefined
    : "invalidIban"
}

/** Min 8 characters + at least one digit. Same rule as `backend/src/lib/password-policy.ts`. */
export function validatePassword(
  value?: string | null,
  { required = true }: BaseOpts = {}
): FieldError {
  if (isBlank(value)) return required ? "required" : undefined
  return isPasswordRuleValid(value) ? undefined : "invalidPassword"
}

/** Drop `undefined` entries so callers can check `Object.keys(errors).length`. */
export function compact(
  errors: Record<string, FieldError>
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, v]) => Boolean(v))
  ) as Record<string, string>
}

/* ------------------------------------------------------------------ *
 * Composite validators                                                *
 * ------------------------------------------------------------------ */

export type AddressFieldValues = {
  first_name?: string
  last_name?: string
  address_1?: string
  /** Street name, when the form collects street + number separately. */
  street?: string
  /** House number, when the form collects street + number separately. */
  street_number?: string
  postal_code?: string
  city?: string
  province?: string
  country_code?: string
  phone?: string
  email?: string
}

/**
 * Validates an address block. Keys returned match the plain field names
 * (`first_name`, `postal_code`, ...); callers with a prefix (e.g.
 * `shipping_address.`) map them back.
 *
 * @param opts.withEmail  also require/validate `email` (checkout contact case)
 * @param opts.withPhone  require phone (default true)
 */
export function validateAddress(
  v: AddressFieldValues,
  opts: { withEmail?: boolean; withPhone?: boolean; splitStreet?: boolean } = {}
): Record<string, string> {
  const { withEmail = false, withPhone = true, splitStreet = false } = opts
  const country = v.country_code || "RO"
  return compact({
    first_name: validateRequired(v.first_name),
    last_name: validateRequired(v.last_name),
    ...(splitStreet
      ? {
          street: validateRequired(v.street),
          street_number: validateRequired(v.street_number),
        }
      : { address_1: validateRequired(v.address_1) }),
    city: validateRequired(v.city),
    province: validateRequired(v.province),
    postal_code: validatePostalCode(v.postal_code, { country }),
    phone: validatePhone(v.phone, { country, required: withPhone }),
    ...(withEmail ? { email: validateEmail(v.email) } : {}),
  })
}

export type RegisterFieldValues = {
  account_type: "individual" | "company"
  email?: string
  first_name?: string
  last_name?: string
  password?: string
  phone?: string
  company_name?: string
  company_address?: string
  company_city?: string
  company_state?: string
  company_zip?: string
  company_country?: string
  company_vat?: string
  company_reg_number?: string
  company_iban?: string
  currency_code?: string
}

export function validateRegister(
  v: RegisterFieldValues
): Record<string, string> {
  const base: Record<string, FieldError> = {
    email: validateEmail(v.email),
    first_name: validateRequired(v.first_name),
    last_name: validateRequired(v.last_name),
    password: validatePassword(v.password),
    phone: validatePhone(v.phone, { required: true }),
  }

  if (v.account_type === "company") {
    Object.assign(base, {
      company_name: validateRequired(v.company_name),
      company_address: validateRequired(v.company_address),
      company_city: validateRequired(v.company_city),
      company_state: validateRequired(v.company_state),
      company_zip: validatePostalCode(v.company_zip, { country: "RO" }),
      company_vat: validateVat(v.company_vat),
      company_reg_number: validateRegNumber(v.company_reg_number),
      company_iban: validateIban(v.company_iban),
    })
  }

  return compact(base)
}

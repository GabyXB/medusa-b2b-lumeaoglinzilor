export const locales = ["ro", "en"] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = "ro"

// No URL prefix (e.g. /en/dk/... vs /ro/dk/...) - the existing [countryCode]
// segment already owns the first URL path segment for region (currency/country),
// not language, and the two shouldn't be conflated. Locale is a plain cookie.
export const LOCALE_COOKIE = "NEXT_LOCALE"

export const isLocale = (value: string | undefined): value is Locale =>
  !!value && (locales as readonly string[]).includes(value)

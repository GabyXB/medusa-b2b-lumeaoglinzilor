/**
 * Cookie-consent primitives (GDPR / ePrivacy).
 *
 * The choice is stored in a first-party cookie (not just localStorage) so the
 * server layout can read it and decide whether to render marketing scripts
 * at all — a rejected category never reaches the browser.
 *
 * Categories:
 *  - necessary : always on, cannot be disabled (cart, session, locale, consent
 *                cookie itself). No toggle.
 *  - marketing : reserved for future ad/remarketing tags (<MarketingScripts />).
 *
 * `VERSION` is bumped when the cookie policy materially changes so returning
 * visitors are asked again.
 */

export const CONSENT_COOKIE = "mo_cookie_consent"
export const CONSENT_VERSION = 1
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365 // 12 months

export type ConsentCategory = "necessary" | "marketing"

export type ConsentState = {
  necessary: true
  marketing: boolean
  v: number
  ts: number
}

export const DENY_ALL: Omit<ConsentState, "v" | "ts"> = {
  necessary: true,
  marketing: false,
}

export const ALLOW_ALL: Omit<ConsentState, "v" | "ts"> = {
  necessary: true,
  marketing: true,
}

/**
 * Parse a raw cookie value. Returns null when there is no valid, current-version
 * consent on record — callers treat null as "ask the visitor".
 */
export function parseConsent(raw: string | undefined | null): ConsentState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<ConsentState>
    if (!parsed || parsed.v !== CONSENT_VERSION) return null
    return {
      necessary: true,
      marketing: Boolean(parsed.marketing),
      v: CONSENT_VERSION,
      ts: typeof parsed.ts === "number" ? parsed.ts : 0,
    }
  } catch {
    return null
  }
}

export function serializeConsent(choice: {
  marketing: boolean
}): string {
  const state: ConsentState = {
    necessary: true,
    marketing: choice.marketing,
    v: CONSENT_VERSION,
    ts: Date.now(),
  }
  return encodeURIComponent(JSON.stringify(state))
}

/* ------------------------------------------------------------------ */
/* Client-only helpers (guard every call with `typeof document`).      */
/* ------------------------------------------------------------------ */

export function getClientConsent(): ConsentState | null {
  if (typeof document === "undefined") return null
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`))
  return parseConsent(match ? match.slice(CONSENT_COOKIE.length + 1) : null)
}

export function writeClientConsent(choice: {
  marketing: boolean
}): ConsentState {
  const value = serializeConsent(choice)
  if (typeof document !== "undefined") {
    document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${CONSENT_MAX_AGE}; samesite=lax`
  }
  return parseConsent(value)!
}

export function hasConsentAnswer(): boolean {
  return getClientConsent() !== null
}

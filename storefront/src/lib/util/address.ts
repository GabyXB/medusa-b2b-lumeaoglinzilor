/**
 * Medusa stores a street address as a single free-text line (`address_1`), but
 * the Colete Online courier API needs street and house number as separate
 * fields. The checkout form collects them separately and combines them here into
 * `address_1` as `"<street>, nr. <number>"` — a shape the backend's
 * `splitStreetAndNumber` (colete-online/fulfillment-service.ts) parses back
 * reliably.
 *
 * Keep the regex in sync with the backend one.
 */

const STREET_NUMBER_RE = /^(.*?)[,]?\s*(?:nr\.?\s*)?(\d+[A-Za-z]?)\s*$/i

export function splitStreetNumber(address1?: string | null): {
  street: string
  number: string
} {
  const value = (address1 ?? "").trim()
  const match = value.match(STREET_NUMBER_RE)
  if (match && match[1].trim()) {
    return { street: match[1].trim(), number: match[2] }
  }
  return { street: value, number: "" }
}

export function combineStreetNumber(
  street?: string | null,
  number?: string | null
): string {
  const s = (street ?? "").trim()
  const n = (number ?? "").trim()
  if (!n) return s
  if (!s) return n
  return `${s}, nr. ${n}`
}

/**
 * `address_2` similarly packs bloc / scară / etaj / apartament into one
 * free-text field as "Bl. <x>, Sc. <x>, Et. <x>, Ap. <x>" (only the parts the
 * customer filled in). The backend's `splitAddress2`
 * (colete-online/fulfillment-service.ts) parses the labelled parts back out
 * into Colete Online's separate `block`/`entrance`/`floor`/`apartment` fields
 * and keeps whatever doesn't match a label (e.g. free-text notes typed
 * directly into a saved address) as landmark/additionalInfo.
 *
 * Keep the labels/regex in sync with the backend one.
 */

export type Address2Parts = {
  block: string
  entrance: string
  floor: string
  apartment: string
}

const ADDRESS2_PART_RE: Record<keyof Address2Parts, RegExp> = {
  block: /Bl\.?\s*([^,]+)/i,
  entrance: /Sc\.?\s*([^,]+)/i,
  floor: /Et\.?\s*([^,]+)/i,
  apartment: /Ap\.?\s*([^,]+)/i,
}

export function combineAddress2(parts: Partial<Address2Parts>): string {
  const segments: string[] = []
  if (parts.block?.trim()) segments.push(`Bl. ${parts.block.trim()}`)
  if (parts.entrance?.trim()) segments.push(`Sc. ${parts.entrance.trim()}`)
  if (parts.floor?.trim()) segments.push(`Et. ${parts.floor.trim()}`)
  if (parts.apartment?.trim()) segments.push(`Ap. ${parts.apartment.trim()}`)
  return segments.join(", ")
}

export function splitAddress2(address2?: string | null): Address2Parts {
  const value = address2 ?? ""
  const result: Address2Parts = { block: "", entrance: "", floor: "", apartment: "" }
  for (const key of Object.keys(ADDRESS2_PART_RE) as (keyof Address2Parts)[]) {
    const match = value.match(ADDRESS2_PART_RE[key])
    if (match) result[key] = match[1].trim()
  }
  return result
}

const EXTRA_DIACRITICS: Record<string, string> = {
  ș: "s",
  Ș: "S",
  ş: "s",
  Ş: "S",
  ț: "t",
  Ț: "T",
  ţ: "t",
  Ţ: "T",
}

/** Strips Romanian diacritics (ă/â/î via NFD, ș/ț via explicit map since they don't decompose). */
export function stripDiacritics(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[șȘşŞțȚţŢ]/g, (c) => EXTRA_DIACRITICS[c] ?? c)
}

/** Case/diacritics/punctuation-insensitive key for matching locality and county names. */
export function normalizeForSearch(value: string): string {
  return stripDiacritics(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
}

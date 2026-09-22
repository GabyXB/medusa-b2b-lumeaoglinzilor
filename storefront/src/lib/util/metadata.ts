import { Metadata } from "next"
import { STORE_NAME } from "@/lib/site-config"

// Primary region — the country code crawlers should treat as the default when
// the same page exists under several region prefixes.
const DEFAULT_REGION = process.env.NEXT_PUBLIC_DEFAULT_REGION || "ro"

/**
 * Canonical + alternates for a country-code-prefixed storefront route.
 *
 * The `[countryCode]` segment is a *region* (currency / shipping country), not a
 * language — language is a cookie, never in the URL — so there is no meaningful
 * per-language `hreflang` matrix to emit. We publish an absolute self-canonical
 * (resolved against `metadataBase`) plus a single `x-default` pointing at the
 * primary region, so crawlers collapse the cross-region duplicates onto it.
 *
 * @param countryCode current route's country code (e.g. "ro", "dk")
 * @param path route path *after* the country code: leading slash, no trailing
 *             slash; "" for the region homepage
 */
/**
 * Open Graph + Twitter card for a page. A page-level `openGraph`/`twitter`
 * replaces the layout's wholesale, so every field is repeated here. Images are
 * passed as relative paths on purpose: Next resolves the auto-detected
 * `opengraph-image.jpg` file against a `localhost:PORT` fallback, but explicit
 * relative URLs go through `metadataBase` (the real domain).
 */
export function pageSocial(
  title: string,
  description?: string
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      siteName: STORE_NAME,
      locale: "ro_RO",
      title,
      description,
      images: ["/opengraph-image.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image.jpg"],
    },
  }
}

export function pageAlternates(
  countryCode: string,
  path: string
): Metadata["alternates"] {
  const clean = path === "/" ? "" : path
  return {
    canonical: `/${countryCode}${clean}`,
    languages: {
      "x-default": `/${DEFAULT_REGION}${clean}`,
    },
  }
}

import { getBaseURL } from "@/lib/util/env"
import { MetadataRoute } from "next"

/**
 * Served at /robots.txt. Public store is fully crawlable; the private,
 * transactional areas (country-code-prefixed) are blocked. The wildcard
 * segment in each rule stands in for the country code (e.g. /ro/, /us/).
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseURL()

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/*/account",
        "/*/checkout",
        "/*/cart",
        "/*/auth",
        "/*/reset-password",
        "/*/order/",
        "/api/",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  }
}

"use server"

import "server-only"

import { cookies as nextCookies } from "next/headers"

export const getAuthHeaders = async (): Promise<
  { authorization: string } | {}
> => {
  try {
    const cookies = await nextCookies()
    const token = cookies.get("_medusa_jwt")?.value

    if (token) {
      return { authorization: `Bearer ${token}` }
    }

    return {}
  } catch (error) {
    return {}
  }
}

export const getCacheTag = async (tag: string): Promise<string> => {
  try {
    const cookies = await nextCookies()
    const cacheId = cookies.get("_medusa_cache_id")?.value

    if (!cacheId) {
      return ""
    }

    return `${tag}-${cacheId}`
  } catch (error) {
    return ""
  }
}

/**
 * Tag-uri pentru date 100% publice, identice pentru toți vizitatorii.
 * Acestea NU se prefixează cu `_medusa_cache_id` (altfel fiecare browser ar avea
 * propriul cache rece — cold fetch la fiecare vizitator nou) și NU citesc `cookies()`
 * (ceea ce ar forța randare dinamică suplimentară).
 * Niciunul dintre ele nu are un `revalidateTag(...)` corespunzător în cod, deci
 * invalidarea nu se rupe. Prețurile B2B (tag `products`) NU sunt aici intenționat —
 * depind de compania clientului, deci rămân per-vizitator.
 */
const PUBLIC_CACHE_TAGS = new Set([
  "regions",
  "collections",
  "categories",
  "campaigns",
])

export const getCacheOptions = async (
  tag: string
): Promise<{ tags: string[] } | {}> => {
  if (typeof window !== "undefined") {
    return {}
  }

  if (PUBLIC_CACHE_TAGS.has(tag)) {
    return { tags: [tag] }
  }

  const cacheTag = await getCacheTag(tag)

  if (!cacheTag) {
    return {}
  }

  return { tags: [`${cacheTag}`] }
}

export const setAuthToken = async (token: string) => {
  const cookies = await nextCookies()

  cookies.set("_medusa_jwt", token, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    // Lax, nu Strict: dacă un viitor provider de plată redirect-based
    // întoarce clientul printr-o navigare top-level cross-site, un cookie
    // Strict nu s-ar trimite deloc pe acea cerere, delogând clientul la
    // întoarcere (motivul original: PayU, eliminat §62). Lax tot blochează
    // cookie-ul pe cereri cross-site care schimbă starea (POST/PUT/DELETE -
    // cazul relevant pt CSRF), permite doar pe navigări GET top-level ca asta.
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}

export const removeAuthToken = async () => {
  const cookies = await nextCookies()

  cookies.delete("_medusa_jwt")
}

export const getCartId = async () => {
  const cookies = await nextCookies()

  return cookies.get("_medusa_cart_id")?.value
}

export const setCartId = async (cartId: string) => {
  const cookies = await nextCookies()

  cookies.set("_medusa_cart_id", cartId, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    // Vezi comentariul din setAuthToken de mai sus - același motiv.
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}

export const removeCartId = async () => {
  const cookies = await nextCookies()

  cookies.set("_medusa_cart_id", "", {
    maxAge: -1,
  })
}

"use server"

import { sdk } from "@/lib/config"
import { getCacheOptions } from "./cookies"

/**
 * Un hit „ușor" din indexul de căutare (task 25, Faza B). Nu conține preț/stoc —
 * pagina `/search` hidratează id-urile astea printr-un `listProducts({ id: [...] })`
 * ca să obțină prețul pe regiunea curentă. Vezi `backend/src/api/store/search`.
 */
export type ProductSearchHit = {
  id: string
  handle: string
  title: string
  subtitle: string | null
  thumbnail: string | null
  status: string
  collection_id: string | null
  collection_title: string | null
  category_ids: string[]
  category_handles: string[]
}

export type ProductSearchResult = {
  query: string
  hits: ProductSearchHit[]
  estimatedTotalHits: number
  limit: number
  offset: number
}

export const searchProducts = async (
  q: string,
  { limit = 12, offset = 0 }: { limit?: number; offset?: number } = {}
): Promise<ProductSearchResult> => {
  const query = q.trim()
  const fallback: ProductSearchResult = {
    query,
    hits: [],
    estimatedTotalHits: 0,
    limit,
    offset,
  }

  if (!query) {
    return fallback
  }

  const next = {
    ...(await getCacheOptions("search")),
  }

  return sdk.client
    .fetch<ProductSearchResult>("/store/search", {
      method: "GET",
      query: { q: query, limit, offset },
      next,
    })
    .catch(() => fallback)
}

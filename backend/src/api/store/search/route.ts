import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SEARCH_MODULE } from "../../../modules/search"
import type SearchModuleService from "../../../modules/search/service"
import type {
  ProductSearchHit,
  ProductSearchResult,
} from "../../../modules/search/service"

/**
 * GET /store/search?q=oglinda&limit=12&offset=0
 * → { query, hits, estimatedTotalHits, limit, offset }
 *
 * Proxy public către modulul `search` (MeiliSearch) — cheia API rămâne pe server,
 * storefront-ul primește doar hit-uri „ușoare" (id/handle/title/thumbnail) pe care
 * apoi le hidratează cu preț/regiune printr-un `/store/products?id=...`.
 *
 * Fallback: dacă modulul `search` nu e înregistrat (fără MEILISEARCH_*), căutăm
 * direct în Postgres cu `title $ilike %q%` — degradare grațioasă, fără diacritice.
 */

const clamp = (n: number, min: number, max: number) =>
  Math.min(Math.max(Number.isFinite(n) ? n : min, min), max)

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)

  const q = (req.query.q ?? "").toString().trim()
  const limit = clamp(parseInt((req.query.limit ?? "12").toString(), 10), 1, 100)
  const offset = clamp(parseInt((req.query.offset ?? "0").toString(), 10), 0, 10_000)

  if (!q) {
    const empty: ProductSearchResult = {
      query: "",
      hits: [],
      estimatedTotalHits: 0,
      limit,
      offset,
    }
    return res.json(empty)
  }

  // 1. Calea normală — modulul `search` (MeiliSearch).
  let service: SearchModuleService | undefined
  try {
    service = req.scope.resolve<SearchModuleService>(SEARCH_MODULE)
  } catch {
    service = undefined
  }

  if (service?.isEnabled()) {
    try {
      const result = await service.search(q, { limit, offset })
      return res.json(result)
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e)
      logger.error(`[store/search] MeiliSearch a eșuat (q="${q}"): ${detail}`)
      // cădem pe fallback-ul Postgres mai jos
    }
  }

  // 2. Fallback Postgres — fără provider de search sau Meili indisponibil.
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "title",
      "subtitle",
      "thumbnail",
      "status",
      "collection.id",
      "collection.title",
      "categories.id",
      "categories.handle",
    ],
    filters: {
      status: "published",
      title: { $ilike: `%${q}%` },
    },
    pagination: {
      skip: offset,
      take: limit,
      order: { created_at: "DESC" },
    },
  })

  const hits: ProductSearchHit[] = data.map((p: any) => ({
    id: p.id,
    handle: p.handle,
    title: p.title,
    subtitle: p.subtitle ?? null,
    thumbnail: p.thumbnail ?? null,
    status: p.status,
    collection_id: p.collection?.id ?? null,
    collection_title: p.collection?.title ?? null,
    category_ids: (p.categories ?? []).map((c: any) => c.id),
    category_handles: (p.categories ?? []).map((c: any) => c.handle),
  }))

  const result: ProductSearchResult = {
    query: q,
    hits,
    estimatedTotalHits: metadata?.count ?? hits.length,
    limit,
    offset,
  }
  return res.json(result)
}

import type { Logger } from "@medusajs/framework/types"
import { getMeiliClient, isSearchConfigured } from "./client"
import { PRODUCT_INDEX, PRODUCT_INDEX_SETTINGS } from "./settings"
import {
  toProductDocument,
  type ProductSearchDocument,
} from "./product-document"

type InjectedDependencies = { logger: Logger }

export type ProductSearchHit = Pick<
  ProductSearchDocument,
  | "id"
  | "handle"
  | "title"
  | "subtitle"
  | "thumbnail"
  | "status"
  | "collection_id"
  | "collection_title"
  | "category_ids"
  | "category_handles"
>

export type ProductSearchResult = {
  query: string
  hits: ProductSearchHit[]
  estimatedTotalHits: number
  limit: number
  offset: number
}

/**
 * Thin wrapper over the MeiliSearch product index. No data model — the index
 * lives in MeiliSearch. Pattern mirrors `fx-rate` (service wrapping an external
 * client, lazy, safe to load even when the dependency is down).
 */
export default class SearchModuleService {
  private readonly logger: Logger

  constructor({ logger }: InjectedDependencies) {
    this.logger = logger
  }

  isEnabled(): boolean {
    return isSearchConfigured()
  }

  /** Idempotent: create the index (if missing) and apply settings. */
  async ensureIndex(): Promise<void> {
    if (!this.isEnabled()) return
    const client = await getMeiliClient()
    await client
      .createIndex(PRODUCT_INDEX, { primaryKey: "id" })
      .catch(() => undefined) // already exists — fine
    await client.index(PRODUCT_INDEX).updateSettings(PRODUCT_INDEX_SETTINGS)
  }

  /** Upsert products by their `query.graph` shape. Only `published` land in the index. */
  async upsertProducts(products: { id: string; status?: string | null }[]): Promise<void> {
    if (!this.isEnabled() || !products.length) return

    const docs = products
      .filter((p) => (p.status ?? "draft") === "published")
      .map((p) => toProductDocument(p as Parameters<typeof toProductDocument>[0]))

    const drop = products
      .filter((p) => (p.status ?? "draft") !== "published")
      .map((p) => p.id)

    const index = (await getMeiliClient()).index(PRODUCT_INDEX)
    if (docs.length) {
      await index.addDocuments(
        docs as unknown as Record<string, unknown>[],
        { primaryKey: "id" }
      )
    }
    if (drop.length) await index.deleteDocuments(drop)
  }

  async removeProducts(ids: string[]): Promise<void> {
    if (!this.isEnabled() || !ids.length) return
    await (await getMeiliClient()).index(PRODUCT_INDEX).deleteDocuments(ids)
  }

  async clear(): Promise<void> {
    if (!this.isEnabled()) return
    await (await getMeiliClient()).index(PRODUCT_INDEX).deleteAllDocuments()
  }

  async search(
    query: string,
    opts: { limit?: number; offset?: number; filter?: string | string[] } = {}
  ): Promise<ProductSearchResult> {
    const limit = Math.min(Math.max(opts.limit ?? 24, 1), 100)
    const offset = Math.max(opts.offset ?? 0, 0)

    if (!this.isEnabled()) {
      return { query, hits: [], estimatedTotalHits: 0, limit, offset }
    }

    const filter: string[] = ['status = "published"']
    if (opts.filter) {
      if (Array.isArray(opts.filter)) filter.push(...opts.filter)
      else filter.push(opts.filter)
    }

    const res = await (await getMeiliClient())
      .index(PRODUCT_INDEX)
      .search(query, { limit, offset, filter })

    const hits = (res.hits as unknown as ProductSearchDocument[]).map((h) => ({
      id: h.id,
      handle: h.handle,
      title: h.title,
      subtitle: h.subtitle,
      thumbnail: h.thumbnail,
      status: h.status,
      collection_id: h.collection_id,
      collection_title: h.collection_title,
      category_ids: h.category_ids,
      category_handles: h.category_handles,
    }))

    return {
      query,
      hits,
      estimatedTotalHits: res.estimatedTotalHits ?? hits.length,
      limit,
      offset,
    }
  }
}

import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SEARCH_MODULE, isSearchConfigured } from "./index"
import type SearchModuleService from "./service"
import { PRODUCT_GRAPH_FIELDS } from "./product-document"

const PAGE = 200

/**
 * Full rebuild of the product index: apply settings, then page through every
 * published product and (re)add it. Used by the manual script and the nightly
 * safety-net job. Cheap enough to run wholesale for a mirror catalog.
 */
export async function reindexAllProducts(
  container: MedusaContainer
): Promise<{ indexed: number; skipped: number }> {
  if (!isSearchConfigured()) {
    return { indexed: 0, skipped: 0 }
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const search = container.resolve<SearchModuleService>(SEARCH_MODULE)

  await search.ensureIndex()

  let offset = 0
  let indexed = 0
  let skipped = 0

  for (;;) {
    const { data: products, metadata } = await query.graph({
      entity: "product",
      fields: [...PRODUCT_GRAPH_FIELDS],
      pagination: { skip: offset, take: PAGE, order: { id: "ASC" } },
    })

    if (!products.length) break

    const published = products.filter(
      (p) => (p.status ?? "draft") === "published"
    )
    skipped += products.length - published.length

    if (published.length) {
      await search.upsertProducts(published)
      indexed += published.length
    }

    offset += products.length
    const total = metadata?.count ?? offset
    if (offset >= total || products.length < PAGE) break
  }

  logger.info(
    `[search] reindex complete: ${indexed} indexed, ${skipped} skipped (not published).`
  )
  return { indexed, skipped }
}

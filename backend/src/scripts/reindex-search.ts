import { ExecArgs } from "@medusajs/framework/types"
import { isSearchConfigured } from "../modules/search"
import { reindexAllProducts } from "../modules/search/reindex"

/**
 * Rebuilds the MeiliSearch product index from scratch (task 25).
 *
 *   pnpm medusa exec ./src/scripts/reindex-search.ts
 *
 * Run once after first configuring MeiliSearch, and any time the index and the
 * DB drift (missed events, changed settings, fresh MeiliSearch volume).
 * Day-to-day sync is handled by the `product-search-sync` subscriber + the
 * nightly `reindex-search` job.
 */
export default async function reindexSearch({ container }: ExecArgs) {
  const logger = container.resolve("logger")

  if (!isSearchConfigured()) {
    logger.warn(
      "[search] MEILISEARCH_HOST / MEILISEARCH_API_KEY nesetate — nimic de reindexat."
    )
    return
  }

  const { indexed, skipped } = await reindexAllProducts(container)
  logger.info(`[search] gata: ${indexed} produse indexate, ${skipped} sărite.`)
}

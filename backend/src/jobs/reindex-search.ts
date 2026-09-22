import { MedusaContainer } from "@medusajs/framework/types"
import { isSearchConfigured } from "../modules/search"
import { reindexAllProducts } from "../modules/search/reindex"

/**
 * Nightly safety-net: rebuilds the MeiliSearch product index so it can't drift
 * from the DB if a `product.*` event was missed (backend restart mid-event,
 * MeiliSearch briefly down, etc.). Event-driven sync stays the primary path.
 * No-op when MeiliSearch isn't configured.
 */
export default async function reindexSearchJob(container: MedusaContainer) {
  if (!isSearchConfigured()) return

  const logger = container.resolve("logger")
  try {
    const { indexed } = await reindexAllProducts(container)
    logger.info(`[search] nightly reindex: ${indexed} produse.`)
  } catch (error) {
    logger.error(
      `[search] nightly reindex failed: ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}

export const config = {
  name: "reindex-search",
  schedule: "0 3 * * *",
}

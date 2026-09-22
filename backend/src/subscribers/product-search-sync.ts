import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  SEARCH_MODULE,
  isSearchConfigured,
} from "../modules/search"
import type SearchModuleService from "../modules/search/service"
import { PRODUCT_GRAPH_FIELDS } from "../modules/search/product-document"

/**
 * Keeps the MeiliSearch product index in sync with product changes (task 25).
 * No-op when MeiliSearch isn't configured. Errors are logged, never thrown —
 * a search hiccup must not break product editing.
 */
export default async function productSearchSync({
  event: { name, data },
  container,
}: SubscriberArgs<{ id: string }>) {
  if (!isSearchConfigured()) return

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const search = container.resolve<SearchModuleService>(SEARCH_MODULE)

  try {
    if (name === "product.deleted") {
      await search.removeProducts([data.id])
      return
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: products } = await query.graph({
      entity: "product",
      fields: [...PRODUCT_GRAPH_FIELDS],
      filters: { id: data.id },
    })

    if (!products.length) {
      await search.removeProducts([data.id])
      return
    }

    await search.upsertProducts(products)
  } catch (error) {
    logger.error(
      `[search] sync failed for ${name} (${data.id}): ${
        error instanceof Error ? error.message : String(error)
      }`
    )
  }
}

export const config: SubscriberConfig = {
  event: ["product.created", "product.updated", "product.deleted"],
}

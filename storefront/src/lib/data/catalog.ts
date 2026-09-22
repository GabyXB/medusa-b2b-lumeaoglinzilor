"use server"

import { sdk } from "@/lib/config"
import { getAuthHeaders, getCacheOptions } from "@/lib/data/cookies"
import { getRegion } from "@/lib/data/regions"
import { sortProducts } from "@/lib/util/sort-products"
import { AttributeSelection } from "@/lib/util/attribute-filter-query"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import { HttpTypes } from "@medusajs/types"

const PAGE = 1000
/** safety ceiling so a pathological catalog can't fan out unbounded */
const MAX_SCAN = 5000
const DISPLAY_FIELDS =
  "*variants.calculated_price,*variants.options,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder"

const IGNORED_OPTION_TITLES = new Set(["Default option"])
const IGNORED_OPTION_VALUES = new Set(["Default option value"])

export type AttributeFilter = {
  title: string
  values: string[]
}

const smartCompare = (a: string, b: string) => {
  const na = parseFloat(a)
  const nb = parseFloat(b)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
}

/**
 * Aggregate the distinct product-option values across every product in a
 * category, so the storefront can offer filters that are specific to that
 * category rather than a global (and unbounded) option list.
 */
export const listCategoryAttributeFilters = async (
  categoryId: string
): Promise<AttributeFilter[]> => {
  const headers = { ...(await getAuthHeaders()) }
  const next = { ...(await getCacheOptions(`category-filters-${categoryId}`)) }

  const byTitle = new Map<string, Map<string, string>>() // title -> (lowerValue -> displayValue)

  for (let offset = 0; offset < MAX_SCAN; offset += PAGE) {
    const { products } = await sdk.client.fetch<{
      products: HttpTypes.StoreProduct[]
    }>(`/store/products`, {
      method: "GET",
      query: {
        category_id: categoryId,
        limit: PAGE,
        offset,
        fields: "id,options.title,options.values.value",
      },
      headers,
      next,
    })

    for (const product of products) {
      for (const option of product.options ?? []) {
        const title = option.title?.trim()
        if (!title || IGNORED_OPTION_TITLES.has(title)) continue
        if (!byTitle.has(title)) byTitle.set(title, new Map())
        const bucket = byTitle.get(title)!
        for (const value of option.values ?? []) {
          const v = value.value?.trim()
          if (!v || IGNORED_OPTION_VALUES.has(v)) continue
          const key = v.toLowerCase()
          if (!bucket.has(key)) bucket.set(key, v)
        }
      }
    }

    if (products.length < PAGE) break
  }

  return Array.from(byTitle.entries())
    .map(([title, values]) => ({
      title,
      values: Array.from(values.values()).sort(smartCompare),
    }))
    .filter((f) => f.values.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title))
}

const collectProductIds = async (
  categoryId: string,
  optionValue: string,
  headers: Record<string, string>,
  next: { tags?: string[] } | {}
): Promise<Set<string>> => {
  const ids = new Set<string>()

  for (let offset = 0; offset < MAX_SCAN; offset += PAGE) {
    const { products } = await sdk.client.fetch<{
      products: { id: string }[]
    }>(`/store/products`, {
      method: "GET",
      query: {
        category_id: categoryId,
        limit: PAGE,
        offset,
        fields: "id",
        variants: { options: { value: optionValue } },
      },
      headers,
      next,
    })

    products.forEach((p) => ids.add(p.id))
    if (products.length < PAGE) break
  }

  return ids
}

const intersect = (sets: Set<string>[]): string[] => {
  if (!sets.length) return []
  const [first, ...rest] = sets.sort((a, b) => a.size - b.size)
  return Array.from(first).filter((id) => rest.every((s) => s.has(id)))
}

const chunk = <T,>(arr: T[], size: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/**
 * Faceted product search within a category: OR between the values chosen for the
 * same attribute, AND across different attributes. Composed from Medusa's
 * single-value option filter (the only option filter that scales) via set
 * union/intersection on product IDs.
 */
export const searchProductsByAttributes = async ({
  categoryId,
  attributes,
  page = 1,
  sortBy = "created_at",
  countryCode,
}: {
  categoryId: string
  attributes: AttributeSelection
  page?: number
  sortBy?: SortOptions
  countryCode: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
}> => {
  const limit = 12
  const region = await getRegion(countryCode)
  if (!region) return { response: { products: [], count: 0 }, nextPage: null }

  const headers = { ...(await getAuthHeaders()) }
  const next = { ...(await getCacheOptions(`category-filters-${categoryId}`)) }

  const facets = Object.entries(attributes).filter(
    ([, values]) => values.length > 0
  )

  // union within a facet, intersection across facets
  const facetSets: Set<string>[] = []
  for (const [, values] of facets) {
    const perValue = await Promise.all(
      values.map((v) => collectProductIds(categoryId, v, headers, next))
    )
    const union = new Set<string>()
    perValue.forEach((s) => s.forEach((id) => union.add(id)))
    facetSets.push(union)
  }

  const matchingIds = intersect(facetSets)

  if (!matchingIds.length) {
    return { response: { products: [], count: 0 }, nextPage: null }
  }

  // fetch full product data for the matching set (chunked to keep URLs short)
  const productNext = { ...(await getCacheOptions("products")) }
  const batches = await Promise.all(
    chunk(matchingIds, 50).map((ids) =>
      sdk.client.fetch<{ products: HttpTypes.StoreProduct[] }>(
        `/store/products`,
        {
          method: "GET",
          query: {
            id: ids,
            region_id: region.id,
            limit: 50,
            fields: DISPLAY_FIELDS,
          },
          headers,
          next: productNext,
        }
      )
    )
  )

  const allProducts = batches.flatMap((b) => b.products)
  const sorted = sortProducts(allProducts, sortBy)

  const count = sorted.length
  const offset = (Math.max(page, 1) - 1) * limit
  const products = sorted.slice(offset, offset + limit)
  const nextPage = count > offset + limit ? page + 1 : null

  return { response: { products, count }, nextPage }
}

/**
 * Maps a Medusa product (as returned by `query.graph` with PRODUCT_GRAPH_FIELDS)
 * into the flat document stored in the MeiliSearch index.
 */

export const PRODUCT_GRAPH_FIELDS = [
  "id",
  "handle",
  "title",
  "subtitle",
  "description",
  "status",
  "thumbnail",
  "created_at",
  "collection.id",
  "collection.title",
  "categories.id",
  "categories.handle",
  "categories.name",
  "tags.value",
  "type.value",
  "variants.title",
  "variants.sku",
  "options.title",
  "options.values.value",
] as const

export type ProductSearchDocument = {
  id: string
  handle: string | null
  title: string
  subtitle: string | null
  description: string | null
  status: string
  thumbnail: string | null
  created_at: number
  collection_id: string | null
  collection_title: string | null
  category_ids: string[]
  category_handles: string[]
  category_names: string[]
  tag_values: string[]
  type_value: string | null
  variant_titles: string[]
  variant_skus: string[]
  /** lowercased values of the product option literally named "Formă"/"Shape". */
  option_shape: string[]
}

type GraphProduct = {
  id: string
  handle?: string | null
  title?: string | null
  subtitle?: string | null
  description?: string | null
  status?: string | null
  thumbnail?: string | null
  created_at?: string | Date | null
  collection?: { id?: string; title?: string } | null
  categories?: ({ id?: string; handle?: string; name?: string } | null)[] | null
  tags?: ({ value?: string } | null)[] | null
  type?: { value?: string } | null
  variants?: ({ title?: string; sku?: string } | null)[] | null
  options?:
    | ({ title?: string; values?: ({ value?: string } | null)[] } | null)[]
    | null
}

const SHAPE_OPTION_TITLES = ["formă", "forma", "shape"]

const clean = (values: (string | undefined | null)[]): string[] => [
  ...new Set(values.filter((v): v is string => Boolean(v && v.trim()))),
]

export function toProductDocument(
  product: GraphProduct
): ProductSearchDocument {
  const categories = (product.categories ?? []).filter(Boolean) as {
    id?: string
    handle?: string
    name?: string
  }[]

  const shapeOption = (product.options ?? [])
    .filter(Boolean)
    .find((o) => SHAPE_OPTION_TITLES.includes((o!.title ?? "").trim().toLowerCase()))

  return {
    id: product.id,
    handle: product.handle ?? null,
    title: product.title ?? "",
    subtitle: product.subtitle ?? null,
    description: product.description ?? null,
    status: product.status ?? "draft",
    thumbnail: product.thumbnail ?? null,
    created_at: product.created_at
      ? new Date(product.created_at).getTime()
      : 0,
    collection_id: product.collection?.id ?? null,
    collection_title: product.collection?.title ?? null,
    category_ids: clean(categories.map((c) => c.id)),
    category_handles: clean(categories.map((c) => c.handle)),
    category_names: clean(categories.map((c) => c.name)),
    tag_values: clean((product.tags ?? []).filter(Boolean).map((t) => t!.value)),
    type_value: product.type?.value ?? null,
    variant_titles: clean(
      (product.variants ?? []).filter(Boolean).map((v) => v!.title)
    ),
    variant_skus: clean(
      (product.variants ?? []).filter(Boolean).map((v) => v!.sku)
    ),
    option_shape: clean(
      (shapeOption?.values ?? [])
        .filter(Boolean)
        .map((v) => v!.value?.toLowerCase())
    ),
  }
}

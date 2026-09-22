/**
 * Search index configuration (task 25 — MeiliSearch).
 *
 * MeiliSearch normalizes diacritics by default (accent-insensitive), so a
 * search for "oglinda" matches "oglindă" with no extra work — this is the main
 * reason for choosing it over the Postgres `q` ILIKE fallback.
 *
 * `option_*` / `shape` filter attributes are declared here already so the
 * "Alege din vitrină" shape filter (task 5) can reuse this index without a
 * settings migration.
 */

export const PRODUCT_INDEX = process.env.MEILISEARCH_PRODUCT_INDEX || "products"

export const PRODUCT_INDEX_SETTINGS: Record<string, unknown> = {
  // Order matters: earlier attributes weigh more in ranking.
  searchableAttributes: [
    "title",
    "subtitle",
    "collection_title",
    "category_names",
    "tag_values",
    "type_value",
    "variant_titles",
    "variant_skus",
    "description",
  ],
  // Everything the storefront card needs to render without a second DB round-trip.
  displayedAttributes: [
    "id",
    "handle",
    "title",
    "subtitle",
    "thumbnail",
    "status",
    "collection_id",
    "collection_title",
    "category_ids",
    "category_handles",
  ],
  filterableAttributes: [
    "status",
    "collection_id",
    "category_ids",
    "category_handles",
    "tag_values",
    "type_value",
    "option_shape",
  ],
  sortableAttributes: ["created_at", "title"],
  rankingRules: [
    "words",
    "typo",
    "proximity",
    "attribute",
    "sort",
    "exactness",
  ],
  // Short RO words ("rama", "led") shouldn't tolerate as many typos.
  typoTolerance: {
    minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 },
  },
}

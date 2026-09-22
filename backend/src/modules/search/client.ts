/**
 * MeiliSearch connection, configured explicitly from env (no auto-detect —
 * project convention). The module is only registered in `medusa-config.ts`
 * when both vars are present, but callers still guard with `isSearchConfigured()`
 * because subscribers/jobs run regardless.
 *
 *   MEILISEARCH_HOST      e.g. http://127.0.0.1:7700
 *   MEILISEARCH_API_KEY   master key or an admin API key
 *   MEILISEARCH_PRODUCT_INDEX  optional, defaults to "products"
 *
 * `meilisearch` (>=0.50) is ESM-only; this backend is CommonJS, so the client is
 * pulled in with a dynamic `import()` (Node resolves it fine at runtime).
 */

export const isSearchConfigured = (): boolean =>
  Boolean(process.env.MEILISEARCH_HOST && process.env.MEILISEARCH_API_KEY)

// Minimal surface we use — avoids a type-only import of the ESM package under
// Node16 module resolution.
export type MeiliIndex = {
  updateSettings: (settings: Record<string, unknown>) => Promise<unknown>
  addDocuments: (
    docs: Record<string, unknown>[],
    opts?: { primaryKey?: string }
  ) => Promise<unknown>
  deleteDocuments: (ids: string[]) => Promise<unknown>
  deleteAllDocuments: () => Promise<unknown>
  search: (
    q: string,
    opts?: { limit?: number; offset?: number; filter?: string | string[] }
  ) => Promise<{
    hits: Record<string, unknown>[]
    estimatedTotalHits?: number
  }>
}

export type MeiliClient = {
  createIndex: (
    uid: string,
    opts?: { primaryKey?: string }
  ) => Promise<unknown>
  index: (uid: string) => MeiliIndex
  health: () => Promise<{ status: string }>
}

let cached: MeiliClient | null = null

export const getMeiliClient = async (): Promise<MeiliClient> => {
  if (!isSearchConfigured()) {
    throw new Error(
      "MeiliSearch nu e configurat (MEILISEARCH_HOST / MEILISEARCH_API_KEY)."
    )
  }
  if (!cached) {
    const { Meilisearch } = await import("meilisearch")
    cached = new Meilisearch({
      host: process.env.MEILISEARCH_HOST!,
      apiKey: process.env.MEILISEARCH_API_KEY!,
    }) as unknown as MeiliClient
  }
  return cached
}

import { sdk } from "@/lib/config"
import { listCategories } from "@/lib/data/categories"
import { listCollections } from "@/lib/data/collections"
import { listRegions } from "@/lib/data/regions"
import { getBaseURL } from "@/lib/util/env"
import { HttpTypes } from "@medusajs/types"
import { MetadataRoute } from "next"

// Static, public routes that exist for every country code. Keep this list in
// sync with new pages — see reload_sitemap.md at the repo root.
const STATIC_PATHS = [
  "",
  "/store",
  "/contact",
  "/privacy-policy",
  "/terms-of-sale",
  "/cookie-policy",
]

const PRODUCT_PAGE = 100
const MAX_PRODUCTS = 5000

const getCountryCodes = async (): Promise<string[]> => {
  const regions = await listRegions()
  const codes = new Set<string>()
  regions.forEach((r) =>
    r.countries?.forEach((c) => c?.iso_2 && codes.add(c.iso_2))
  )
  return Array.from(codes)
}

const getAllProducts = async (): Promise<
  Pick<HttpTypes.StoreProduct, "handle" | "updated_at">[]
> => {
  const all: Pick<HttpTypes.StoreProduct, "handle" | "updated_at">[] = []

  for (let offset = 0; offset < MAX_PRODUCTS; offset += PRODUCT_PAGE) {
    const { products } = await sdk.client.fetch<{
      products: HttpTypes.StoreProduct[]
    }>("/store/products", {
      method: "GET",
      query: {
        limit: PRODUCT_PAGE,
        offset,
        fields: "handle,updated_at",
      },
    })

    all.push(...products.map((p) => ({ handle: p.handle, updated_at: p.updated_at })))
    if (products.length < PRODUCT_PAGE) break
  }

  return all
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseURL()

  try {
    const [countryCodes, products, categories, { collections }] =
      await Promise.all([
        getCountryCodes(),
        getAllProducts(),
        listCategories({ limit: 1000 }).catch(() => []),
        listCollections({ limit: "1000" }).catch(() => ({ collections: [] })),
      ])

    const codes = countryCodes.length ? countryCodes : ["ro"]
    const now = new Date()
    const entries: MetadataRoute.Sitemap = []

    for (const code of codes) {
      const prefix = `${baseUrl}/${code}`

      for (const path of STATIC_PATHS) {
        entries.push({
          url: `${prefix}${path}`,
          lastModified: now,
          changeFrequency: path === "" ? "daily" : "weekly",
          priority: path === "" ? 1 : 0.6,
        })
      }

      for (const p of products) {
        if (!p.handle) continue
        entries.push({
          url: `${prefix}/products/${p.handle}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        })
      }

      for (const c of categories) {
        if (!c.handle || c.parent_category) continue
        entries.push({
          url: `${prefix}/categories/${c.handle}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.7,
        })
      }

      for (const col of collections) {
        if (!col.handle) continue
        entries.push({
          url: `${prefix}/collections/${col.handle}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.7,
        })
      }
    }

    return entries
  } catch (e) {
    // Never let a backend hiccup fail the build — fall back to the homepage.
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1,
      },
    ]
  }
}

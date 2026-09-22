import { listProducts } from "@/lib/data/products"
import { getRegion } from "@/lib/data/regions"
import { searchProducts } from "@/lib/data/search"
import { pageAlternates } from "@/lib/util/metadata"
import SearchBar from "@/modules/layout/components/search-bar"
import ProductPreview from "@/modules/products/components/product-preview"
import { Pagination } from "@/modules/store/components/pagination"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import { HttpTypes } from "@medusajs/types"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

export const dynamic = "force-dynamic"

const PRODUCT_LIMIT = 12

type Params = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ q?: string; page?: string }>
}

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const t = await getTranslations("Search")

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: pageAlternates(countryCode, "/search"),
    robots: { index: false, follow: true },
  }
}

async function SearchResults({
  q,
  page,
  countryCode,
}: {
  q: string
  page: number
  countryCode: string
}) {
  const t = await getTranslations("Search")

  const offset = (page - 1) * PRODUCT_LIMIT
  const [{ hits, estimatedTotalHits }, region] = await Promise.all([
    searchProducts(q, { limit: PRODUCT_LIMIT, offset }),
    getRegion(countryCode),
  ])

  if (!region || hits.length === 0) {
    return (
      <p className="text-sm text-lamp-muted">
        {t("noResults", { query: q })}
      </p>
    )
  }

  // Hidratăm hit-urile „ușoare" cu preț/stoc pe regiunea curentă, apoi le punem
  // înapoi în ordinea dată de motorul de căutare (relevanță).
  const ids = hits.map((h) => h.id)
  const {
    response: { products },
  } = await listProducts({
    pageParam: 1,
    queryParams: { id: ids, limit: ids.length } as HttpTypes.StoreProductParams,
    countryCode,
  })

  const byId = new Map(products.map((p) => [p.id, p]))
  const ordered = ids
    .map((id) => byId.get(id))
    .filter((p): p is HttpTypes.StoreProduct => Boolean(p))

  const totalPages = Math.ceil(estimatedTotalHits / PRODUCT_LIMIT)

  return (
    <>
      <p className="text-sm text-lamp-muted">
        {t("resultsCount", { count: estimatedTotalHits })}
      </p>
      <ul className="grid grid-cols-1 w-full small:grid-cols-3 medium:grid-cols-4 gap-3">
        {ordered.map((p) => (
          <li key={p.id}>
            <ProductPreview product={p} region={region} />
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <Pagination
          data-testid="search-pagination"
          page={page}
          totalPages={totalPages}
        />
      )}
    </>
  )
}

export default async function SearchPage(props: Params) {
  const { countryCode } = await props.params
  const { q = "", page: pageParam } = await props.searchParams
  const query = q.trim()
  const page = pageParam ? Math.max(parseInt(pageParam, 10) || 1, 1) : 1
  const t = await getTranslations("Search")

  return (
    <div className="bg-lamp-bg">
      <div className="flex flex-col py-8 content-container gap-6">
        <header className="relative pb-4">
          <p className="plate-label">{t("kicker")}</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide text-lamp-ink">
            {query ? t("titleFor", { query }) : t("titleEmpty")}
          </h1>
          <span className="rule-draw absolute bottom-0 left-0 h-px w-full bg-brass/40" />
        </header>

        <div className="max-w-xl">
          <SearchBar variant="panel" autoFocus={!query} />
        </div>

        {query ? (
          <Suspense
            key={`${query}-${page}`}
            fallback={<SkeletonProductGrid />}
          >
            <SearchResults
              q={query}
              page={page}
              countryCode={countryCode}
            />
          </Suspense>
        ) : (
          <p className="text-sm text-lamp-muted">{t("emptyHint")}</p>
        )}
      </div>
    </div>
  )
}

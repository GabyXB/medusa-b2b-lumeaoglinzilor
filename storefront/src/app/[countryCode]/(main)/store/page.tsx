import { listCategories } from "@/lib/data/categories"
import { retrieveCustomer } from "@/lib/data/customer"
import CategoryVitrine from "@/modules/home/components/category-vitrine"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@/modules/store/components/refinement-list"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import StoreBreadcrumb from "@/modules/store/components/store-breadcrumb"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { pageAlternates, pageSocial } from "@/lib/util/metadata"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

export const dynamicParams = true

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const t = await getTranslations("Store")

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    ...pageSocial(t("metaTitle"), t("metaDescription")),
    alternates: pageAlternates(countryCode, "/store"),
  }
}

type Params = {
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
  }>
  params: Promise<{
    countryCode: string
  }>
}

export default async function StorePage(props: Params) {
  const params = await props.params
  const searchParams = await props.searchParams
  const { sortBy, page } = searchParams

  const sort = sortBy || "created_at"
  const pageNumber = page ? parseInt(page) : 1

  const [categories, customer, t] = await Promise.all([
    listCategories(),
    retrieveCustomer(),
    getTranslations("Store"),
  ])

  return (
    <div className="bg-lamp-bg">
      <div
        className="flex flex-col pt-8 content-container gap-6"
        data-testid="category-header"
      >
        <StoreBreadcrumb />
        <header className="relative pb-4">
          <p className="plate-label">{t("catalogKicker")}</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide text-lamp-ink">
            {t("catalogTitle")}
          </h1>
          <span className="rule-draw absolute bottom-0 left-0 h-px w-full bg-brass/40" />
        </header>
      </div>
      <CategoryVitrine categories={categories} />
      <div
        className="flex flex-col pb-8 content-container gap-6"
        data-testid="category-container"
      >
        <div className="flex flex-col small:flex-row small:items-start gap-6">
          <RefinementList sortBy={sort} categories={categories} />
          <div className="w-full">
            <Suspense fallback={<SkeletonProductGrid />}>
              <PaginatedProducts
                sortBy={sort}
                page={pageNumber}
                countryCode={params.countryCode}
                customer={customer}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}

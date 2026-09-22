import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@/modules/store/components/refinement-list"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import StoreBreadcrumb from "@/modules/store/components/store-breadcrumb"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { HttpTypes } from "@medusajs/types"
import { useTranslations } from "next-intl"
import { Suspense } from "react"

const StoreTemplate = ({
  sortBy,
  page,
  countryCode,
  categories,
}: {
  sortBy?: SortOptions
  page?: string
  countryCode: string
  categories?: HttpTypes.StoreProductCategory[]
}) => {
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"
  const t = useTranslations("Store")

  return (
    <div className="bg-lamp-bg">
      <div
        className="flex flex-col py-8 content-container gap-6"
        data-testid="category-container"
      >
        <StoreBreadcrumb />
        <header className="relative pb-4">
          <p className="plate-label">{t("catalogKicker")}</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide text-lamp-ink">
            {t("catalogTitle")}
          </h1>
          <span className="rule-draw absolute bottom-0 left-0 h-px w-full bg-brass/40" />
        </header>
        <div className="flex flex-col small:flex-row small:items-start gap-6">
          <RefinementList sortBy={sort} categories={categories} />
          <div className="w-full">
            <Suspense fallback={<SkeletonProductGrid />}>
              <PaginatedProducts
                sortBy={sort}
                page={pageNumber}
                countryCode={countryCode}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StoreTemplate

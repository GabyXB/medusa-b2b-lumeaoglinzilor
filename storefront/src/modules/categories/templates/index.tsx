import { listCategoryAttributeFilters } from "@/lib/data/catalog"
import {
  AttributeSelection,
  hasAnyAttributeSelection,
} from "@/lib/util/attribute-filter-query"
import CategoryBreadcrumb from "@/modules/categories/category-breadcrumb"
import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@/modules/store/components/refinement-list"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { ArrowUturnLeft } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Container, Text } from "@medusajs/ui"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import { Suspense } from "react"

export default async function CategoryTemplate({
  categories,
  currentCategory,
  sortBy,
  page,
  attributes = {},
  countryCode,
}: {
  categories: HttpTypes.StoreProductCategory[]
  currentCategory: HttpTypes.StoreProductCategory
  sortBy?: SortOptions
  page?: string
  attributes?: AttributeSelection
  countryCode: string
}) {
  const t = await getTranslations("CategoryPage")
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"

  if (!currentCategory || !countryCode) notFound()

  const attributeFilters = await listCategoryAttributeFilters(currentCategory.id)
  const filtersActive = hasAnyAttributeSelection(attributes)

  return (
    <div className="bg-lamp-bg">
      <div
        className="flex flex-col py-8 content-container gap-6"
        data-testid="category-container"
      >
        <CategoryBreadcrumb
          categories={categories}
          category={currentCategory}
        />
        <header className="relative pb-4">
          <p className="plate-label">{t("breadcrumbBase")}</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide text-lamp-ink">
            {currentCategory.name}
          </h1>
          <span className="rule-draw absolute bottom-0 left-0 h-px w-full bg-brass/40" />
        </header>
        <div className="flex flex-col small:flex-row small:items-start gap-6">
          <RefinementList
            sortBy={sort}
            categories={categories}
            currentCategory={currentCategory}
            listName={currentCategory.name}
            data-testid="sort-by-container"
            attributeFilters={attributeFilters}
            hideOptionsPicker
          />
          <div className="w-full">
            {currentCategory.products?.length === 0 && !filtersActive ? (
              <Container className="flex flex-col gap-2 justify-center text-center items-center text-sm text-lamp-muted">
                <Text className="font-medium">{t("noProducts")}</Text>
                <LocalizedClientLink
                  href="/store"
                  className="flex gap-2 items-center"
                >
                  <Button variant="secondary">
                    {t("backToAllProducts")}
                    <ArrowUturnLeft className="w-4 h-4" />
                  </Button>
                </LocalizedClientLink>
              </Container>
            ) : (
              <Suspense
                fallback={
                  <SkeletonProductGrid
                    count={currentCategory.products?.length}
                  />
                }
              >
                <PaginatedProducts
                  sortBy={sort}
                  page={pageNumber}
                  categoryId={currentCategory.id}
                  countryCode={countryCode}
                  attributes={filtersActive ? attributes : undefined}
                />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

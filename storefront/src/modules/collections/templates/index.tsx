import CollectionBreadcrumb from "@/modules/collections/collection-breadcrumb"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@/modules/store/components/refinement-list"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import PaginatedProducts from "@/modules/store/templates/paginated-products"
import { HttpTypes } from "@medusajs/types"
import { Suspense } from "react"

export default function CollectionTemplate({
  sortBy,
  collection,
  page,
  countryCode,
}: {
  sortBy?: SortOptions
  collection: HttpTypes.StoreCollection
  page?: string
  countryCode: string
}) {
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"

  return (
    <div className="bg-lamp-bg">
      <div className="flex flex-col py-8 content-container gap-6">
        <CollectionBreadcrumb collection={collection} />
        <header className="relative pb-4">
          <p className="plate-label">Colecție</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide text-lamp-ink">
            {collection.title}
          </h1>
          <span className="rule-draw absolute bottom-0 left-0 h-px w-full bg-brass/40" />
        </header>
        <div className="flex flex-col small:flex-row small:items-start gap-6">
          <RefinementList
            sortBy={sort}
            listName={collection.title}
            hideOptionsPicker
          />
          <div className="w-full">
            <Suspense fallback={<SkeletonProductGrid />}>
              <PaginatedProducts
                sortBy={sort}
                page={pageNumber}
                collectionId={collection.id}
                countryCode={countryCode}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}

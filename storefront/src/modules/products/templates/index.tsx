import { HttpTypes } from "@medusajs/types"
import ImageGallery from "@/modules/products/components/image-gallery"
import ProductActions from "@/modules/products/components/product-actions"
import ProductTabs from "@/modules/products/components/product-tabs"
import RelatedProducts from "@/modules/products/components/related-products"
import ProductInfo from "@/modules/products/templates/product-info"
import SkeletonRelatedProducts from "@/modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"
import React, { Suspense } from "react"
import ProductActionsWrapper from "./product-actions-wrapper"
import ProductFacts from "../components/product-facts"
import ProductDimensions from "../components/product-dimensions"
import WallTool from "../components/product-dimensions/wall-tool"
import ProductStickyBar from "../components/product-sticky-bar"
import { SelectedVariantProvider } from "../components/selected-variant"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  return (
    <div className="flex flex-col gap-y-2 my-2">
      <ProductStickyBar product={product} />

      {/* "Reflecția" — a mirror reflects, so the page mirrors: the photo on
          one side, its facts answering back on the other, split by a single
          brass seam. Both sides sit inside one shared lamp-panel frame, so
          neither reads as boxed differently than the other; the info side
          centers vertically so a short spec sheet still reads as balanced
          against a taller photo, not truncated. */}
      <SelectedVariantProvider>
      <div className="content-container w-full">
        <div
          className="lamp-panel grid grid-cols-1 md:grid-cols-[1fr_2px_1fr] gap-x-0 gap-y-10 md:gap-x-10 w-full p-6 small:p-12"
          data-testid="product-container"
        >
          <div
            className="w-full animate-lamp-in"
            style={{ animationDelay: "60ms" }}
          >
            <ImageGallery product={product} />
          </div>

          <div
            className="hidden md:block bg-brass/60 self-stretch"
            aria-hidden="true"
          />
          <div
            className="md:hidden h-px w-full bg-brass/60"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-6 w-full md:self-center">
            <div
              className="animate-lamp-in flex flex-col gap-6"
              style={{ animationDelay: "140ms" }}
            >
              <ProductInfo product={product} />
              <ProductDimensions product={product} />
            </div>
            <div
              className="animate-lamp-in w-full"
              style={{ animationDelay: "220ms" }}
            >
              <div id="buy" className="w-full scroll-mt-24">
                <Suspense
                  fallback={
                    <ProductActions product={product} region={region} />
                  }
                >
                  <ProductActionsWrapper id={product.id} region={region} />
                </Suspense>
              </div>
            </div>
            <div
              className="animate-lamp-in"
              style={{ animationDelay: "280ms" }}
            >
              <ProductFacts product={product} />
            </div>
          </div>
        </div>
      </div>
      <WallTool product={product} />
      </SelectedVariantProvider>
      <div className="content-container">
        <ProductTabs product={product} />
      </div>
      <div
        className="content-container"
        data-testid="related-products-container"
      >
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </div>
    </div>
  )
}

export default ProductTemplate

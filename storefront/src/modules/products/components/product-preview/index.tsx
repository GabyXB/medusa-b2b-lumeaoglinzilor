import { getProductPrice } from "@/lib/util/get-product-price"
import { getProductStock, LOW_STOCK_THRESHOLD } from "@/lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import { Text, clx } from "@medusajs/ui"
import { getTranslations } from "next-intl/server"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Thumbnail from "../thumbnail"
import PreviewAddToCart from "./preview-add-to-cart"
import PreviewPrice from "./price"

export default async function ProductPreview({
  product,
  isFeatured,
  region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  if (!product) {
    return null
  }

  const t = await getTranslations("ProductPage")

  const { cheapestPrice } = getProductPrice({
    product,
  })

  const { anyManaged, totalQuantity, anyBackorder, anyInStock } =
    getProductStock(product)
  // totalQuantity only sums tracked (manage_inventory) variants - a product
  // can still have an untracked variant that's always purchasable, so don't
  // show "out of stock" when one covers it.
  const showsStockBadge =
    anyManaged && !(totalQuantity <= 0 && !anyBackorder && anyInStock)

  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group">
      <div
        data-testid="product-wrapper"
        className="lamp-panel flex flex-col gap-3 relative w-full overflow-hidden p-3 transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:border-brass group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_-24px_rgba(60,45,20,0.45)]"
      >
        <div className="relative w-full bg-lamp-raised pt-5 px-5 pb-0 overflow-hidden">
          <div className="relative aspect-[4/3]">
            <Thumbnail
              thumbnail={product.thumbnail}
              images={product.images}
              size="square"
              isFeatured={isFeatured}
              alt={product.title}
            />
          </div>
          {/* the mirror's reflection: a faded, flipped echo of the product */}
          <div
            className="relative h-9 scale-y-[-1] opacity-25 [mask-image:linear-gradient(to_top,black,transparent_85%)] pointer-events-none"
            aria-hidden="true"
          >
            <Thumbnail
              thumbnail={product.thumbnail}
              images={product.images}
              size="square"
            />
          </div>
          {/* a pane of light sweeps the glass on hover */}
          <div className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-12deg] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[130%]" />
        </div>
        <div className="flex flex-col gap-1">
          {product.collection?.title && (
            <span className="plate-label">{product.collection.title}</span>
          )}
          <Text
            className="text-lamp-ink font-medium leading-snug"
            data-testid="product-title"
          >
            {product.title}
          </Text>
        </div>
        <div className="flex flex-col gap-0 mt-auto">
          {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          {cheapestPrice && (
            <Text className="text-lamp-muted text-[0.65rem]">
              {t(cheapestPrice.is_tax_inclusive ? "inclVat" : "exclVat")}
            </Text>
          )}
        </div>
        <div className="flex justify-between items-center pt-2 border-t hairline">
          <div className="flex flex-row gap-1.5 items-center">
            {showsStockBadge ? (
              <>
                <span
                  aria-hidden="true"
                  className={clx("text-sm leading-none", {
                    "text-emerald-700": totalQuantity > LOW_STOCK_THRESHOLD,
                    "text-amber-600":
                      totalQuantity <= LOW_STOCK_THRESHOLD && totalQuantity > 0,
                    "text-red-600": totalQuantity <= 0 && !anyBackorder,
                    "text-lamp-muted": totalQuantity <= 0 && anyBackorder,
                  })}
                >
                  •
                </span>
                <Text className="text-lamp-muted text-xs">
                  {totalQuantity > 0
                    ? t("itemsLeft", { count: totalQuantity })
                    : anyBackorder
                    ? t("backorderAvailable")
                    : t("outOfStock")}
                </Text>
              </>
            ) : (
              <span />
            )}
          </div>
          <PreviewAddToCart product={product} region={region} />
        </div>
      </div>
    </LocalizedClientLink>
  )
}

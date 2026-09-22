import {
  CheckCircleSolid,
  ExclamationCircleSolid,
  XCircleSolid,
} from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { getProductStock, LOW_STOCK_THRESHOLD } from "@/lib/util/inventory"
import { useTranslations } from "next-intl"

const ProductFacts = ({ product }: { product: HttpTypes.StoreProduct }) => {
  const t = useTranslations("ProductPage")
  const { anyManaged, totalQuantity, anyBackorder, anyInStock } =
    getProductStock(product)

  const renderStock = () => {
    if (!anyManaged) {
      return null
    }

    if (totalQuantity <= 0) {
      if (anyBackorder) {
        return (
          <span className="flex items-center gap-x-2 text-lamp-muted text-sm">
            <ExclamationCircleSolid className="text-amber-600" />{" "}
            {t("backorderAvailable")}
          </span>
        )
      }
      // totalQuantity only sums tracked (manage_inventory) variants - a
      // product can still have an untracked variant that's always
      // purchasable, so don't claim "out of stock" when one covers it.
      if (!anyInStock) {
        return (
          <span className="flex items-center gap-x-2 text-lamp-muted text-sm">
            <XCircleSolid className="text-red-600" /> {t("outOfStock")}
          </span>
        )
      }
      return null
    }

    if (totalQuantity > LOW_STOCK_THRESHOLD) {
      return (
        <span className="flex items-center gap-x-2 text-lamp-muted text-sm">
          <CheckCircleSolid className="text-emerald-700" />{" "}
          {t("inStockImmediate", { count: totalQuantity })}
        </span>
      )
    }

    return (
      <span className="flex items-center gap-x-2 text-lamp-muted text-sm">
        <ExclamationCircleSolid className="text-amber-600" />{" "}
        {t("limitedStock", { count: totalQuantity })}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-y-2 w-full">
      {renderStock()}
    </div>
  )
}

export default ProductFacts

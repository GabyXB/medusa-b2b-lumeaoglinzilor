import { HttpTypes } from "@medusajs/types"

/** Quantity at/below which stock is flagged "limited" instead of "in stock". */
export const LOW_STOCK_THRESHOLD = 10

type StockVariant = Pick<
  HttpTypes.StoreProductVariant,
  "manage_inventory" | "allow_backorder" | "inventory_quantity"
>

export type VariantStock = {
  /** false only when the variant explicitly opts out of inventory management */
  managed: boolean
  /** available quantity (0 when not reported) */
  quantity: number
  /** variant can still be ordered when out of stock */
  backorder: boolean
  /** whether the variant can be added to the cart right now */
  inStock: boolean
}

export const getVariantStock = (variant?: StockVariant): VariantStock => {
  const managed = variant?.manage_inventory !== false
  const backorder = variant?.allow_backorder === true
  const quantity = variant?.inventory_quantity ?? 0

  return {
    managed,
    quantity,
    backorder,
    inStock: !managed || backorder || quantity > 0,
  }
}

export const getProductStock = (
  product?: Pick<HttpTypes.StoreProduct, "variants">
) => {
  const variants = (product?.variants ?? []) as StockVariant[]
  const managedVariants = variants.filter((v) => v.manage_inventory !== false)

  return {
    /** at least one variant tracks inventory — otherwise stock is meaningless */
    anyManaged: managedVariants.length > 0,
    totalQuantity: managedVariants.reduce(
      (acc, v) => acc + (v.inventory_quantity ?? 0),
      0
    ),
    anyBackorder: variants.some((v) => v.allow_backorder === true),
    anyInStock: variants.some((v) => getVariantStock(v).inStock),
  }
}

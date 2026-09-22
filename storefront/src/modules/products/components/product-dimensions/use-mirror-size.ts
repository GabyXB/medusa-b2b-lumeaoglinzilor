"use client"

import { HttpTypes } from "@medusajs/types"
import { useSelectedVariant } from "../selected-variant"

const mm2cm = (mm?: number | null) =>
  mm && mm > 0 ? Math.round(mm / 10) : null

// Size of the mirror being viewed, in cm. The chosen variant wins; each axis
// falls back to the product's own value. `pickVariant` = there is a choice to
// make and no size to show until the shopper makes it.
export function useMirrorSize(product: HttpTypes.StoreProduct) {
  const { variantId } = useSelectedVariant()
  const variant = product.variants?.find((v) => v.id === variantId)
  const w = mm2cm(variant?.width || product.width)
  const h = mm2cm(variant?.height || product.height)
  const d = mm2cm(variant?.length || product.length)
  const pickVariant = !w && !h && (product.variants?.length ?? 0) > 1 && !variant
  return { w, h, d, pickVariant }
}

"use client"

import { HttpTypes } from "@medusajs/types"
import { useTranslations } from "next-intl"
import { useMirrorSize } from "./use-mirror-size"

/**
 * Size line for the buy column: the fact, on one line, right under the title.
 * The exploratory "see it on your wall" tool lives in its own section
 * (`wall-tool.tsx`) so it never pushes price and add-to-cart down the page.
 */
const ProductDimensions = ({
  product,
}: {
  product: HttpTypes.StoreProduct
}) => {
  const t = useTranslations("ProductPage")
  const { w, h, d, pickVariant } = useMirrorSize(product)

  if (!w || !h) {
    return (
      <p className="text-sm text-lamp-muted">
        {pickVariant ? t("chooseVariantAbove") : t("dimensionsOnRequest")}
      </p>
    )
  }

  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-display text-2xl tabular-nums tracking-wide text-lamp-ink">
        {w} &times; {h} <span className="text-base text-lamp-muted">cm</span>
      </span>
      {d && (
        <span className="text-sm tabular-nums text-lamp-muted">
          {t("depthLabel", { value: d })}
        </span>
      )}
      <a
        href="#vezi-pe-perete"
        className="text-sm text-brass-deep underline underline-offset-4 hover:text-lamp-ink"
      >
        {t("onYourWall")}
      </a>
    </p>
  )
}

export default ProductDimensions

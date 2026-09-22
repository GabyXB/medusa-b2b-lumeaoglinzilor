"use client"

import { getProductPrice } from "@/lib/util/get-product-price"
import { STORE_NAME } from "@/lib/site-config"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"
import { HttpTypes } from "@medusajs/types"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"

/**
 * Sticky PDP bar — adopted from RO retail (Altex et al.): once the buyer scrolls
 * past the main buy block, a compact shelf keeps the name, price and action in
 * reach. It sits above the nav so nothing competes with it; the logo stays for
 * wayfinding.
 */
const ProductStickyBar = ({
  product,
}: {
  product: HttpTypes.StoreProduct
}) => {
  const t = useTranslations("ProductPage")
  const [visible, setVisible] = useState(false)
  const { cheapestPrice } = getProductPrice({ product })

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const goToBuy = () => {
    document
      .getElementById("buy")
      ?.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  return (
    <div
      className={`fixed inset-x-0 top-0 z-[55] border-b border-lamp-line bg-lamp-surface/95 backdrop-blur transition-transform duration-300 ${
        visible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <div className="content-container flex items-center gap-4 py-2.5">
        <LocalizedClientLink
          href="/"
          className="hidden shrink-0 text-lamp-ink small:block"
          aria-label={STORE_NAME}
        >
          <LogoIcon className="h-6 w-6" />
        </LocalizedClientLink>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm tracking-wide text-lamp-ink">
            {product.title}
          </p>
          {cheapestPrice && (
            <p className="text-xs text-lamp-muted tabular-nums">
              {t("fromPrice", { price: cheapestPrice.calculated_price })}
            </p>
          )}
        </div>
        <button onClick={goToBuy} className="brass-btn shrink-0 whitespace-nowrap">
          {t("selectOptions")}
        </button>
      </div>
    </div>
  )
}

export default ProductStickyBar

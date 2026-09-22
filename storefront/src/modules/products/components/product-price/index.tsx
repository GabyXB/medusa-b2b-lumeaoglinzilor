import { clx, Text } from "@medusajs/ui"
import { getProductPrice } from "@/lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import { useTranslations } from "next-intl"

export default function ProductPrice({
  product,
}: {
  product: HttpTypes.StoreProduct
}) {
  const t = useTranslations("ProductPage")
  const { cheapestPrice } = getProductPrice({
    product,
  })

  if (!cheapestPrice) {
    return <div className="block w-32 h-9 bg-lamp-raised animate-pulse" />
  }

  return (
    <div className="flex flex-col text-lamp-ink">
      <span
        className={clx({
          "text-ui-fg-interactive": cheapestPrice.price_type === "sale",
        })}
      >
        <Text
          className="font-medium text-xl"
          data-testid="product-price"
          data-value={cheapestPrice.calculated_price_number}
        >
          {t("fromPrice", { price: cheapestPrice.calculated_price })}
        </Text>
        <Text className="text-lamp-muted text-[0.6rem]">
          {t(cheapestPrice.is_tax_inclusive ? "inclVat" : "exclVat")}
        </Text>
      </span>
      {cheapestPrice.price_type === "sale" && (
        <p
          className="line-through text-lamp-muted"
          data-testid="original-product-price"
          data-value={cheapestPrice.original_price_number}
        >
          {cheapestPrice.original_price}
        </p>
      )}
    </div>
  )
}

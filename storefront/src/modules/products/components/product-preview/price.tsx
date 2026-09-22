import { VariantPrice } from "@/lib/util/get-product-price"
import { Text, clx } from "@medusajs/ui"
import { getTranslations } from "next-intl/server"

// TODO: Price needs to access price list type
export default async function PreviewPrice({ price }: { price: VariantPrice }) {
  if (!price) {
    return null
  }

  const t = await getTranslations("ProductPage")

  return (
    <>
      {price.price_type === "sale" && (
        <Text
          className="line-through text-lamp-muted"
          data-testid="original-price"
        >
          {price.original_price}
        </Text>
      )}

      <Text
        className={clx("text-lamp-ink font-medium text-lg", {
          "text-ui-fg-interactive": price.price_type === "sale",
        })}
        data-testid="price"
      >
        {t("fromPrice", { price: price.calculated_price })}
      </Text>
    </>
  )
}

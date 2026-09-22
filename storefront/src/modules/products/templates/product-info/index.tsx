import { HttpTypes } from "@medusajs/types"
import { Text } from "@medusajs/ui"

type ProductInfoProps = {
  product: HttpTypes.StoreProduct
}

const ProductInfo = async ({ product }: ProductInfoProps) => {
  return (
    <div id="product-info" className="w-full">
      <div className="flex flex-col gap-y-3 w-full">
        <h1
          className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.1] tracking-wide text-lamp-ink"
          data-testid="product-title"
        >
          {product.title}
        </h1>

        {product.subtitle && (
          <Text
            className="text-lg text-lamp-muted whitespace-pre-line"
            data-testid="product-description"
          >
            {product.subtitle}
          </Text>
        )}
      </div>
    </div>
  )
}

export default ProductInfo

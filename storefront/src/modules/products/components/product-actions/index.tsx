"use client"

import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import { getProductPrice } from "@/lib/util/get-product-price"
import { getVariantStock } from "@/lib/util/inventory"
import { HttpTypes } from "@medusajs/types"
import { IconButton, Input, Text, clx } from "@medusajs/ui"
import { MinusMini, PlusMini } from "@medusajs/icons"
import Button from "@/modules/common/components/button"
import ShoppingBag from "@/modules/common/icons/shopping-bag"
import { useTranslations } from "next-intl"
import { useEffect, useMemo, useState } from "react"
import { useSelectedVariant } from "../selected-variant"
import ProductPrice from "../product-price"
import ProductVariantsTable from "../product-variants-table"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
}

// Past this many variants a pill picker gets unwieldy - the bulk grid is the
// better default (and stays reachable from the simple view either way).
const SIMPLE_VARIANT_THRESHOLD = 3

export default function ProductActions({
  product,
  region,
}: ProductActionsProps) {
  const t = useTranslations("ProductPage")

  const realOptions = useMemo(
    () => (product.options ?? []).filter((o) => o.title !== "Default option"),
    [product.options]
  )
  const variantCount = product.variants?.length ?? 0
  const canToggleBulk = variantCount > 1

  const [showBulk, setShowBulk] = useState(
    variantCount > SIMPLE_VARIANT_THRESHOLD
  )
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    // Nothing for the shopper to actually choose - either no real options,
    // or every option has exactly one value - so preselect the only variant.
    const allSingleValued = realOptions.every(
      (o) => (o.values?.length ?? 0) <= 1
    )
    if (allSingleValued && product.variants?.[0]) {
      return Object.fromEntries(
        (product.variants[0].options ?? []).map((o) => [o.option_id!, o.value!])
      )
    }
    return {}
  })
  const [quantity, setQuantity] = useState(1)
  const [isAdding, setIsAdding] = useState(false)

  const selectedVariant = useMemo(() => {
    return product.variants?.find((v) =>
      realOptions.every(
        (o) =>
          v.options?.find((vo) => vo.option_id === o.id)?.value ===
          selected[o.id]
      )
    )
  }, [product.variants, realOptions, selected])

  // Tell the dimensions tool which variant's size to draw.
  const { setVariantId } = useSelectedVariant()
  useEffect(
    () => setVariantId(selectedVariant?.id ?? null),
    [selectedVariant?.id, setVariantId]
  )

  const stock = selectedVariant ? getVariantStock(selectedVariant) : null
  const { variantPrice } = selectedVariant
    ? getProductPrice({ product, variantId: selectedVariant.id })
    : { variantPrice: null }

  const max =
    stock && stock.managed && !stock.backorder ? stock.quantity : undefined

  const clamp = (n: number) => {
    const lower = Math.max(n, 1)
    return typeof max === "number" ? Math.min(lower, Math.max(max, 1)) : lower
  }

  const handleSelect = (optionId: string, value: string) => {
    setSelected((prev) => ({ ...prev, [optionId]: value }))
  }

  const handleAddToCart = () => {
    if (!selectedVariant) return

    setIsAdding(true)

    addToCartEventBus.emitCartAdd({
      lineItems: [
        {
          productVariant: { ...selectedVariant, product },
          quantity,
        },
      ],
      regionId: region.id,
    })

    setIsAdding(false)
  }

  const ctaDisabled = !selectedVariant || (!!stock && !stock.inStock)
  const ctaLabel = !selectedVariant
    ? t("selectOptions")
    : stock && !stock.inStock
    ? t("outOfStock")
    : t("addToCart")

  return (
    <div className="flex flex-col gap-y-2 w-full">
      <ProductPrice product={product} />

      {!showBulk ? (
        <div className="flex flex-col gap-y-5 w-full">
          {realOptions.map((option) => (
            <div key={option.id} className="flex flex-col gap-y-2">
              <span className="plate-label">{option.title}</span>
              <div className="flex flex-wrap gap-2">
                {option.values?.map((value) => {
                  const isSelected = selected[option.id] === value.value
                  return (
                    <button
                      key={value.id}
                      type="button"
                      onClick={() => handleSelect(option.id, value.value!)}
                      className={clx(
                        "rounded-[2px] border px-3.5 py-1.5 text-sm transition-colors duration-150",
                        isSelected
                          ? "border-brass bg-brass text-white"
                          : "border-lamp-line bg-lamp-surface text-lamp-ink hover:border-brass"
                      )}
                      aria-pressed={isSelected}
                    >
                      {value.value}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {selectedVariant && variantCount > 1 && (
            <Text className="text-lamp-muted text-sm">
              {variantPrice?.calculated_price}{" "}
              {t(variantPrice?.is_tax_inclusive ? "inclVat" : "exclVat")}
            </Text>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center border border-lamp-line rounded-[2px]">
              <IconButton
                type="button"
                variant="transparent"
                className="rounded-[2px] hover:bg-lamp-line"
                onClick={() => setQuantity((q) => clamp(q - 1))}
                disabled={ctaDisabled || quantity <= 1}
              >
                <MinusMini />
              </IconButton>
              <Input
                value={quantity}
                onChange={(e) => setQuantity(clamp(Number(e.target.value)))}
                type="number"
                min={1}
                max={max}
                disabled={ctaDisabled}
                className="max-w-14 text-center border-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <IconButton
                type="button"
                variant="transparent"
                className="rounded-[2px] hover:bg-lamp-line"
                onClick={() => setQuantity((q) => clamp(q + 1))}
                disabled={
                  ctaDisabled || (typeof max === "number" && quantity >= max)
                }
              >
                <PlusMini />
              </IconButton>
            </div>

            <Button
              onClick={handleAddToCart}
              variant="primary"
              className="h-10 flex-1"
              isLoading={isAdding}
              disabled={ctaDisabled}
              data-testid="add-product-button"
            >
              <ShoppingBag className="text-white" fill={ctaDisabled ? "none" : "#fff"} />
              {ctaLabel}
            </Button>
          </div>

          {canToggleBulk && (
            <button
              type="button"
              onClick={() => setShowBulk(true)}
              className="self-start text-xs text-lamp-muted underline underline-offset-2 hover:text-brass-deep"
            >
              {t("bulkOrderToggle")}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-y-3 w-full">
          <ProductVariantsTable product={product} region={region} />
          {canToggleBulk && variantCount <= SIMPLE_VARIANT_THRESHOLD && (
            <button
              type="button"
              onClick={() => setShowBulk(false)}
              className="self-start text-xs text-lamp-muted underline underline-offset-2 hover:text-brass-deep"
            >
              {t("backToSimple")}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

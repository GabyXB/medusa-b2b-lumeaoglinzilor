"use client"

import { listCartShippingMethods } from "@/lib/data/fulfillment"
import { useCart } from "@/lib/context/cart-context"
import { convertToLocale } from "@/lib/util/money"
import Divider from "@/modules/common/components/divider"
import { Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import React, { useEffect, useState } from "react"

const CartTotals: React.FC = () => {
  const t = useTranslations("Totals")
  const { isUpdatingCart, cart } = useCart()

  const cartId = cart?.id
  const hasShippingMethod = !!cart?.shipping_methods?.length

  // No shipping method chosen yet: fetch the available options so we can
  // show "from X" instead of a misleading "0" shipping line. Only needed
  // until a method is picked, hence the hasShippingMethod guard.
  const [cheapestShippingAmount, setCheapestShippingAmount] = useState<
    number | null
  >(null)

  useEffect(() => {
    if (!cartId || hasShippingMethod) {
      setCheapestShippingAmount(null)
      return
    }

    let isCancelled = false

    listCartShippingMethods(cartId).then((options) => {
      if (isCancelled || !options) return

      const amounts = options
        .map((option) => option.amount)
        .filter((amount): amount is number => typeof amount === "number")

      setCheapestShippingAmount(amounts.length ? Math.min(...amounts) : null)
    })

    return () => {
      isCancelled = true
    }
  }, [cartId, hasShippingMethod])

  if (!cart) return null

  const {
    currency_code,
    total,
    item_total,
    item_subtotal,
    tax_total,
    shipping_total,
    discount_total,
    gift_card_total,
  } = cart

  const showShippingEstimate =
    !hasShippingMethod && !shipping_total && cheapestShippingAmount !== null

  return (
    <div>
      <div className="flex flex-col gap-y-2 txt-medium text-ui-fg-subtle ">
        <div className="flex items-center justify-between">
          <Text className="flex gap-x-1 items-center">
            {t("subtotal")}
          </Text>
          <Text
            data-testid="cart-item-subtotal"
            data-value={item_total || 0}
          >
            {convertToLocale({ amount: item_total ?? 0, currency_code })}
          </Text>
        </div>
        <div className="flex justify-between">
          <Text className="flex gap-x-1 items-center ">{t("priceExVat")}</Text>
          <Text data-testid="cart-price-ex-vat" data-value={item_subtotal || 0}>
            {convertToLocale({ amount: item_subtotal ?? 0, currency_code })}
          </Text>
        </div>
        <div className="flex justify-between">
          <Text className="flex gap-x-1 items-center ">{t("taxes")}</Text>
          <Text data-testid="cart-taxes" data-value={tax_total || 0}>
            {convertToLocale({ amount: tax_total ?? 0, currency_code })}
          </Text>
        </div>
        {!!discount_total && (
          <div className="flex items-center justify-between">
            <Text>{t("discount")}</Text>
            <Text
              className="text-ui-fg-interactive"
              data-testid="cart-discount"
              data-value={discount_total || 0}
            >
              -{" "}
              {convertToLocale({ amount: discount_total ?? 0, currency_code })}
            </Text>
          </div>
        )}
        <div className="flex items-center justify-between">
          <Text>{t("shipping")}</Text>
          <Text data-testid="cart-shipping" data-value={shipping_total || 0}>
            {showShippingEstimate
              ? t("shippingFrom", {
                  amount: convertToLocale({
                    amount: cheapestShippingAmount ?? 0,
                    currency_code,
                  }),
                })
              : convertToLocale({ amount: shipping_total ?? 0, currency_code })}
          </Text>
        </div>
        {!!gift_card_total && (
          <div className="flex items-center justify-between">
            <Text>{t("giftCard")}</Text>
            <Text
              className="text-ui-fg-interactive"
              data-testid="cart-gift-card-amount"
              data-value={gift_card_total || 0}
            >
              -{" "}
              {convertToLocale({ amount: gift_card_total ?? 0, currency_code })}
            </Text>
          </div>
        )}
      </div>
      <Divider className="my-2" />
      <div className="flex items-center justify-between text-ui-fg-base mb-2 txt-medium ">
        <Text className="font-medium">{t("total")}</Text>
        {isUpdatingCart ? (
          <div className="w-28 h-6 mt-[3px] bg-lamp-line rounded-full animate-pulse" />
        ) : (
          <Text
            className="txt-xlarge-plus"
            data-testid="cart-total"
            data-value={total || 0}
          >
            {convertToLocale({ amount: total ?? 0, currency_code })}
          </Text>
        )}
      </div>
    </div>
  )
}

export default CartTotals

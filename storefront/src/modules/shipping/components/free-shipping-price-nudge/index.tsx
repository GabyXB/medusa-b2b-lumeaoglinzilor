"use client"

import { CheckCircleSolid, XMark } from "@medusajs/icons"
import { StoreCart, StorePrice } from "@medusajs/types"
import { Button, clx } from "@medusajs/ui"
import { formatAmount } from "@/modules/common/components/amount-cell"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import { useTranslations } from "next-intl"
import { useState } from "react"

export default function FreeShippingPriceNudge({
  variant = "inline",
  cart,
  freeShippingPrices,
}: {
  variant?: "popup" | "inline"
  cart: StoreCart
  freeShippingPrices: StoreFreeShippingPrice[]
}) {
  if (!cart || !freeShippingPrices?.length) {
    return
  }

  // For the starter, we are only going to focus on a singular shipping option
  const freeShippingPrice =
    freeShippingPrices[0] as unknown as StoreFreeShippingPrice

  if (!freeShippingPrice) {
    return
  }

  if (variant === "popup") {
    return <FreeShippingPopup cart={cart} price={freeShippingPrice} />
  } else {
    return <FreeShippingInline cart={cart} price={freeShippingPrice} />
  }
}

function FreeShippingInline({
  cart,
  price,
}: {
  cart: StoreCart
  price: StorePrice & {
    target_reached: boolean
    target_remaining: number
    remaining_percentage: number
  }
}) {
  const t = useTranslations("FreeShipping")
  return (
    <div className="bg-lamp-raised p-2 rounded-[2px] border hairline">
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-lamp-muted">
          <div>
            {price.target_reached ? (
              <div className="flex items-center gap-1.5">
                <CheckCircleSolid className="text-emerald-700 inline-block" />{" "}
                {t("unlocked")}
              </div>
            ) : (
              t("unlock")
            )}
          </div>

          <div
            className={clx("visible", {
              "opacity-0 invisible": price.target_reached,
            })}
          >
            {t("away", {
              amount: formatAmount(
                price.target_remaining,
                cart.currency_code
              ),
            })}
          </div>
        </div>
        <div className="flex justify-between gap-1">
          <div
            className={clx(
              "bg-gradient-to-r from-brass to-brass-deep h-1 rounded-full max-w-full duration-500 ease-in-out",
              {
                "from-green-400 to-green-500": price.target_reached,
              }
            )}
            style={{ width: `${price.remaining_percentage}%` }}
          ></div>
          <div className="bg-lamp-line h-1 rounded-full w-fit flex-grow"></div>
        </div>
      </div>
    </div>
  )
}

function FreeShippingPopup({
  cart,
  price,
}: {
  cart: StoreCart
  price: StorePrice & {
    target_reached: boolean
    target_remaining: number
    remaining_percentage: number
  }
}) {
  const t = useTranslations("FreeShipping")
  const [isClosed, setIsClosed] = useState(false)

  if (cart.items?.length === 0) {
    return
  }

  return (
    <div
      className={clx(
        "fixed bottom-5 right-5 flex flex-col items-end gap-2 transition-all duration-500 ease-in-out",
        {
          "opacity-0 invisible delay-1000": price.target_reached,
          "opacity-0 invisible": isClosed,
          "opacity-100 visible": !price.target_reached && !isClosed,
        }
      )}
    >
      <div>
        <Button
          className="rounded-[2px] bg-brass shadow-none outline-none border-none text-[15px] p-2"
          onClick={() => setIsClosed(true)}
        >
          <XMark />
        </Button>
      </div>

      <div className="street-chrome w-[400px] max-w-[calc(100vw-2.5rem)] border border-street-line p-6 rounded-[2px]">
        <div className="pb-4">
          <div className="space-y-3">
            <div className="flex justify-between text-[15px] text-street-muted">
              <div>
                {price.target_reached ? (
                  <div className="flex items-center gap-1.5">
                    <CheckCircleSolid className="text-emerald-400 inline-block" />{" "}
                    {t("unlocked")}
                  </div>
                ) : (
                  t("unlock")
                )}
              </div>

              <div
                className={clx("visible", {
                  "opacity-0 invisible": price.target_reached,
                })}
              >
                {t("away", {
                  amount: formatAmount(
                    price.target_remaining,
                    cart.currency_code
                  ),
                })}
              </div>
            </div>
            <div className="flex justify-between gap-1">
              <div
                className={clx(
                  "bg-gradient-to-r from-brass to-brass-deep h-1.5 rounded-full max-w-full duration-500 ease-in-out",
                  {
                    "from-green-400 to-green-500": price.target_reached,
                  }
                )}
                style={{ width: `${price.remaining_percentage}%` }}
              ></div>
              <div className="bg-lamp-line h-1.5 rounded-full w-fit flex-grow"></div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <LocalizedClientLink
            className="rounded-[2px] bg-transparent text-street-ink border border-street-muted text-[15px] py-2.5 px-4 hover:bg-street-800 transition-colors"
            href="/cart"
          >
            {t("viewCart")}
          </LocalizedClientLink>

          <LocalizedClientLink
            className="flex-grow rounded-[2px] bg-brass text-white text-[15px] py-2.5 px-4 text-center hover:bg-brass-deep transition-colors"
            href="/store"
          >
            {t("viewProducts")}
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  )
}

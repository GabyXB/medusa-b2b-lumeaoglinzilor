"use client"

import { Checkbox, Label, Text } from "@medusajs/ui"
import { useState } from "react"

import { checkSpendingLimit } from "@/lib/util/check-spending-limit"
import PaymentButton from "@/modules/checkout/components/payment-button"
import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { B2BCart, B2BCustomer } from "@/types"
import { ExclamationCircle } from "@medusajs/icons"
import { useTranslations } from "next-intl"

const Review = ({
  cart,
  customer,
}: {
  cart: B2BCart
  customer: B2BCustomer | null
}) => {
  const t = useTranslations("Review")
  const [accepted, setAccepted] = useState(false)
  const spendLimitExceeded = customer
    ? checkSpendingLimit(cart, customer)
    : false

  return (
    <div className="flex flex-col gap-y-3">
      <div className="flex items-start gap-x-2 w-full">
        <Checkbox
          id="accept-terms"
          checked={accepted}
          onCheckedChange={(v) => setAccepted(!!v)}
          className="mt-0.5"
          data-testid="accept-terms-checkbox"
        />
        <Label
          htmlFor="accept-terms"
          className="txt-xsmall text-lamp-muted !font-normal"
        >
          {t.rich("acceptCheckbox", {
            terms: (chunks) => (
              <LocalizedClientLink
                href="/terms-of-sale"
                className="text-neutral-800 underline hover:text-lamp-ink"
                target="_blank"
              >
                {chunks}
              </LocalizedClientLink>
            ),
            privacy: (chunks) => (
              <LocalizedClientLink
                href="/privacy-policy"
                className="text-neutral-800 underline hover:text-lamp-ink"
                target="_blank"
              >
                {chunks}
              </LocalizedClientLink>
            ),
          })}
        </Label>
      </div>

      {spendLimitExceeded ? (
        <>
          <div className="flex items-center gap-x-2 bg-lamp-raised p-3 rounded-[2px] shadow-borders-base">
            <ExclamationCircle className="text-orange-500 w-fit overflow-visible" />
            <p className="text-lamp-ink text-xs">
              {t("spendingLimitMessage")}
              <br />
              {t("spendingLimitContact")}
            </p>
          </div>
          <Button className="w-full h-10 rounded-[2px] shadow-none" disabled>
            {t("placeOrder")}
          </Button>
        </>
      ) : accepted ? (
        <PaymentButton cart={cart} data-testid="submit-order-button" />
      ) : (
        <Button
          className="w-full h-10 rounded-[2px] shadow-none"
          disabled
          data-testid="submit-order-button"
        >
          {t("placeOrder")}
        </Button>
      )}
    </div>
  )
}

export default Review

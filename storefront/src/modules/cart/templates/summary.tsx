"use client"

import { useCart } from "@/lib/context/cart-context"
import { getCheckoutStep } from "@/lib/util/get-checkout-step"
import CartTotals from "@/modules/cart/components/cart-totals"
import PromotionCode from "@/modules/checkout/components/promotion-code"
import Button from "@/modules/common/components/button"
import Divider from "@/modules/common/components/divider"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PromptModal } from "@/modules/common/components/prompt-modal"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import { B2BCustomer } from "@/types"
import { ApprovalStatusType } from "@/types/approval"
import { ExclamationCircle } from "@medusajs/icons"
import { Container } from "@medusajs/ui"
import { useTranslations } from "next-intl"

type SummaryProps = {
  customer: B2BCustomer | null
  spendLimitExceeded: boolean
}

const Summary = ({ customer, spendLimitExceeded }: SummaryProps) => {
  const t = useTranslations("CartSummary")
  const { handleEmptyCart, cart } = useCart()

  if (!cart) return null

  const checkoutStep = getCheckoutStep(cart)
  const checkoutPath = checkoutStep
    ? `/checkout?step=${checkoutStep}`
    : "/checkout"

  // Guest checkout is allowed - the checkout page itself has no customer gate,
  // so the cart's checkout button shouldn't force a login redirect either.
  const checkoutButtonLink = checkoutPath

  const isPendingApproval = cart?.approvals?.some(
    (approval) => approval?.status === ApprovalStatusType.PENDING
  )

  return (
    <Container className="flex flex-col gap-y-3">
      <CartTotals />
      <Divider />
      <PromotionCode cart={cart} />
      <Divider className="my-6" />
      {spendLimitExceeded && (
        <div className="flex items-center gap-x-2 bg-lamp-raised p-3 rounded-[2px] shadow-borders-base">
          <ExclamationCircle className="text-orange-500 w-fit overflow-visible" />
          <p className="text-lamp-ink text-xs">
            {t("spendingLimitMessage")}
            <br />
            {t("spendingLimitContact")}
          </p>
        </div>
      )}
      <LocalizedClientLink
        href={checkoutButtonLink}
        data-testid="checkout-button"
      >
        <Button
          className="w-full h-10 rounded-[2px] shadow-none"
          disabled={spendLimitExceeded}
        >
          {spendLimitExceeded ? t("spendingLimitExceeded") : t("checkout")}
        </Button>
      </LocalizedClientLink>
      {!!customer && (
        <RequestQuoteConfirmation>
          <Button
            className="w-full h-9 rounded-[2px] shadow-none"
            variant="secondary"
            disabled={isPendingApproval}
          >
            {t("requestQuote")}
          </Button>
        </RequestQuoteConfirmation>
      )}
      {!customer && (
        <RequestQuotePrompt>
          <Button
            className="w-full h-9 rounded-[2px] shadow-none"
            variant="secondary"
            disabled={isPendingApproval}
          >
            {t("requestQuote")}
          </Button>
        </RequestQuotePrompt>
      )}
      <PromptModal
        title={t("emptyCartConfirmTitle")}
        description={t("emptyCartConfirmDescription")}
        handleAction={handleEmptyCart}
        isLoading={false}
      >
        <button
          type="button"
          disabled={isPendingApproval}
          className="text-sm text-red-600 hover:text-red-700 underline underline-offset-2 disabled:text-lamp-muted disabled:no-underline self-center mt-1"
        >
          {t("emptyCart")}
        </button>
      </PromptModal>
    </Container>
  )
}

export default Summary

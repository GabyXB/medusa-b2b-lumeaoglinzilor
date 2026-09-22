import { listCartShippingMethods } from "@/lib/data/fulfillment"
import { listCartPaymentMethods } from "@/lib/data/payment"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import SignInPrompt from "@/modules/cart/components/sign-in-prompt"
import BillingAddress from "@/modules/checkout/components/billing-address"
import Company from "@/modules/checkout/components/company"
import ContactDetails from "@/modules/checkout/components/contact-details"
import Payment from "@/modules/checkout/components/payment"
import Shipping from "@/modules/checkout/components/shipping"
import ShippingAddress from "@/modules/checkout/components/shipping-address"
import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import UTurnArrowRight from "@/modules/common/icons/u-turn-arrow-right"
import { ApprovalStatusType, B2BCart, B2BCustomer } from "@/types"
import { getTranslations } from "next-intl/server"

export default async function CheckoutForm({
  cart,
  customer,
}: {
  cart: B2BCart | null
  customer: B2BCustomer | null
}) {
  if (!cart) {
    return null
  }

  const t = await getTranslations("CheckoutForm")

  const shippingMethods = await listCartShippingMethods(cart.id)
  const paymentMethods = await listCartPaymentMethods(cart.region?.id ?? "")
  const requiresApproval =
    cart.company?.approval_settings?.requires_admin_approval ||
    cart.company?.approval_settings?.requires_sales_manager_approval
  const approvalStatus = cart.approval_status?.status
  const canPay =
    (customer?.employee?.is_admin &&
      approvalStatus === ApprovalStatusType.APPROVED) ||
    !requiresApproval

  if (!shippingMethods || !paymentMethods) {
    return null
  }

  return (
    <div>
      <div className="w-full grid grid-cols-1 gap-y-2">
        <LocalizedClientLink
          className="flex items-baseline gap-2 text-sm text-lamp-muted hover:text-lamp-muted"
          href="/cart"
        >
          <Button variant="secondary">
            <UTurnArrowRight />
            {t("backToCart")}
          </Button>
        </LocalizedClientLink>

        {!customer ? <SignInPrompt /> : null}

        {cart.approval_status &&
          cart.approval_status.status !== ApprovalStatusType.APPROVED && (
            <ApprovalStatusBanner cart={cart} />
          )}

        {cart?.company && <Company cart={cart} />}

        <ShippingAddress cart={cart} customer={customer} />

        <BillingAddress cart={cart} customer={customer} />

        <Shipping cart={cart} availableShippingMethods={shippingMethods} />

        <ContactDetails cart={cart} customer={customer} />

        {canPay ? (
          <Payment cart={cart} availablePaymentMethods={paymentMethods} />
        ) : approvalStatus === ApprovalStatusType.REJECTED ? null : approvalStatus ===
          ApprovalStatusType.APPROVED ? (
          <div className="lamp-panel p-5">
            <span className="plate-label">{t("awaitingAdminPayTitle")}</span>
            <p className="text-lamp-ink text-sm mt-1">
              {t("awaitingAdminPayBody")}
            </p>
          </div>
        ) : (
          <div className="lamp-panel p-5">
            <span className="plate-label">{t("awaitingApprovalTitle")}</span>
            <p className="text-lamp-ink text-sm mt-1">
              {t("awaitingApprovalBody")}
            </p>
            <p className="text-lamp-muted text-sm mt-1">
              {t("awaitingApprovalNote")}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

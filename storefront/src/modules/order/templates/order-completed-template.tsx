import { Heading } from "@medusajs/ui"
import CheckoutTotals from "@/modules/checkout/components/checkout-totals"
import Help from "@/modules/order/components/help"
import Items from "@/modules/order/components/items"
import OrderDetails from "@/modules/order/components/order-details"
import OrderInvoiceAwb from "@/modules/order/components/order-invoice-awb"
import PaymentDetails from "@/modules/order/components/payment-details"
import ShippingDetails from "@/modules/order/components/shipping-details"
import { B2BOrder } from "@/types/global"
import { getTranslations } from "next-intl/server"

type OrderCompletedTemplateProps = {
  order: B2BOrder
}

export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  const t = await getTranslations("OrderCompleted")

  return (
    <div className="bg-lamp-bg py-12 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col items-center max-w-3xl w-full">
        <div
          className="lamp-panel flex flex-col gap-5 w-full p-8 small:p-12"
          data-testid="order-complete-container"
        >
          <span className="plate-label">{t("thankYou")}</span>
          <Heading
            level="h1"
            className="font-display tracking-wide text-lamp-ink text-[clamp(1.8rem,3.5vw,2.6rem)] leading-tight mb-2"
          >
            {t("placedSuccessfully")}
          </Heading>
          <OrderDetails order={order} />
          <Heading level="h2" className="font-display tracking-wide flex flex-row text-2xl">
            {t("summary")}
          </Heading>
          <Items items={order.items} order={order} />
          <CheckoutTotals cartOrOrder={order} />
          <ShippingDetails order={order} />
          <PaymentDetails order={order} />
          <OrderInvoiceAwb orderId={order.id} />
          <Help />
        </div>
      </div>
    </div>
  )
}

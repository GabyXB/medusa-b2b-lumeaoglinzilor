import { HttpTypes } from "@medusajs/types"
import { Heading, Text } from "@medusajs/ui"
import { getLocale, getTranslations } from "next-intl/server"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
}

const OrderDetails = async ({ order }: OrderDetailsProps) => {
  const t = await getTranslations("OrderDetails")
  const locale = await getLocale()
  const createdAt = new Date(order.created_at)

  return (
    <>
      <Heading level="h3" className="mb-2">
        {t("title")}
      </Heading>

      <div className="text-sm text-ui-fg-subtle overflow-auto">
        <div className="flex justify-between">
          <Text>{t("orderNumber")}</Text>
          <Text>#{order.display_id}</Text>
        </div>

        <div className="flex justify-between mb-2">
          <Text>{t("orderDate")}</Text>
          <Text> {createdAt.toLocaleDateString(locale)}</Text>
        </div>

        <Text>
          {t("confirmationSent", { email: order.email ?? "" })}
        </Text>
      </div>
    </>
  )
}

export default OrderDetails

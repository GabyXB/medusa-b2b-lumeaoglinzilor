import { Badge, Container, Heading, Text } from "@medusajs/ui"
import { getTranslations } from "next-intl/server"
import { getOrderShippingInfo } from "@/lib/data/orders"

type Props = {
  orderId: string
}

const STATUS_BADGE_COLOR: Record<string, "grey" | "blue" | "orange" | "green"> = {
  pending: "grey",
  in_transit: "blue",
  problem: "orange",
  delivered: "green",
}

/**
 * Shows the order's invoice PDF link and the AWB / tracking info, if available.
 * Renders nothing until at least one of them exists.
 */
const OrderInvoiceAwb = async ({ orderId }: Props) => {
  const t = await getTranslations("OrderInvoiceAwb")
  const info = await getOrderShippingInfo(orderId)

  if (!info?.invoice && !info?.awb) {
    return null
  }

  const statusLabel: Record<string, string> = {
    pending: t("statusPending"),
    in_transit: t("statusInTransit"),
    problem: t("statusProblem"),
    delivered: t("statusDelivered"),
  }

  return (
    <Container data-testid="order-invoice-awb">
      <Heading level="h3" className="mb-2">
        {t("title")}
      </Heading>

      <div className="flex flex-col gap-y-2 text-sm text-ui-fg-subtle">
        {info?.invoice && (
          <div className="flex justify-between items-center gap-x-2">
            <Text>{t("invoiceLabel", { number: info.invoice.formatted_number })}</Text>
            <a
              href={info.invoice.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
            >
              {t("downloadPdf")}
            </a>
          </div>
        )}

        {info?.awb && (
          <div className="flex flex-col gap-y-2">
            <div className="flex justify-between items-center gap-x-2">
              <Text>
                {t("awbLabel", { number: info.awb.number })}
                {info.awb.courier ? ` · ${info.awb.courier}` : ""}
              </Text>
              {info.awb.tracking_url && (
                <a
                  href={info.awb.tracking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                >
                  {t("trackShipment")}
                </a>
              )}
            </div>

            {info.awb.status && (
              <div className="flex flex-col gap-y-1">
                <div className="flex items-center gap-x-2">
                  <Badge size="2xsmall" color={STATUS_BADGE_COLOR[info.awb.status] ?? "grey"}>
                    {statusLabel[info.awb.status] ?? info.awb.status}
                  </Badge>
                  {info.awb.history?.[0]?.text && (
                    <Text className="txt-small">{info.awb.history[0].text}</Text>
                  )}
                </div>
                {info.awb.history?.[0]?.details && (
                  <Text className="txt-small text-ui-fg-muted">
                    {info.awb.history[0].details}
                  </Text>
                )}
              </div>
            )}

            {info.awb.history && info.awb.history.length > 1 && (
              <details>
                <summary className="cursor-pointer text-ui-fg-interactive hover:text-ui-fg-interactive-hover">
                  {t("historyToggle")}
                </summary>
                <ul className="mt-2 flex flex-col gap-y-2 pl-4 list-disc">
                  {info.awb.history.map((event, index) => (
                    <li key={`${event.date}-${index}`}>
                      <Text className="txt-small">
                        {event.text}
                        {event.date ? ` — ${event.date}` : ""}
                      </Text>
                      {event.details && (
                        <Text className="txt-small text-ui-fg-muted">{event.details}</Text>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </Container>
  )
}

export default OrderInvoiceAwb

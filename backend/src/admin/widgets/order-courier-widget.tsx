import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { CheckCircleSolid, SquareTwoStack } from "@medusajs/icons";
import { Badge, Container, Heading, IconButton, Tooltip } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../lib/client";

const COLETE_ONLINE_PROVIDER_ID = "colete-online_colete-online";

type TrackingEvent = { date: string; code: number | null; text: string; details?: string };

type ColeteOnlineFulfillmentData = {
  awb?: string;
  courierName?: string;
  estimatedPickupDate?: string;
  tracking_state?: "pending" | "in_transit" | "problem" | "delivered";
  tracking_history?: TrackingEvent[];
};

const formatDateTime = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ro-RO");
};

const STATUS_LABEL: Record<string, string> = {
  pending: "În pregătire",
  in_transit: "În tranzit",
  problem: "De verificat",
  delivered: "Livrat",
};

const STATUS_COLOR: Record<string, "grey" | "blue" | "orange" | "green"> = {
  pending: "grey",
  in_transit: "blue",
  problem: "orange",
  delivered: "green",
};

const CopyAwbButton = ({ awb }: { awb: string }) => {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    await navigator.clipboard.writeText(awb);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Tooltip content={copied ? "Copiat!" : "Copiază AWB"}>
      <IconButton size="small" variant="transparent" onClick={onClick}>
        {copied ? <CheckCircleSolid /> : <SquareTwoStack />}
      </IconButton>
    </Tooltip>
  );
};

const useOrderCourierFulfillments = (orderId: string) => {
  return useQuery({
    queryKey: ["order-courier-fulfillments", orderId],
    queryFn: () =>
      sdk.admin.order.retrieve(orderId, {
        fields:
          "id,+fulfillments.provider_id,+fulfillments.data,+fulfillments.shipped_at,+fulfillments.delivered_at,+fulfillments.canceled_at",
      }),
  });
};

/**
 * The order fulfillment card only shows the Medusa fulfillment *provider*
 * ("Colete Online" - the API/aggregator), not the actual courier delivering
 * the package (Fancourier, Poșta Română, etc.), which Colete Online only
 * reveals in the fulfillment's own `data.courierName` (see
 * fulfillment-service.ts createFulfillment).
 */
const OrderCourierWidget = ({ data: order }: DetailWidgetProps<HttpTypes.AdminOrder>) => {
  const { data, isPending } = useOrderCourierFulfillments(order.id);

  const fulfillments = (data?.order?.fulfillments ?? []).filter(
    (fulfillment) => fulfillment?.provider_id === COLETE_ONLINE_PROVIDER_ID
  );

  if (isPending || !fulfillments.length) {
    return null;
  }

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      {fulfillments.map((fulfillment) => {
        const info = (fulfillment!.data ?? {}) as ColeteOnlineFulfillmentData;
        const history = info.tracking_history ?? [];
        const latest = history[0];
        const olderEvents = history.slice(1);

        return (
          <div key={fulfillment!.id} className="flex flex-col border-b border-gray-200 last:border-b-0">
            {/* Header mirrors the native Fulfillment card's "Provider" / "Tracking"
                rows on purpose - this widget renders directly below that card
                (zone order.details.after), so it reads as its continuation. */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div className="flex flex-col gap-y-0.5">
                <Heading level="h2">Urmărire Colete Online</Heading>
                {info.awb && (
                  <div className="flex items-center gap-1 txt-compact-small text-ui-fg-subtle">
                    <span>AWB: {info.awb}</span>
                    <CopyAwbButton awb={info.awb} />
                  </div>
                )}
              </div>
              {info.tracking_state && (
                <Badge size="small" color={STATUS_COLOR[info.tracking_state] ?? "grey"}>
                  {STATUS_LABEL[info.tracking_state] ?? info.tracking_state}
                </Badge>
              )}
            </div>

            {latest ? (
              <div
                className={`flex flex-col gap-y-1 px-6 py-4 ${
                  info.tracking_state === "problem" ? "bg-ui-tag-orange-bg" : "bg-ui-bg-subtle"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="txt-compact-medium font-medium">
                    {latest.text || `Cod ${latest.code}`}
                  </span>
                  <span className="txt-compact-small text-ui-fg-muted">
                    {formatDateTime(latest.date)}
                  </span>
                </div>
                {latest.details && (
                  <span className="txt-compact-small text-ui-fg-subtle">{latest.details}</span>
                )}
                {info.tracking_state === "problem" && (
                  <span className="txt-compact-small text-ui-tag-orange-text">
                    Detectat automat pe baza cuvintelor cheie din text - nu e un cod de eroare
                    confirmat de API. Verifică manual dacă e nevoie de intervenție.
                  </span>
                )}
              </div>
            ) : (
              <div className="px-6 py-4 txt-compact-small text-ui-fg-subtle">
                Niciun eveniment de tracking primit încă de la Colete Online.
              </div>
            )}

            <div className="flex flex-col gap-y-2 px-6 py-4">
              <div className="flex items-center justify-between gap-2 txt-compact-small text-ui-fg-subtle">
                <span>{info.courierName || "Curier necunoscut"}</span>
                {info.awb && (
                  <div className="flex items-center gap-2">
                    <span>AWB: {info.awb}</span>
                    <CopyAwbButton awb={info.awb} />
                  </div>
                )}
              </div>

              {info.estimatedPickupDate && !fulfillment!.shipped_at && (
                <span className="txt-compact-small text-ui-fg-subtle">
                  Ridicare estimată: {formatDateTime(info.estimatedPickupDate)}
                </span>
              )}

              {olderEvents.length > 0 && (
                <details>
                  <summary className="cursor-pointer txt-compact-small text-ui-fg-interactive">
                    Istoric complet ({history.length} evenimente)
                  </summary>
                  <ul className="mt-2 flex flex-col gap-y-2 pl-4 list-disc">
                    {olderEvents.map((event, index) => (
                      <li key={`${event.date}-${index}`} className="txt-compact-small">
                        <span className="font-medium">{event.text || `Cod ${event.code}`}</span>
                        {event.date ? ` — ${formatDateTime(event.date)}` : ""}
                        {event.details && (
                          <div className="text-ui-fg-subtle">{event.details}</div>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        );
      })}
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.details.after",
});

export default OrderCourierWidget;

import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { DocumentText } from "@medusajs/icons";
import { Button, Container, Heading, Text, toast } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sdk } from "../lib/client";

type Invoice = {
  id: string;
  formatted_number: string;
  issued_at: string;
  total: number;
  currency_code: string;
  pdf_url: string | null;
  email_sent_at: string | null;
};

const useOrderInvoice = (orderId: string) =>
  useQuery({
    queryKey: ["order-invoice", orderId],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<{ invoice: Invoice }>(
        `/admin/orders/${orderId}/invoice`
      ),
  });

const useGenerateInvoice = (orderId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      sdk.client.fetch(`/admin/orders/${orderId}/invoice`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order-invoice", orderId] });
      toast.success("Factură generată");
    },
    onError: (e: Error) => toast.error("Eroare", { description: e.message }),
  });
};

const OrderInvoiceWidget = ({
  data: order,
}: DetailWidgetProps<HttpTypes.AdminOrder>) => {
  const { data, isPending, isError } = useOrderInvoice(order.id);
  const generate = useGenerateInvoice(order.id);

  if (isPending) return null;

  const invoice = data?.invoice;

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Heading level="h2">Factură</Heading>
        <DocumentText className="text-ui-fg-subtle" />
      </div>

      {invoice ? (
        <div className="flex flex-col gap-y-2 px-6 py-4">
          <div className="flex items-center justify-between">
            <Text size="small" className="text-ui-fg-subtle">
              Serie / Număr
            </Text>
            <Text size="small" weight="plus">
              {invoice.formatted_number}
            </Text>
          </div>
          <div className="flex items-center justify-between">
            <Text size="small" className="text-ui-fg-subtle">
              Emisă
            </Text>
            <Text size="small">
              {new Date(invoice.issued_at).toLocaleDateString("ro-RO")}
            </Text>
          </div>
          <div className="flex items-center justify-between">
            <Text size="small" className="text-ui-fg-subtle">
              Email client
            </Text>
            <Text size="small">
              {invoice.email_sent_at ? "trimis ✓" : "netrimis"}
            </Text>
          </div>
          <div className="flex items-center gap-x-2 mt-2">
            {invoice.pdf_url && (
              <Button
                size="small"
                variant="secondary"
                onClick={() => window.open(invoice.pdf_url!, "_blank")}
              >
                Descarcă PDF
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-y-2 px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {isError
              ? "Această comandă nu are încă o factură."
              : "Nicio factură."}
          </Text>
          <Button
            size="small"
            variant="secondary"
            isLoading={generate.isPending}
            onClick={() => generate.mutate()}
          >
            Generează factură
          </Button>
        </div>
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
});

export default OrderInvoiceWidget;

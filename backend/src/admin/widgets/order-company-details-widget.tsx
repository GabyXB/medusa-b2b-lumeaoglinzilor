import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { Container, Heading, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../lib/client";

/**
 * CUI / Nr. Reg. Com. sunt introduse de client la checkout (formular
 * "Firmă" ghinit) și stocate în metadata adresei (Medusa nu are câmpuri
 * native pentru ele) - nu apar nicăieri altundeva în admin fără acest widget.
 */
const useOrderCompanyDetails = (orderId: string) => {
  return useQuery({
    queryKey: ["order-company-details", orderId],
    queryFn: () =>
      sdk.admin.order.retrieve(orderId, {
        fields: "id,+billing_address.metadata,+billing_address.company,+shipping_address.metadata,+shipping_address.company",
      }),
  });
};

const OrderCompanyDetailsWidget = ({ data: order }: DetailWidgetProps<HttpTypes.AdminOrder>) => {
  const { data, isPending } = useOrderCompanyDetails(order.id);

  const address = data?.order?.billing_address ?? data?.order?.shipping_address;
  const metadata = (address?.metadata ?? {}) as { cui?: string; reg_com?: string };

  if (isPending || (!metadata.cui && !metadata.reg_com)) {
    return null;
  }

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Heading level="h2">Date firmă</Heading>
      </div>
      <div className="px-6 py-4 flex flex-col gap-y-2">
        {address?.company && (
          <div className="flex items-center justify-between">
            <Text className="text-ui-fg-subtle">Nume companie</Text>
            <Text>{address.company}</Text>
          </div>
        )}
        {metadata.cui && (
          <div className="flex items-center justify-between">
            <Text className="text-ui-fg-subtle">CUI</Text>
            <Text>{metadata.cui}</Text>
          </div>
        )}
        {metadata.reg_com && (
          <div className="flex items-center justify-between">
            <Text className="text-ui-fg-subtle">Nr. Reg. Com.</Text>
            <Text>{metadata.reg_com}</Text>
          </div>
        )}
      </div>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
});

export default OrderCompanyDetailsWidget;

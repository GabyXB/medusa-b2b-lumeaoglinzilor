import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { Button, Container, Heading, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StockAdjustDrawer, StockAdjustItem } from "../components/stock-adjust-drawer";
import { sdk } from "../lib/client";

type VariantWithStock = {
  id: string;
  title: string | null;
  sku: string | null;
  inventory_items?: {
    inventory_item_id: string;
    inventory?: { title: string | null; stocked_quantity: number } | null;
  }[];
};

const useProductVariantsStock = (productId: string) => {
  return useQuery({
    queryKey: ["product-stock-widget", productId],
    queryFn: () =>
      sdk.admin.product.retrieve(productId, {
        fields:
          "id,variants.id,variants.title,variants.sku,variants.inventory_items.inventory_item_id,variants.inventory_items.inventory.title,variants.inventory_items.inventory.stocked_quantity",
      }) as unknown as Promise<{ product: { variants: VariantWithStock[] } }>,
  });
};

const ProductStockWidget = ({
  data: product,
}: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const { data, isPending } = useProductVariantsStock(product.id);
  const [activeItem, setActiveItem] = useState<StockAdjustItem | null>(null);
  const [mode, setMode] = useState<"set" | "receive">("set");

  const variants = data?.product?.variants ?? [];

  const openDrawer = (
    item: StockAdjustItem,
    drawerMode: "set" | "receive"
  ) => {
    setActiveItem(item);
    setMode(drawerMode);
  };

  if (isPending) {
    return null;
  }

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Heading level="h2">Stoc</Heading>
      </div>
      {variants.map((variant) => {
        const link = variant.inventory_items?.[0];
        const stockItem: StockAdjustItem | null = link
          ? {
              id: link.inventory_item_id,
              title: variant.title,
              sku: variant.sku,
            }
          : null;

        return (
          <div
            key={variant.id}
            className="flex items-center justify-between px-6 py-4 border-b border-gray-200 last:border-b-0"
          >
            <div className="flex flex-col">
              <Text size="small" weight="plus">
                {variant.title ?? variant.sku ?? variant.id}
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                {variant.sku ? `${variant.sku} · ` : ""}
                {stockItem
                  ? `stoc: ${link?.inventory?.stocked_quantity ?? 0}`
                  : "stoc neconfigurat"}
              </Text>
            </div>
            {stockItem && (
              <div className="flex items-center gap-x-2">
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => openDrawer(stockItem, "set")}
                >
                  Ajustare
                </Button>
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => openDrawer(stockItem, "receive")}
                >
                  + Recepție
                </Button>
              </div>
            )}
          </div>
        );
      })}

      {activeItem && (
        <StockAdjustDrawer
          item={activeItem}
          mode={mode}
          onOpenChange={(open) => {
            if (!open) {
              setActiveItem(null);
            }
          }}
        />
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "product.details",
});

export default ProductStockWidget;

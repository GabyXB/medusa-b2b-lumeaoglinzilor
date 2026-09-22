import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { HttpTypes } from "@medusajs/framework/types";
import { Button, Container, Heading, Input, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StockAdjustDrawer } from "../components/stock-adjust-drawer";
import { sdk } from "../lib/client";

const useInventorySearch = (search: string) => {
  return useQuery({
    queryKey: ["inventory-quick-adjust-search", search],
    queryFn: () =>
      sdk.admin.inventoryItem.list({
        q: search || undefined,
        limit: 5,
        fields: "id,title,sku,stocked_quantity",
      }),
  });
};

const InventoryQuickAdjustWidget = () => {
  const [search, setSearch] = useState("");
  const { data, isPending } = useInventorySearch(search);
  const [activeItem, setActiveItem] = useState<HttpTypes.AdminInventoryItem | null>(
    null
  );
  const [mode, setMode] = useState<"set" | "receive">("set");

  const openDrawer = (
    item: HttpTypes.AdminInventoryItem,
    drawerMode: "set" | "receive"
  ) => {
    setActiveItem(item);
    setMode(drawerMode);
  };

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Heading level="h2">Ajustare rapidă stoc</Heading>
      </div>
      <div className="px-6 py-4 border-b border-gray-200">
        <Input
          placeholder="Caută după titlu sau SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {!isPending && search && (data?.inventory_items?.length ?? 0) === 0 && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Niciun rezultat.
          </Text>
        </div>
      )}
      {(data?.inventory_items ?? []).map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between px-6 py-4 border-b border-gray-200 last:border-b-0"
        >
          <div className="flex flex-col">
            <Text size="small" weight="plus">
              {item.title ?? item.sku ?? item.id}
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              {item.sku ? `${item.sku} · ` : ""}
              stoc: {item.stocked_quantity}
            </Text>
          </div>
          <div className="flex items-center gap-x-2">
            <Button
              size="small"
              variant="secondary"
              onClick={() => openDrawer(item, "set")}
            >
              Ajustare
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() => openDrawer(item, "receive")}
            >
              + Recepție
            </Button>
          </div>
        </div>
      ))}
      {!search && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Caută un produs pentru a-i ajusta rapid stocul, fără să
            navighezi în lista de mai jos.
          </Text>
        </div>
      )}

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
  zone: "inventory_item.list.before",
});

export default InventoryQuickAdjustWidget;

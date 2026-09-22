import { Button, Drawer, Input, Label, Select, Text, toast } from "@medusajs/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../lib/client";

type InventoryLevel = {
  id: string;
  location_id: string;
  stocked_quantity: number;
};

export const useStockLocations = () => {
  return useQuery({
    queryKey: ["inventory-quick-adjust-locations"],
    queryFn: () => sdk.admin.stockLocation.list({ limit: 100 }),
  });
};

export const useInventoryLevels = (itemId: string | null) => {
  return useQuery({
    queryKey: ["inventory-quick-adjust-levels", itemId],
    queryFn: () =>
      sdk.admin.inventoryItem.retrieve(itemId as string, {
        fields: "id,*location_levels",
      }),
    enabled: !!itemId,
  });
};

export type StockAdjustItem = {
  id: string;
  title?: string | null;
  sku?: string | null;
};

export const StockAdjustDrawer = ({
  item,
  mode,
  onOpenChange,
  onSuccess,
}: {
  item: StockAdjustItem;
  mode: "set" | "receive";
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}) => {
  const queryClient = useQueryClient();
  const { data: levelsData, isPending: levelsPending } = useInventoryLevels(
    item.id
  );
  const { data: locationsData } = useStockLocations();
  const locationNames = new Map(
    (locationsData?.stock_locations ?? []).map((loc) => [loc.id, loc.name])
  );

  const levels = (levelsData?.inventory_item?.location_levels ??
    []) as InventoryLevel[];

  const [locationId, setLocationId] = useState<string>("");
  const [value, setValue] = useState<string>("");
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const selectedLevel = levels.find((l) => l.location_id === locationId);

  if (!levelsPending && levels.length > 0 && !locationId) {
    setLocationId(levels[0].location_id);
  }

  const handleSubmit = async () => {
    const parsed = Number(value);
    if (!value || !Number.isFinite(parsed) || parsed < 0) {
      setError(
        mode === "set"
          ? "Introduceți o cantitate validă."
          : "Introduceți o cantitate primită validă."
      );
      return;
    }
    if (!selectedLevel) {
      setError("Selectați o locație.");
      return;
    }

    const newQuantity =
      mode === "set" ? parsed : selectedLevel.stocked_quantity + parsed;

    setIsSaving(true);
    try {
      await sdk.admin.inventoryItem.updateLevel(item.id, locationId, {
        stocked_quantity: newQuantity,
      });
      queryClient.invalidateQueries({
        queryKey: ["inventory-quick-adjust-search"],
      });
      queryClient.invalidateQueries({
        queryKey: ["inventory-quick-adjust-levels", item.id],
      });
      queryClient.invalidateQueries({ queryKey: ["inventory_items"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Stoc actualizat", {
        description: `${item.title ?? item.sku}: stoc nou ${newQuantity}.`,
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.error("Eroare", { description: (err as Error).message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Drawer open onOpenChange={onOpenChange}>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>
            {mode === "set" ? "Ajustare rapidă stoc" : "Recepție stoc"}
          </Drawer.Title>
        </Drawer.Header>
        <Drawer.Body className="flex-1 overflow-auto p-4">
          <div className="flex flex-col gap-y-4">
            <Text size="small" className="text-ui-fg-subtle">
              {item.title ?? item.sku}
              {item.sku ? ` (${item.sku})` : ""}
            </Text>

            {levels.length > 1 && (
              <div className="flex flex-col gap-y-2">
                <Label>Locație</Label>
                <Select value={locationId} onValueChange={setLocationId}>
                  <Select.Trigger>
                    <Select.Value placeholder="Selectează locația" />
                  </Select.Trigger>
                  <Select.Content>
                    {levels.map((level) => (
                      <Select.Item
                        key={level.location_id}
                        value={level.location_id}
                      >
                        {locationNames.get(level.location_id) ??
                          level.location_id}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
            )}

            {selectedLevel && (
              <Text size="small" className="text-ui-fg-subtle">
                Stoc curent: {selectedLevel.stocked_quantity}
              </Text>
            )}

            <div className="flex flex-col gap-y-2">
              <Label>
                {mode === "set" ? "Stoc nou" : "Cantitate primită"}
              </Label>
              <Input
                type="number"
                min={0}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(undefined);
                }}
                placeholder={
                  mode === "set"
                    ? String(selectedLevel?.stocked_quantity ?? 0)
                    : "0"
                }
              />
              {error && (
                <Text size="small" className="text-ui-fg-error">
                  {error}
                </Text>
              )}
            </div>
          </div>
        </Drawer.Body>
        <Drawer.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <Drawer.Close asChild>
              <Button size="small" variant="secondary" disabled={isSaving}>
                Anulează
              </Button>
            </Drawer.Close>
            <Button
              size="small"
              onClick={handleSubmit}
              isLoading={isSaving}
              disabled={levelsPending || !selectedLevel}
            >
              Salvează
            </Button>
          </div>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
};

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

const OWN_QUERY_KEY_PREFIXES = [
  "inventory-quick-adjust-search",
  "inventory-quick-adjust-levels",
  "product-stock-widget",
  // Upstream Medusa bug (2.17.2): useUpdateInventoryLevel's onSuccess only
  // invalidates inventoryItemLevelsQueryKeys.detail(), never .list() — but
  // the "Locations" table on the inventory item detail page queries with
  // .list(). Its own Save button doesn't update its own page. We patch that
  // here too, since we already have to listen for these events for our own
  // widgets.
  "inventory_item_levels",
];

// Medusa's native inventory-editing screens (e.g. "Manage location quantity")
// invalidate their own React Query keys ("inventory_items", "variants") on
// save, but our widgets use separate query keys, so they never learn about
// it and keep showing stale numbers until a manual page refresh. We listen
// for those native invalidations and refetch our own queries in response.
export const useSyncWithNativeInventoryChanges = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== "updated") {
        return;
      }
      const key = event.query.queryKey[0];
      if (key !== "inventory_items" && key !== "variants") {
        return;
      }

      for (const prefix of OWN_QUERY_KEY_PREFIXES) {
        queryClient.invalidateQueries({ queryKey: [prefix] });
      }
    });

    return unsubscribe;
  }, [queryClient]);
};

import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useSyncWithNativeInventoryChanges } from "../lib/sync-with-native-inventory";

// Mounted globally (topbar zone is present on every admin page) so that
// editing stock anywhere — including native screens without any of our
// other widgets, like the inventory item detail page's "Locations" table —
// keeps everything in sync without a manual page refresh.
const SyncNativeInventoryWidget = () => {
  useSyncWithNativeInventoryChanges();
  return null;
};

export const config = defineWidgetConfig({
  zone: "topbar",
});

export default SyncNativeInventoryWidget;

import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useEffect } from "react";

// Medusa 2.17.2's inventory item detail page renders the "Locations" table
// with `enableSearch: false` and no filters, but the DataTable component
// still renders an empty toolbar wrapper (two rows containing only a
// sorting-icon button each) above the table headers — this is a purely
// cosmetic upstream bug, not a real "location". We hide it defensively:
// only ever removes a toolbar we've verified is empty (no inputs, no text),
// and only next to a "Locations" heading, so it can't hide a real toolbar
// elsewhere in the admin.
const hideEmptyLocationsToolbar = () => {
  const headings = document.querySelectorAll("h2");
  for (const heading of headings) {
    if (heading.textContent?.trim() !== "Locations") {
      continue;
    }

    // heading -> header row (px-6 py-4 div) -> Locations Container -> tableWrap -> toolbar
    const locationsContainer = heading.closest("div")?.parentElement;
    const tableWrap = locationsContainer?.children?.[1];
    const toolbar = tableWrap?.children?.[0] as HTMLElement | undefined;

    if (!toolbar || toolbar.dataset.hiddenByWidget === "true") {
      continue;
    }

    const hasRealContent =
      toolbar.querySelector("input, [role='searchbox']") ||
      toolbar.textContent?.trim();

    if (!hasRealContent) {
      toolbar.style.display = "none";
      toolbar.dataset.hiddenByWidget = "true";
    }
  }
};

const InventoryItemHideEmptyToolbarWidget = () => {
  useEffect(() => {
    hideEmptyLocationsToolbar();
    const observer = new MutationObserver(() => hideEmptyLocationsToolbar());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
};

export const config = defineWidgetConfig({
  zone: "inventory_item.details",
});

export default InventoryItemHideEmptyToolbarWidget;

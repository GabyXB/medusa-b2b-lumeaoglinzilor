import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useEffect } from "react";

const COLUMN_LABEL = "Has inventory kit";

// The product create/edit variants grid lets you toggle "Has inventory kit"
// per variant, which opens the confusing inventory-kit picker (pick ANY
// existing inventory item, including one already used by another product).
// We've closed the actual risk with a backend guardrail (an item can't be
// linked to two variants), but the store owner also wants the checkbox
// itself gone from the grid so it's never even visible. There's no
// injection point inside this native grid, so we hide the column
// structurally: find the header cell with this exact label, compute its
// index among its row's siblings, then hide that same index in every row
// belonging to the same grid.
//
// The header row and the data rows sit in separate `role="rowgroup"`
// containers (thead vs tbody), so grouping by `row.parentElement` treats
// them as unrelated groups - the header hides itself, but the data rows
// never learn the column index and never get hidden. Group by the nearest
// `role="grid"` ancestor instead, since that's the element the header
// rowgroup and the body rowgroup(s) actually share.
const hideInventoryKitColumn = () => {
  const rows = document.querySelectorAll<HTMLElement>("[role='row']");
  const rowsByGrid = new Map<Element, HTMLElement[]>();

  for (const row of rows) {
    const grid = row.closest("[role='grid'], [role='table']");
    if (!grid) continue;
    const list = rowsByGrid.get(grid) ?? [];
    list.push(row);
    rowsByGrid.set(grid, list);
  }

  for (const gridRows of rowsByGrid.values()) {
    const headerRow = gridRows.find((row) =>
      [...row.children].some((cell) => cell.textContent?.trim() === COLUMN_LABEL)
    );
    if (!headerRow) continue;

    const columnIndex = [...headerRow.children].findIndex(
      (cell) => cell.textContent?.trim() === COLUMN_LABEL
    );
    if (columnIndex === -1) continue;

    for (const row of gridRows) {
      const cell = row.children[columnIndex] as HTMLElement | undefined;
      if (cell && cell.dataset.hiddenByWidget !== "true") {
        cell.style.display = "none";
        cell.dataset.hiddenByWidget = "true";
      }
    }
  }
};

const HideInventoryKitColumnWidget = () => {
  useEffect(() => {
    hideInventoryKitColumn();
    const observer = new MutationObserver(() => hideInventoryKitColumn());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
};

export const config = defineWidgetConfig({
  zone: "topbar",
});

export default HideInventoryKitColumnWidget;

import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { useAutoPriceInjector } from "../lib/auto-price-injector";

/**
 * Task 12 (task_2026-09-09/01) — montează injectorul butonului „preț automat"
 * în bara grilei de prețuri per variantă. Widget global (`topbar`, prezent pe
 * toate paginile) pentru că nu există zonă de widget în interiorul wizard-ului
 * de creare produs / al grilei de prețuri. Nu randează nimic.
 */
const AutoPriceInjectorWidget = () => {
  useAutoPriceInjector();
  return null;
};

export const config = defineWidgetConfig({
  zone: "topbar",
});

export default AutoPriceInjectorWidget;

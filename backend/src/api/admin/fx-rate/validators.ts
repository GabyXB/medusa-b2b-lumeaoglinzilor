import { z } from "@medusajs/framework/zod";
import { AUTO_PRICE_CURRENCIES } from "../../../modules/fx-rate/currencies";

/**
 * `GET /admin/fx-rate/convert?from=ron&amount=123.45`
 *
 * Convertește o sumă dintr-o monedă în celelalte monede auto-price
 * (RON / EUR / USD), folosind `FxRateService` (curs BNR + markup + rotunjire).
 * Folosit de butonul „preț automat" din grila de prețuri per variantă, care
 * rulează și înainte de salvarea produsului (deci nu poate folosi ruta
 * `POST /admin/products/:id/auto-price`, care are nevoie de un `price_set`).
 */
export type AdminFxRateConvertType = z.infer<typeof AdminFxRateConvert>;
export const AdminFxRateConvert = z.object({
  from: z.enum(AUTO_PRICE_CURRENCIES as [string, ...string[]]),
  amount: z.coerce.number().positive(),
});

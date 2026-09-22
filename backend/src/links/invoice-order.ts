import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import InvoiceModule from "../modules/invoice";

// One invoice per order (see the unique `order_id` on the Invoice model).
export default defineLink(
  InvoiceModule.linkable.invoice,
  OrderModule.linkable.order
);

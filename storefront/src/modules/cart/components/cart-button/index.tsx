import { CartProvider } from "@/lib/context/cart-context"
import { retrieveCart, retrieveCartForRegion } from "@/lib/data/cart"
import { retrieveCustomer } from "@/lib/data/customer"
import { listCartFreeShippingPrices } from "@/lib/data/fulfillment"
import CartDrawer from "@/modules/cart/components/cart-drawer"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"

export default async function CartButton({
  countryCode,
}: {
  countryCode?: string
}) {
  // retrieveCartForRegion re-syncs the cart's region/currency to the current
  // route; fall back to a plain read if we somehow don't have a country code.
  const cart = countryCode
    ? await retrieveCartForRegion(countryCode).catch(() => null)
    : await retrieveCart().catch(() => null)
  const customer = await retrieveCustomer()

  let freeShippingPrices: StoreFreeShippingPrice[] = []

  if (cart) {
    // Vezi (main)/layout.tsx - poate întoarce 403 (coș↔client mismatch,
    // CartMismatchBanner tratează cazul), nu lăsăm eroarea necaptată să
    // crape butonul de coș (deci nav-ul, deci toate paginile).
    freeShippingPrices = await listCartFreeShippingPrices(cart.id).catch(() => [])
  }

  return (
    <CartProvider cart={cart}>
      <CartDrawer customer={customer} freeShippingPrices={freeShippingPrices} />
    </CartProvider>
  )
}

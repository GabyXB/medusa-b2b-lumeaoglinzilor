import { retrieveCartForRegion } from "@/lib/data/cart"
import { retrieveCustomer } from "@/lib/data/customer"
import { listCartFreeShippingPrices } from "@/lib/data/fulfillment"
import { getBaseURL } from "@/lib/util/env"
import CartMismatchBanner from "@/modules/layout/components/cart-mismatch-banner"
import Footer from "@/modules/layout/templates/footer"
import { NavigationHeader } from "@/modules/layout/templates/nav"
import FreeShippingPriceNudge from "@/modules/shipping/components/free-shipping-price-nudge"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import { StoreCart } from "@medusajs/types"
import { Metadata } from "next"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function PageLayout(props: {
  children: React.ReactNode
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const customer = await retrieveCustomer().catch(() => null)
  // retrieveCartForRegion re-syncs the cart's region/currency to the current
  // route on every visit, not just on add-to-cart - otherwise a cart created
  // under a different region keeps showing its old currency.
  const cart = await retrieveCartForRegion(countryCode).catch(() => null)
  let freeShippingPrices: StoreFreeShippingPrice[] = []

  if (cart) {
    // Poate întoarce 403 dacă coșul aparține altui client decât cel logat
    // acum (CartMismatchBanner tratează exact acest caz) - nu lăsăm eroarea
    // să crape TOT layout-ul (deci toate paginile) pentru un nudge secundar.
    freeShippingPrices = await listCartFreeShippingPrices(cart.id).catch(() => [])
  }

  return (
    <div className="min-h-screen flex flex-col">
      <NavigationHeader countryCode={countryCode} />

      {customer && cart && (
        <CartMismatchBanner customer={customer} cart={cart} />
      )}

      <div className="flex-1 flex flex-col">{props.children}</div>

      <Footer />

      {cart && freeShippingPrices && (
        <FreeShippingPriceNudge
          variant="popup"
          cart={cart as StoreCart}
          freeShippingPrices={freeShippingPrices}
        />
      )}
    </div>
  )
}

import { CartProvider } from "@/lib/context/cart-context"
import { retrieveCartForRegion } from "@/lib/data/cart"
import { retrieveCustomer } from "@/lib/data/customer"
import CartTemplate from "@/modules/cart/templates"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("CartMeta")

  return {
    title: t("title"),
    description: t("description"),
  }
}

export default async function Cart({
  params,
}: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await params
  // retrieveCartForRegion re-syncs the cart's region/currency to the current
  // route, instead of just displaying whatever region the cart was last saved with.
  const cart = await retrieveCartForRegion(countryCode).catch(() => null)
  const customer = await retrieveCustomer()

  return (
    <CartProvider cart={cart}>
      <CartTemplate customer={customer} />
    </CartProvider>
  )
}

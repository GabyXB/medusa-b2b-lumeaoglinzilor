import { STORE_NAME } from "@/lib/site-config"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="w-full bg-lamp-bg relative small:min-h-screen">
      <div className="street-chrome h-16 border-b border-street-line">
        <nav className="flex h-full items-center content-container justify-between">
          <LocalizedClientLink className="text-street-ink hover:text-white" href="/">
            <h1 className="font-display text-lg tracking-wide flex items-center">
              <LogoIcon className="inline mr-2" />
              {STORE_NAME}
            </h1>
          </LocalizedClientLink>
        </nav>
      </div>
      <div className="relative bg-lamp-bg" data-testid="checkout-container">
        {children}
      </div>
    </div>
  )
}

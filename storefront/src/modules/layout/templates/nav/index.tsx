import { retrieveCart } from "@/lib/data/cart"
import { retrieveCustomer } from "@/lib/data/customer"
import AccountButton from "@/modules/account/components/account-button"
import CartButton from "@/modules/cart/components/cart-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import FilePlus from "@/modules/common/icons/file-plus"
import LogoIcon from "@/modules/common/icons/logo"
import { STORE_NAME } from "@/lib/site-config"
import LanguageSwitcher from "@/modules/layout/components/language-switcher"
import { MegaMenuWrapper } from "@/modules/layout/components/mega-menu"
import { MobileMenuWrapper } from "@/modules/layout/components/mobile-menu"
import SearchBar from "@/modules/layout/components/search-bar"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuoteEmptyCartPrompt } from "@/modules/quotes/components/request-quote-empty-cart-prompt"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import SkeletonAccountButton from "@/modules/skeletons/components/skeleton-account-button"
import SkeletonCartButton from "@/modules/skeletons/components/skeleton-cart-button"
import SkeletonMegaMenu from "@/modules/skeletons/components/skeleton-mega-menu"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

export async function NavigationHeader({
  countryCode,
}: {
  countryCode?: string
}) {
  const t = await getTranslations("Nav")
  const customer = await retrieveCustomer().catch(() => null)
  const cart = await retrieveCart()

  return (
    <div className="street-chrome sticky top-0 inset-x-0 group small:p-4 p-2 text-sm border-b border-street-line duration-200 z-50">
      <header className="flex w-full content-container relative small:mx-auto justify-between">
        <div className="small:mx-auto flex justify-between items-center min-w-full">
          <div className="flex items-center gap-1 small:gap-0 small:space-x-4">
            <Suspense fallback={null}>
              <MobileMenuWrapper />
            </Suspense>

            <LocalizedClientLink
              className="flex items-center w-fit text-street-ink hover:text-white transition-colors"
              href="/"
            >
              <h1 className="font-display small:text-lg text-base tracking-wide flex items-center">
                <LogoIcon className="inline mr-2" />
                {STORE_NAME}
              </h1>
            </LocalizedClientLink>

            <nav>
              <ul className="space-x-4 hidden small:flex">
                <li>
                  <Suspense fallback={<SkeletonMegaMenu />}>
                    <MegaMenuWrapper />
                  </Suspense>
                </li>
              </ul>
            </nav>
          </div>
          <div className="flex justify-end items-center gap-2">
            <SearchBar
              variant="nav"
              className="mr-2 hidden small:block max-w-[16rem]"
            />

            <LanguageSwitcher />

            <div className="h-4 w-px bg-street-line" />

            {customer && cart?.items && cart.items.length > 0 ? (
              <RequestQuoteConfirmation>
                <button
                  className="flex gap-1.5 items-center rounded-[2px] bg-none shadow-none border-none text-street-ink hover:bg-street-800 px-2 py-1 transition-colors"
                  // disabled={isPendingApproval}
                >
                  <FilePlus />
                  <span className="hidden small:inline-block">
                    {t("quote")}
                  </span>
                </button>
              </RequestQuoteConfirmation>
            ) : customer ? (
              <RequestQuoteEmptyCartPrompt>
                <button className="flex gap-1.5 items-center rounded-[2px] bg-none shadow-none border-none text-street-ink hover:bg-street-800 px-2 py-1 transition-colors">
                  <FilePlus />
                  <span className="hidden small:inline-block">
                    {t("quote")}
                  </span>
                </button>
              </RequestQuoteEmptyCartPrompt>
            ) : (
              <RequestQuotePrompt>
                <button className="flex gap-1.5 items-center rounded-[2px] bg-none shadow-none border-none text-street-ink hover:bg-street-800 px-2 py-1 transition-colors">
                  <FilePlus />
                  <span className="hidden small:inline-block">
                    {t("quote")}
                  </span>
                </button>
              </RequestQuotePrompt>
            )}

            <Suspense fallback={<SkeletonAccountButton />}>
              <AccountButton customer={customer} />
            </Suspense>

            <Suspense fallback={<SkeletonCartButton />}>
              <CartButton countryCode={countryCode} />
            </Suspense>
          </div>
        </div>
      </header>
    </div>
  )
}

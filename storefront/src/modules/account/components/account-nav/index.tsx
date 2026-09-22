"use client"

import { signout } from "@/lib/data/customer"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import ChevronDown from "@/modules/common/icons/chevron-down"
import FilePlus from "@/modules/common/icons/file-plus"
import MapPin from "@/modules/common/icons/map-pin"
import Package from "@/modules/common/icons/package"
import User from "@/modules/common/icons/user"
import { B2BCustomer } from "@/types/global"
import { ArrowRightOnRectangle, BuildingStorefront } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useParams, usePathname } from "next/navigation"

const AccountNav = ({
  customer,
  numPendingApprovals,
}: {
  customer: B2BCustomer | null
  numPendingApprovals: number
}) => {
  const t = useTranslations("Account")
  const route = usePathname()

  const { countryCode } = useParams() as { countryCode: string }

  const handleLogout = async () => {
    await signout(countryCode, customer?.id as string)
  }

  return (
    <div>
      <div className="small:hidden" data-testid="mobile-account-nav">
        {route !== `/${countryCode}/account` ? (
          <LocalizedClientLink
            href="/account"
            className="flex items-center gap-x-2 text-small-regular py-2"
            data-testid="account-main-link"
          >
            <>
              <ChevronDown className="transform rotate-90" />
              <span>{t("account")}</span>
            </>
          </LocalizedClientLink>
        ) : (
          <>
            <div className="text-xl-semi mb-4 px-8">
              {t("hello", { name: customer?.first_name ?? "" })}
            </div>
            <div className="text-base-regular">
              <ul>
                <li>
                  <LocalizedClientLink
                    href="/account/profile"
                    className="flex items-center justify-between py-4 border-b border-lamp-line px-8"
                    data-testid="profile-link"
                  >
                    <>
                      <div className="flex items-center gap-x-2">
                        <User size={20} />
                        <span>{t("profile")}</span>
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </>
                  </LocalizedClientLink>
                </li>
                {customer?.employee?.company_id && (
                  <li>
                    <LocalizedClientLink
                      href="/account/company"
                      className="flex items-center justify-between py-4 border-b border-lamp-line px-8"
                      data-testid="company-link"
                    >
                      <>
                        <div className="flex items-center gap-x-2">
                          <BuildingStorefront width={20} />
                          <span>{t("company")}</span>
                        </div>
                        <ChevronDown className="transform -rotate-90" />
                      </>
                    </LocalizedClientLink>
                  </li>
                )}
                <li>
                  <LocalizedClientLink
                    href="/account/addresses"
                    className="flex items-center justify-between py-4 border-b border-lamp-line px-8"
                    data-testid="addresses-link"
                  >
                    <>
                      <div className="flex items-center gap-x-2">
                        <MapPin size={20} />
                        <span>{t("addresses")}</span>
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </>
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/orders"
                    className="flex items-center justify-between py-4 border-b border-lamp-line px-8"
                    data-testid="orders-link"
                  >
                    <div className="flex items-center gap-x-2">
                      <Package size={20} />
                      <span>{t("orders")}</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                {customer?.employee?.is_admin && (
                  <li>
                    <LocalizedClientLink
                      href="/account/approvals"
                      className="flex items-center justify-between py-4 border-b border-lamp-line px-8"
                      data-testid="approvals-link"
                    >
                      <div className="flex items-center gap-x-2">
                        <FilePlus size={16} />
                        <span>{t("approvals")}</span>
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </LocalizedClientLink>
                  </li>
                )}
                <li>
                  <LocalizedClientLink
                    href="/account/quotes"
                    className="flex items-center justify-between py-4 border-b border-lamp-line px-8"
                    data-testid="quotes-link"
                  >
                    <div className="flex items-center gap-x-2">
                      <FilePlus size={16} />
                      <span>{t("quotes")}</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                <li>
                  <button
                    type="button"
                    className="flex items-center justify-between py-4 border-b border-lamp-line px-8 w-full"
                    onClick={handleLogout}
                    data-testid="logout-button"
                  >
                    <div className="flex items-center gap-x-2">
                      <ArrowRightOnRectangle />
                      <span>{t("logOut")}</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </button>
                </li>
              </ul>
            </div>
          </>
        )}
      </div>
      <div
        className="hidden small:flex flex-col gap-1 bg-lamp-raised border border-lamp-line rounded-[2px] p-3"
        data-testid="account-nav"
      >
        <AccountNavLink
          href="/account"
          route={route!}
          icon={<Package size={18} />}
          data-testid="overview-link"
        >
          {t("overview")}
        </AccountNavLink>
        <AccountNavLink
          href="/account/profile"
          route={route!}
          icon={<User size={18} />}
          data-testid="profile-link"
        >
          {t("profile")}
        </AccountNavLink>
        {customer?.employee?.company_id && (
          <AccountNavLink
            href="/account/company"
            route={route!}
            icon={<BuildingStorefront />}
            data-testid="company-link"
          >
            {t("company")}
          </AccountNavLink>
        )}
        <AccountNavLink
          href="/account/addresses"
          route={route!}
          icon={<MapPin size={18} />}
          data-testid="addresses-link"
        >
          {t("addresses")}
        </AccountNavLink>
        <AccountNavLink
          href="/account/orders"
          route={route!}
          icon={<Package size={18} />}
          data-testid="orders-link"
        >
          {t("orders")}
        </AccountNavLink>
        {customer?.employee?.is_admin && (
          <AccountNavLink
            href="/account/approvals"
            route={route!}
            icon={<FilePlus size={16} />}
            badge={numPendingApprovals > 0 ? numPendingApprovals : undefined}
            data-testid="approvals-link"
          >
            {t("approvals")}
          </AccountNavLink>
        )}
        <AccountNavLink
          href="/account/quotes"
          route={route!}
          icon={<FilePlus size={16} />}
          data-testid="quotes-link"
        >
          {t("quotes")}
        </AccountNavLink>

        <div className="my-1 border-t border-lamp-line" />

        <button
          type="button"
          onClick={handleLogout}
          data-testid="logout-button"
          className="flex items-center gap-2 px-3 py-2 rounded-[2px] text-sm text-red-600 hover:text-red-700 hover:bg-lamp-line/50 transition-colors"
        >
          <ArrowRightOnRectangle className="w-[18px] h-[18px]" />
          {t("logOut")}
        </button>
      </div>
    </div>
  )
}

type AccountNavLinkProps = {
  href: string
  route: string
  children: React.ReactNode
  icon: React.ReactNode
  badge?: number
  "data-testid"?: string
}

const AccountNavLink = ({
  href,
  route,
  children,
  icon,
  badge,
  "data-testid": dataTestId,
}: AccountNavLinkProps) => {
  const { countryCode }: { countryCode: string } = useParams()

  const active = route.split(countryCode)[1] === href
  return (
    <LocalizedClientLink
      href={href}
      className={clx(
        "flex items-center gap-2 px-3 py-2 rounded-[2px] text-sm transition-colors",
        active
          ? "bg-brass-tint text-brass-deep font-medium"
          : "text-lamp-muted hover:text-lamp-ink hover:bg-lamp-line/50"
      )}
      data-testid={dataTestId}
    >
      {icon}
      {children}
      {!!badge && (
        <span className="ml-auto bg-brass text-white text-[11px] px-1.5 rounded-full">
          {badge}
        </span>
      )}
    </LocalizedClientLink>
  )
}

export default AccountNav

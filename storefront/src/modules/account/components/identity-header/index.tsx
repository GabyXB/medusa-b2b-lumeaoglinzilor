import { B2BCustomer } from "@/types"
import { Text } from "@medusajs/ui"
import { getLocale, getTranslations } from "next-intl/server"

const IdentityHeader = async ({ customer }: { customer: B2BCustomer }) => {
  const t = await getTranslations("Account")
  const locale = await getLocale()

  const initials = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .map((part) => part![0]!.toUpperCase())
    .join("")

  const memberSince = customer.created_at
    ? new Date(customer.created_at).toLocaleDateString(locale, {
        year: "numeric",
        month: "long",
      })
    : null

  const fullName = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ")

  return (
    <div
      className="lamp-panel flex items-center gap-4 p-5"
      data-testid="account-identity-header"
    >
      <div className="w-14 h-14 shrink-0 rounded-full bg-brass flex items-center justify-center">
        <span className="font-display text-lg text-white">
          {initials || customer.email[0]?.toUpperCase()}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <Text className="font-display text-xl text-lamp-ink leading-tight truncate">
          {fullName || customer.email}
        </Text>
        <Text className="text-sm text-lamp-muted truncate">
          {customer.email}
        </Text>
      </div>
      {memberSince && (
        <Text className="text-xs text-lamp-muted whitespace-nowrap hidden small:block">
          {t("memberSince", { date: memberSince })}
        </Text>
      )}
    </div>
  )
}

export default IdentityHeader

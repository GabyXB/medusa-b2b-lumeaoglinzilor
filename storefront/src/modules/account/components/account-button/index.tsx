import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import User from "@/modules/common/icons/user"
import { B2BCustomer } from "@/types/global"
import { getTranslations } from "next-intl/server"

export default async function AccountButton({
  customer,
}: {
  customer: B2BCustomer | null
}) {
  const t = await getTranslations("Account")

  return (
    <LocalizedClientLink className="text-street-ink hover:text-white" href="/account">
      <button className="flex gap-1.5 items-center rounded-[2px] bg-none shadow-none border-none text-street-ink hover:bg-street-800 px-2 py-1 transition-colors">
        <User />
        <span className="hidden small:inline-block">
          {customer ? customer.first_name : t("logIn")}
        </span>
      </button>
    </LocalizedClientLink>
  )
}

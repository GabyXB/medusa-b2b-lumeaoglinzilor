import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import User from "@/modules/common/icons/user"
import { getTranslations } from "next-intl/server"

export default async function SkeletonAccountButton() {
  const t = await getTranslations("Account")

  return (
    <LocalizedClientLink className="hover:text-ui-fg-base" href="/account">
      <button className="flex gap-1.5 items-center rounded-[2px] bg-none shadow-none border-none hover:bg-street-800 px-2 py-1">
        <User />
        <span className="hidden small:inline-block">{t("logIn")}</span>
      </button>
    </LocalizedClientLink>
  )
}

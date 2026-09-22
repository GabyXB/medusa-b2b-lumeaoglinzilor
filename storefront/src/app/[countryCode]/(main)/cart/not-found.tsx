import InteractiveLink from "@/modules/common/components/interactive-link"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("CartNotFound")

  return {
    title: t("title"),
    description: t("description"),
  }
}

export default async function NotFound() {
  const t = await getTranslations("CartNotFound")

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="font-display text-3xl tracking-wide text-lamp-ink">{t("title")}</h1>
      <p className="text-small-regular text-ui-fg-base">{t("description")}</p>
      <InteractiveLink href="/">{t("goHome")}</InteractiveLink>
    </div>
  )
}

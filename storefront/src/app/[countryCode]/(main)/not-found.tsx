import InteractiveLink from "@/modules/common/components/interactive-link"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("NotFound")
  return { title: t("title"), description: t("description") }
}

export default async function NotFound() {
  const t = await getTranslations("NotFound")

  return (
    <div className="bg-lamp-bg flex flex-col gap-4 items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="font-display text-3xl tracking-wide text-lamp-ink">
        {t("title")}
      </h1>
      <p className="text-sm text-lamp-muted">{t("description")}</p>
      <InteractiveLink href="/">{t("goHome")}</InteractiveLink>
    </div>
  )
}

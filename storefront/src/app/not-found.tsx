import { ArrowUpRightMini } from "@medusajs/icons"
import { Text } from "@medusajs/ui"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import Link from "next/link"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("NotFound")
  return { title: t("title"), description: t("description") }
}

export default async function NotFound() {
  const t = await getTranslations("NotFound")

  return (
    <div className="bg-lamp-bg flex flex-col gap-4 items-center justify-center min-h-screen">
      <h1 className="font-display text-3xl tracking-wide text-lamp-ink">
        {t("title")}
      </h1>
      <p className="text-sm text-lamp-muted">{t("description")}</p>
      <Link
        className="flex gap-x-1 items-center group text-brass-deep hover:text-brass"
        href="/"
      >
        <Text className="text-sm tracking-wide text-inherit">{t("goHome")}</Text>
        <ArrowUpRightMini
          className="group-hover:rotate-45 ease-in-out duration-150"
          color="currentColor"
        />
      </Link>
    </div>
  )
}

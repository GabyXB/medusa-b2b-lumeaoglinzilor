import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { CookieSettingsPanel } from "@/modules/common/components/cookie-consent"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Cookie")
  return {
    title: t("settingsTitle"),
    // Utility page — keep it out of search results.
    robots: { index: false, follow: true },
  }
}

export default async function CookieSettingsPage() {
  const t = await getTranslations("Cookie")

  return (
    <div className="content-container py-12">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-2xl tracking-wide text-ui-fg-base">
            {t("settingsTitle")}
          </h1>
          <p className="text-sm leading-relaxed text-ui-fg-subtle">
            {t("settingsIntro")}{" "}
            <LocalizedClientLink
              href="/cookie-policy"
              className="text-brass-deep underline underline-offset-2"
            >
              {t("policyLink")}
            </LocalizedClientLink>
            .
          </p>
        </div>

        <CookieSettingsPanel />
      </div>
    </div>
  )
}

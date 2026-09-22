"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { useCookieConsent } from "./provider"
import CookieCategoryToggles, { type CategoryChoice } from "./category-toggles"

/**
 * First-visit consent banner. Also re-opens (in customize mode) when the visitor
 * clicks "Cookie settings" anywhere — that flips `settingsOpen` in the provider.
 * Rendered once, in the root layout, below <main>.
 */
const CookieBanner = () => {
  const t = useTranslations("Cookie")
  const { consent, answered, settingsOpen, closeSettings, save, acceptAll, rejectAll } =
    useCookieConsent()

  const visible = !answered || settingsOpen
  const [customizing, setCustomizing] = useState(false)
  const [choice, setChoice] = useState<CategoryChoice>({
    marketing: consent?.marketing ?? false,
  })

  if (!visible) return null

  const showToggles = customizing || settingsOpen

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={t("bannerTitle")}
      className="fixed inset-x-0 bottom-0 z-[80] border-t border-lamp-line bg-lamp-surface shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.35)]"
    >
      <div className="content-container flex flex-col gap-4 py-5">
        <div className="flex flex-col gap-1">
          <p className="font-display text-base tracking-wide text-ui-fg-base">
            {t("bannerTitle")}
          </p>
          <p className="max-w-3xl text-sm leading-relaxed text-ui-fg-subtle">
            {t("bannerBody")}{" "}
            <LocalizedClientLink
              href="/cookie-policy"
              className="text-brass-deep underline underline-offset-2"
            >
              {t("policyLink")}
            </LocalizedClientLink>
            .
          </p>
        </div>

        {showToggles && (
          <CookieCategoryToggles choice={choice} onChange={setChoice} />
        )}

        <div className="flex flex-wrap items-center gap-2">
          {showToggles ? (
            <>
              <Button size="small" onClick={() => save(choice)}>
                {t("savePrefs")}
              </Button>
              <Button
                size="small"
                variant="secondary"
                onClick={() => save({ marketing: true })}
              >
                {t("acceptAll")}
              </Button>
              {settingsOpen && (
                <Button
                  size="small"
                  variant="transparent"
                  onClick={() => {
                    setCustomizing(false)
                    closeSettings()
                  }}
                >
                  {t("close")}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button size="small" onClick={acceptAll}>
                {t("acceptAll")}
              </Button>
              <Button size="small" variant="secondary" onClick={rejectAll}>
                {t("rejectAll")}
              </Button>
              <Button
                size="small"
                variant="transparent"
                onClick={() => setCustomizing(true)}
              >
                {t("customize")}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default CookieBanner

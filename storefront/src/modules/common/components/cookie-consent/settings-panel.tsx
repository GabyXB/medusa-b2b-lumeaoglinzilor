"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Text } from "@medusajs/ui"
import Button from "@/modules/common/components/button"
import { useCookieConsent } from "./provider"
import CookieCategoryToggles, { type CategoryChoice } from "./category-toggles"

/**
 * Standalone preferences editor for the /cookie-settings page. The visitor can
 * change their choice at any time here, not only on first visit.
 */
const CookieSettingsPanel = () => {
  const t = useTranslations("Cookie")
  const { consent, save } = useCookieConsent()
  const [choice, setChoice] = useState<CategoryChoice>({
    marketing: consent?.marketing ?? false,
  })
  const [saved, setSaved] = useState(false)

  const persist = (next: CategoryChoice) => {
    setChoice(next)
    save(next)
    setSaved(true)
  }

  return (
    <div className="flex flex-col gap-5">
      <CookieCategoryToggles
        choice={choice}
        onChange={(next) => {
          setChoice(next)
          setSaved(false)
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button size="small" onClick={() => persist(choice)}>
          {t("savePrefs")}
        </Button>
        <Button
          size="small"
          variant="secondary"
          onClick={() => persist({ marketing: true })}
        >
          {t("acceptAll")}
        </Button>
        <Button
          size="small"
          variant="transparent"
          onClick={() => persist({ marketing: false })}
        >
          {t("rejectAll")}
        </Button>
      </div>

      {saved && (
        <Text size="small" className="text-brass-deep">
          {t("saved")}
        </Text>
      )}
    </div>
  )
}

export default CookieSettingsPanel

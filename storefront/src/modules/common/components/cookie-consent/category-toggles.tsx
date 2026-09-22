"use client"

import { Switch } from "@medusajs/ui"
import { useTranslations } from "next-intl"

export type CategoryChoice = { marketing: boolean }

/**
 * The three cookie categories. "necessary" is locked on. Used by both the
 * banner (customize mode) and the standalone /cookie-settings page.
 */
const CookieCategoryToggles = ({
  choice,
  onChange,
}: {
  choice: CategoryChoice
  onChange: (next: CategoryChoice) => void
}) => {
  const t = useTranslations("Cookie")

  const rows: {
    key: "necessary" | "marketing"
    locked?: boolean
    checked: boolean
  }[] = [
    { key: "necessary", locked: true, checked: true },
    { key: "marketing", checked: choice.marketing },
  ]

  return (
    <ul className="flex flex-col divide-y divide-lamp-line rounded-[2px] border border-lamp-line">
      {rows.map((row) => (
        <li
          key={row.key}
          className="flex items-start justify-between gap-4 p-4"
        >
          <div>
            <p className="text-sm font-medium text-ui-fg-base">
              {t(`cat.${row.key}.title`)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ui-fg-subtle">
              {t(`cat.${row.key}.desc`)}
            </p>
          </div>
          <Switch
            checked={row.checked}
            disabled={row.locked}
            aria-label={t(`cat.${row.key}.title`)}
            onCheckedChange={(v) => {
              if (row.locked) return
              onChange({ ...choice, [row.key]: v })
            }}
          />
        </li>
      ))}
    </ul>
  )
}

export default CookieCategoryToggles

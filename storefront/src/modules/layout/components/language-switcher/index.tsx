"use client"

import { setLocale } from "@/lib/data/locale"
import { clx } from "@medusajs/ui"
import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useTransition } from "react"

const LANGUAGES = [
  { code: "ro", label: "RO" },
  { code: "en", label: "EN" },
] as const

const LanguageSwitcher = () => {
  const locale = useLocale()
  const t = useTranslations("LanguageSwitcher")
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleSelect = (code: string) => {
    if (code === locale) return

    startTransition(async () => {
      await setLocale(code)
      router.refresh()
    })
  }

  return (
    <div
      className="flex items-center rounded-[2px] bg-street-800 border border-street-line p-0.5 text-xs"
      aria-label={t("label")}
    >
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          disabled={isPending}
          onClick={() => handleSelect(code)}
          className={clx(
            "px-2 py-1 rounded-[2px] transition-colors duration-150",
            code === locale
              ? "bg-brass text-white"
              : "text-street-muted hover:text-street-ink"
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export default LanguageSwitcher

"use client"

import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { useTranslations } from "next-intl"

const SignInPrompt = () => {
  const t = useTranslations("SignInPrompt")

  return (
    <div className="street-chrome flex flex-col small:flex-row small:items-center justify-between gap-4 rounded-[2px] border border-street-line p-5">
      <p className="font-display text-xl tracking-wide text-street-ink">
        {t("line1")} {t("line2")}
      </p>
      <div className="flex flex-row gap-3">
        <LocalizedClientLink href="/account?view=register">
          <Button
            variant="secondary"
            className="!border-street-muted !text-street-ink hover:!bg-street-800 h-10 min-w-32"
            data-testid="sign-in-button"
          >
            {t("register")}
          </Button>
        </LocalizedClientLink>
        <LocalizedClientLink href="/account?view=log-in">
          <Button
            variant="primary"
            className="h-10 min-w-32"
            data-testid="sign-in-button"
          >
            {t("login")}
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt

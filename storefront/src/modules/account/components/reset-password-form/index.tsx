"use client"

import { resetPassword } from "@/lib/data/customer"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Input from "@/modules/common/components/input"
import { validatePassword } from "@/lib/util/validation"
import { Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { FocusEvent, useActionState, useMemo, useState } from "react"

type Props = {
  token?: string
}

const ResetPasswordForm = ({ token }: Props) => {
  const t = useTranslations("ResetPassword")
  const tError = useTranslations("Validation")
  const [state, formAction] = useActionState(resetPassword, null)
  const [password, setPassword] = useState("")
  const [touched, setTouched] = useState(false)

  const passwordError = useMemo(() => validatePassword(password), [password])
  const handleBlur = (_e: FocusEvent<HTMLInputElement>) => setTouched(true)

  if (!token) {
    return (
      <div className="max-w-sm flex flex-col items-start gap-2 my-8 mx-auto">
        <Text className="text-2xl text-lamp-ink">{t("heading")}</Text>
        <ErrorMessage error={t("invalidLink")} />
      </div>
    )
  }

  if (state?.success) {
    return (
      <div className="max-w-sm flex flex-col items-start gap-4 my-8 mx-auto">
        <Text className="text-2xl text-lamp-ink">{t("heading")}</Text>
        <Text className="text-lamp-muted text-small-regular">
          {t("success")}
        </Text>
        <LocalizedClientLink href="/account" className="underline">
          {t("logIn")}
        </LocalizedClientLink>
      </div>
    )
  }

  return (
    <div className="max-w-sm flex flex-col items-start gap-2 my-8 mx-auto">
      <Text className="text-2xl text-lamp-ink mb-4">{t("heading")}</Text>
      <form className="w-full flex flex-col gap-y-4" action={formAction}>
        <input type="hidden" name="token" value={token} />
        <div className="flex flex-col gap-y-1">
          <Input
            label={t("newPassword")}
            name="password"
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={handleBlur}
            error={touched && passwordError ? tError(passwordError) : undefined}
          />
          <Text className="text-lamp-muted !text-xs">{t("passwordRule")}</Text>
        </div>
        <ErrorMessage error={state?.error} />
        <SubmitButton className="w-full" disabled={!!passwordError}>
          {t("submit")}
        </SubmitButton>
      </form>
    </div>
  )
}

export default ResetPasswordForm

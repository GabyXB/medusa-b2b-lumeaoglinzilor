"use client"

import { requestPasswordReset } from "@/lib/data/customer"
import { LOGIN_VIEW } from "@/modules/account/templates/login-template"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Input from "@/modules/common/components/input"
import { Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useActionState } from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const ForgotPassword = ({ setCurrentView }: Props) => {
  const t = useTranslations("ForgotPassword")
  const [state, formAction] = useActionState(requestPasswordReset, null)

  return (
    <div
      className="max-w-sm w-full h-full flex flex-col justify-center gap-6 my-auto"
      data-testid="forgot-password-page"
    >
      <Text className="text-4xl text-lamp-ink text-left">
        {t("heading")}
      </Text>
      {state?.success ? (
        <Text className="text-lamp-muted text-small-regular">
          {t("sentMessage")}
        </Text>
      ) : (
        <>
          <Text className="text-lamp-muted text-small-regular">
            {t("description")}
          </Text>
          <form className="w-full" action={formAction}>
            <div className="flex flex-col w-full gap-y-2">
              <Input
                label={t("email")}
                name="email"
                type="email"
                required
                autoComplete="email"
                data-testid="email-input"
              />
            </div>
            <SubmitButton
              data-testid="send-reset-link-button"
              className="w-full mt-6"
            >
              {t("send")}
            </SubmitButton>
          </form>
        </>
      )}
      <button
        onClick={() => setCurrentView(LOGIN_VIEW.LOG_IN)}
        className="underline text-small-regular text-lamp-muted"
        data-testid="back-to-login-button"
      >
        {t("backToLogin")}
      </button>
    </div>
  )
}

export default ForgotPassword

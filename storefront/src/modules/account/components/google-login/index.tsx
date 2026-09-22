"use client"

import { getGoogleLoginLocation } from "@/lib/auth/google"
import Button from "@/modules/common/components/button"
import Google from "@/modules/common/icons/google"
import { Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useState } from "react"

const ENABLED = process.env.NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED === "true"

const GoogleLogin = () => {
  const t = useTranslations("Login")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!ENABLED) {
    return null
  }

  const onClick = async () => {
    setError(null)
    setBusy(true)
    const location = await getGoogleLoginLocation()
    if (location) {
      window.location.href = location
    } else {
      setError(t("googleError"))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-center gap-3 my-2 text-lamp-muted text-xs uppercase">
        <div className="h-px bg-lamp-line flex-1" />
        {t("orSeparator")}
        <div className="h-px bg-lamp-line flex-1" />
      </div>
      <Button
        variant="secondary"
        className="w-full h-10 gap-2"
        onClick={onClick}
        disabled={busy}
        data-testid="google-login-button"
      >
        <Google />
        {t("continueWithGoogle")}
      </Button>
      {error && (
        <Text className="text-ui-fg-error text-sm" data-testid="google-login-error">
          {error}
        </Text>
      )}
    </div>
  )
}

export default GoogleLogin

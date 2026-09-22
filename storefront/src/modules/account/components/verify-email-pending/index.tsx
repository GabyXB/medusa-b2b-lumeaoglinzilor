"use client"

import {
  confirmAccountVerification,
  resendAccountVerificationCode,
} from "@/lib/data/customer"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Input from "@/modules/common/components/input"
import { Text } from "@medusajs/ui"
import { useState, useActionState } from "react"

type Props = {
  email: string
}

const VerifyEmailPending = ({ email }: Props) => {
  const [state, formAction] = useActionState(confirmAccountVerification, null)
  const [resendState, setResendState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle")

  const handleResend = async () => {
    setResendState("sending")
    const result = await resendAccountVerificationCode(email)
    setResendState(result.success ? "sent" : "error")
  }

  return (
    <div className="max-w-sm flex flex-col items-start gap-2 my-8 mx-auto">
      <Text className="text-2xl text-lamp-ink text-left mb-2">
        Confirmă adresa de email
      </Text>
      <Text className="text-lamp-muted text-small-regular mb-4">
        Am trimis un cod de verificare la <strong>{email}</strong>. Introdu-l
        mai jos pentru a-ți accesa contul.
      </Text>
      <form className="w-full flex flex-col gap-y-4" action={formAction}>
        <Input
          label="Cod de verificare"
          name="code"
          required
          autoComplete="one-time-code"
          className="bg-lamp-surface"
        />
        <ErrorMessage error={state?.error} />
        <SubmitButton className="w-full">Confirmă</SubmitButton>
      </form>
      <button
        type="button"
        onClick={handleResend}
        disabled={resendState === "sending"}
        className="underline text-small-regular text-lamp-muted mt-4"
      >
        {resendState === "sent"
          ? "Cod retrimis."
          : resendState === "sending"
          ? "Se retrimite..."
          : "Retrimite codul"}
      </button>
      {resendState === "error" && (
        <ErrorMessage error="Nu am putut retrimite codul. Încearcă din nou." />
      )}
    </div>
  )
}

export default VerifyEmailPending

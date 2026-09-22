import ResetPasswordForm from "@/modules/account/components/reset-password-form"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Resetare parolă",
  description: "Resetează parola contului tău.",
  robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { token } = await searchParams

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <ResetPasswordForm token={typeof token === "string" ? token : undefined} />
    </div>
  )
}

"use client"

import { setGoogleSession } from "@/lib/data/customer"
import { completeGoogleCallback } from "@/lib/auth/google"
import { Spinner } from "@medusajs/icons"
import { Text } from "@medusajs/ui"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

export default function GoogleCallbackPage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const countryCode = (params?.countryCode as string) || ""
  const ran = useRef(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const query: Record<string, string> = {}
    searchParams.forEach((value, key) => {
      query[key] = value
    })

    if (!query.code) {
      setError(true)
      return
    }

    ;(async () => {
      try {
        const { token } = await completeGoogleCallback(query)
        const res = await setGoogleSession(token)
        if (!res.success) {
          throw new Error(res.error || "session-failed")
        }
        router.replace(`/${countryCode}/account`)
      } catch (err) {
        console.error("[google-login] callback failed:", err)
        setError(true)
      }
    })()
  }, [countryCode, router, searchParams])

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
      {error ? (
        <>
          <Text className="text-lamp-ink text-lg">
            Autentificarea cu Google nu a putut fi finalizată.
          </Text>
          <button
            className="underline text-lamp-ink text-sm mt-2"
            onClick={() => router.replace(`/${countryCode}/account`)}
          >
            Înapoi la autentificare
          </button>
        </>
      ) : (
        <>
          <Spinner className="animate-spin text-lamp-muted" />
          <Text className="text-lamp-muted text-sm">
            Se finalizează autentificarea…
          </Text>
        </>
      )}
    </div>
  )
}

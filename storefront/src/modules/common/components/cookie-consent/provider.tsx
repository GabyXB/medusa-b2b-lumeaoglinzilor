"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { useRouter } from "next/navigation"
import {
  getClientConsent,
  writeClientConsent,
  type ConsentState,
} from "@/lib/util/cookie-consent"

type ConsentChoice = { marketing: boolean }

type CookieConsentContextValue = {
  /** null => the visitor has not answered yet (show the banner). */
  consent: ConsentState | null
  /** true once a choice is on record. */
  answered: boolean
  /** true while the settings panel / banner-in-edit-mode is open. */
  settingsOpen: boolean
  openSettings: () => void
  closeSettings: () => void
  /** Persist a choice, refresh the tree so server-gated scripts re-evaluate. */
  save: (choice: ConsentChoice) => void
  acceptAll: () => void
  rejectAll: () => void
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null)

export function CookieConsentProvider({
  initialConsent,
  children,
}: {
  initialConsent: ConsentState | null
  children: React.ReactNode
}) {
  const router = useRouter()
  const [consent, setConsent] = useState<ConsentState | null>(initialConsent)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Reconcile with the actual cookie on mount (e.g. another tab changed it).
  useEffect(() => {
    const fromCookie = getClientConsent()
    if (JSON.stringify(fromCookie) !== JSON.stringify(consent)) {
      setConsent(fromCookie)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const save = useCallback(
    (choice: ConsentChoice) => {
      const next = writeClientConsent(choice)
      setConsent(next)
      setSettingsOpen(false)
      // Re-run server components so server-gated scripts re-evaluate consent.
      router.refresh()
    },
    [router]
  )

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      consent,
      answered: consent !== null,
      settingsOpen,
      openSettings: () => setSettingsOpen(true),
      closeSettings: () => setSettingsOpen(false),
      save,
      acceptAll: () => save({ marketing: true }),
      rejectAll: () => save({ marketing: false }),
    }),
    [consent, settingsOpen, save]
  )

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
    </CookieConsentContext.Provider>
  )
}

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext)
  if (!ctx) {
    throw new Error(
      "useCookieConsent must be used within <CookieConsentProvider>"
    )
  }
  return ctx
}

"use client"

import ForgotPassword from "@/modules/account/components/forgot-password"
import Login from "@/modules/account/components/login"
import Register from "@/modules/account/components/register"
import { STORE_NAME } from "@/lib/site-config"
import { HttpTypes } from "@medusajs/types"
import { useTranslations } from "next-intl"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

export enum LOGIN_VIEW {
  LOG_IN = "log-in",
  REGISTER = "register",
  FORGOT_PASSWORD = "forgot-password",
}

const LoginTemplate = ({ regions }: { regions: HttpTypes.StoreRegion[] }) => {
  const t = useTranslations("Login")
  const route = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [currentView, setCurrentView] = useState<LOGIN_VIEW>(() => {
    const viewFromUrl = searchParams.get("view") as LOGIN_VIEW
    return viewFromUrl && Object.values(LOGIN_VIEW).includes(viewFromUrl)
      ? viewFromUrl
      : LOGIN_VIEW.LOG_IN
  })

  useEffect(() => {
    if (searchParams.has("view")) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete("view")
      router.replace(
        `${route}${newParams.toString() ? `?${newParams.toString()}` : ""}`,
        { scroll: false }
      )
    }
  }, [searchParams, route, router])

  const updateView = (view: LOGIN_VIEW) => {
    setCurrentView(view)
    router.push(`/account?view=${view}`)
  }

  return (
    <div className="grid grid-cols-1 small:grid-cols-2 min-h-[80vh]">
      <div className="flex justify-center items-center bg-lamp-bg p-6 small:p-12 h-full">
        {currentView === LOGIN_VIEW.LOG_IN ? (
          <Login setCurrentView={updateView} />
        ) : currentView === LOGIN_VIEW.FORGOT_PASSWORD ? (
          <ForgotPassword setCurrentView={updateView} />
        ) : (
          <Register setCurrentView={updateView} regions={regions} />
        )}
      </div>

      {/* dusk vitrina panel — the shop seen from the street */}
      <div className="street-chrome relative hidden small:flex flex-col justify-end overflow-hidden p-12">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(90% 60% at 70% 30%, rgba(182,137,63,0.18), transparent 70%)",
          }}
        />
        <svg
          viewBox="0 0 200 260"
          className="absolute right-8 top-1/2 w-56 -translate-y-1/2 opacity-90"
          aria-hidden="true"
        >
          <rect
            x="10"
            y="10"
            width="180"
            height="240"
            rx="2"
            fill="none"
            stroke="rgba(182,137,63,0.5)"
          />
          <path
            d="M40 120 q0 -46 28 -46 q28 0 28 46 v70 h-56 z"
            fill="rgba(182,137,63,0.16)"
            stroke="rgba(182,137,63,0.55)"
          />
          <circle
            cx="140"
            cy="120"
            r="34"
            fill="rgba(182,137,63,0.16)"
            stroke="rgba(182,137,63,0.55)"
          />
        </svg>
        <div className="relative">
          <p className="font-display text-3xl tracking-wide text-street-ink">
            {STORE_NAME}
          </p>
          <p className="mt-2 max-w-xs text-sm text-street-muted">
            {t("streetTagline")}
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginTemplate

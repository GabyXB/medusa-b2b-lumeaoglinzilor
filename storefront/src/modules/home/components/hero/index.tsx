"use client"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { STORE_NAME } from "@/lib/site-config"
import { useTranslations } from "next-intl"

/**
 * "Vitrina" hero — the shop looked into from the street at dusk.
 * A constructed scene (no photo dependency): a warm-lit window with brass
 * mullions, mirror silhouettes inside, a single glass sheen sweep, and the
 * shop name set on the pane. "Enter the shop" is the primary action.
 */
const Hero = () => {
  const t = useTranslations("Home")

  return (
    <section className="street-chrome relative w-full overflow-hidden">
      {/* dusk sky → warm horizon */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #171f29 0%, #1c2530 45%, #2b2f33 100%)",
        }}
      />
      {/* faint streetlights reflected in the glass */}
      <div className="pointer-events-none absolute inset-0 opacity-60">
        <div className="absolute left-[12%] top-[22%] h-24 w-24 rounded-full bg-brass/20 blur-3xl" />
        <div className="absolute right-[30%] bottom-[18%] h-32 w-32 rounded-full bg-brass/10 blur-3xl" />
      </div>

      <div className="content-container relative grid grid-cols-1 items-center gap-10 py-16 small:py-24 medium:min-h-[70vh] medium:grid-cols-[1.05fr_1fr]">
        {/* copy — set "on the pane" */}
        <div className="relative z-10 max-w-xl">
          <p className="plate-label animate-lamp-in text-brass-tint" style={{ animationDelay: "60ms" }}>
            {t("tagline")}
          </p>
          <h1
            className="animate-lamp-in mt-5 font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[1.05] tracking-wide text-street-ink"
            style={{ animationDelay: "140ms" }}
          >
            {t("heroTitle")}
          </h1>
          <p
            className="animate-lamp-in mt-6 max-w-md text-base leading-7 text-street-muted"
            style={{ animationDelay: "240ms" }}
          >
            {t("heroSubtitle")}
          </p>
          <div
            className="animate-lamp-in mt-9 flex flex-wrap items-center gap-4"
            style={{ animationDelay: "340ms" }}
          >
            <LocalizedClientLink href="/store" className="brass-btn">
              {t("enterShop")}
            </LocalizedClientLink>
            <a
              href="#selectie"
              className="group flex items-center gap-1.5 text-sm tracking-wide text-street-ink underline decoration-brass/60 underline-offset-4 hover:decoration-brass"
            >
              {t("seeSelection")}
              <span className="transition-transform duration-200 group-hover:translate-y-0.5">
                ↓
              </span>
            </a>
          </div>
        </div>

        {/* the window */}
        <div
          className="animate-lamp-in relative z-0 mx-auto w-full max-w-[300px] small:max-w-[420px]"
          style={{ animationDelay: "200ms", perspective: "1400px" }}
        >
          <div
            className="relative aspect-[4/5] w-full rounded-[3px] border border-brass/50 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.7)]"
            style={{ transform: "rotateY(-9deg) rotateX(1.5deg)" }}
          >
            {/* warm interior light */}
            <div
              className="absolute inset-0 rounded-[3px]"
              style={{
                background:
                  "radial-gradient(120% 90% at 30% 20%, #f3e2bd 0%, #e6c689 35%, #b78b4f 70%, #7c5a2e 100%)",
              }}
            />
            {/* mirror silhouettes */}
            <svg
              viewBox="0 0 320 400"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="glassA" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fbf3e2" stopOpacity="0.9" />
                  <stop offset="0.5" stopColor="#d9c39c" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#8f6f43" stopOpacity="0.75" />
                </linearGradient>
              </defs>
              {/* tall arched mirror */}
              <path
                d="M52 150 q0 -70 40 -70 q40 0 40 70 v150 q0 12 -12 12 h-56 q-12 0 -12 -12 z"
                fill="url(#glassA)"
                stroke="#5c421f"
                strokeWidth="5"
              />
              {/* round mirror */}
              <circle
                cx="210"
                cy="150"
                r="52"
                fill="url(#glassA)"
                stroke="#5c421f"
                strokeWidth="5"
              />
              {/* low rectangular mirror */}
              <rect
                x="150"
                y="250"
                width="120"
                height="86"
                rx="3"
                fill="url(#glassA)"
                stroke="#5c421f"
                strokeWidth="5"
              />
            </svg>
            {/* the shop name on the glass */}
            <span className="absolute inset-x-0 bottom-6 text-center font-display text-lg tracking-[0.2em] text-[#3a2a12]/80">
              {STORE_NAME}
            </span>
            {/* single sheen sweep */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[3px]">
              <div className="animate-glass-sheen absolute -inset-y-8 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero

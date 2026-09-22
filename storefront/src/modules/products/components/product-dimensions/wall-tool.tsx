"use client"

import { HttpTypes } from "@medusajs/types"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { ROOMS, WallScene } from "./room-scenes"
import { useMirrorSize } from "./use-mirror-size"
import { placeMirror } from "./wall-fit"

/**
 * "See it on your wall": a full-width section under the product panel. The
 * scene leads (left), the controls answer (right); on a phone the scene comes
 * first and the controls sit under it.
 */
const WallTool = ({ product }: { product: HttpTypes.StoreProduct }) => {
  const t = useTranslations("ProductPage")
  const { w, h } = useMirrorSize(product)

  const [wallW, setWallW] = useState(300)
  const [wallH, setWallH] = useState(250)
  const [roomId, setRoomId] = useState<(typeof ROOMS)[number]["id"]>("bath")

  if (!w || !h) return null

  const room = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0]
  const place = placeMirror(w, h, wallW, wallH, room.cx, room.hang)
  // ponytail: shape guessed from the title; a real "shape" option if that ever misfires
  const curved = /rotund|ovală|oval|round/i.test(product.title ?? "")

  const sliders = [
    ["wall-width", "wallWidthLabel", wallW, setWallW, 100, 500, 10],
    ["wall-height", "wallHeightLabel", wallH, setWallH, 220, 320, 5],
  ] as const

  return (
    <section
      id="vezi-pe-perete"
      className="content-container w-full scroll-mt-24"
      aria-labelledby="wall-tool-title"
    >
      <div className="lamp-panel w-full p-6 small:p-10">
        <h2
          id="wall-tool-title"
          className="font-display text-[clamp(1.5rem,3vw,2.25rem)] leading-tight tracking-wide text-lamp-ink"
        >
          {t("wallToolTitle", { size: `${w} × ${h} cm` })}
        </h2>

        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_280px] md:gap-10">
          <div className="rounded-[2px] bg-street-900 p-3 small:p-4">
            <WallScene
              roomId={roomId}
              wallW={wallW}
              wallH={wallH}
              mirrorW={w}
              mirrorH={h}
              curved={curved}
              place={place}
              unit={t("wallWidthUnit")}
              label={t("sceneAlt", { room: t(room.labelKey) })}
            />
          </div>

          <div className="flex flex-col gap-6">
            <div
              className="grid grid-cols-2 gap-2"
              role="group"
              aria-label={t("roomLabel")}
            >
              {ROOMS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={r.id === roomId}
                  onClick={() => setRoomId(r.id)}
                  className={
                    r.id === roomId
                      ? "rounded-[2px] border border-brass bg-brass/15 px-3 py-2 text-sm text-lamp-ink"
                      : "rounded-[2px] border hairline px-3 py-2 text-sm text-lamp-muted hover:text-lamp-ink"
                  }
                >
                  {t(r.labelKey)}
                </button>
              ))}
            </div>

            {sliders.map(([id, label, value, set, min, max, step]) => (
              <div key={id}>
                <div className="flex items-baseline justify-between">
                  <label htmlFor={id} className="text-sm text-lamp-ink">
                    {t(label)}
                  </label>
                  <output
                    htmlFor={id}
                    className="text-sm tabular-nums text-lamp-muted"
                  >
                    {value} {t("wallWidthUnit")}
                  </output>
                </div>
                <input
                  id={id}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={value}
                  onChange={(e) => set(Number(e.target.value))}
                  className="mt-2 w-full accent-brass"
                />
              </div>
            ))}

            <div className="flex flex-col gap-1 text-sm text-lamp-muted">
              <p aria-live="polite">
                {place.fits
                  ? t("occupiesApprox", {
                      percent: Math.min(100, Math.round((w / wallW) * 100)),
                    })
                  : t("mirrorTooBig")}
              </p>
              <p>{t("scaleFigureNote")}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default WallTool

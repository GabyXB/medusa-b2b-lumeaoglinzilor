"use client"

import { MagnifyingGlassMini } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import Image from "next/image"
import type { ProductSearchHit } from "@/lib/data/search"

type SuggestionsProps = {
  id: string
  query: string
  results: ProductSearchHit[]
  loading: boolean
  activeIndex: number
  isNav: boolean
  onHover: (index: number) => void
  onPick: (hit: ProductSearchHit) => void
  onSeeAll: () => void
}

/**
 * Dropdown-ul de autocomplete al `<SearchBar>` (task 25, Faza C).
 * Ultimul rând (`activeIndex === results.length`) e „Vezi toate rezultatele".
 */
const Suggestions = ({
  id,
  query,
  results,
  loading,
  activeIndex,
  isNav,
  onHover,
  onPick,
  onSeeAll,
}: SuggestionsProps) => {
  const t = useTranslations("Search")
  const seeAllIndex = results.length

  return (
    <div
      className={clx(
        "absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-[2px] border shadow-lg",
        isNav
          ? "border-street-line bg-street-900 text-street-ink"
          : "border-brass/40 bg-lamp-surface text-lamp-ink"
      )}
    >
      <ul id={id} role="listbox" aria-label={t("suggestionsLabel")}>
        {results.map((hit, i) => (
          <li
            key={hit.id}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={activeIndex === i}
            onMouseEnter={() => onHover(i)}
            onMouseDown={(e) => {
              // mousedown, nu click: se declanșează înainte de blur-ul inputului
              e.preventDefault()
              onPick(hit)
            }}
            className={clx(
              "flex cursor-pointer items-center gap-3 px-3 py-2 text-sm",
              activeIndex === i &&
                (isNav ? "bg-street-800" : "bg-lamp-raised")
            )}
          >
            <span
              className={clx(
                "relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[2px]",
                isNav ? "bg-street-800" : "bg-lamp-raised"
              )}
            >
              {hit.thumbnail ? (
                <Image
                  src={hit.thumbnail}
                  alt=""
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              ) : null}
            </span>
            <span className="line-clamp-2 leading-snug">{hit.title}</span>
          </li>
        ))}

        {!loading && results.length === 0 && query.length >= 2 && (
          <li
            className={clx(
              "px-3 py-2 text-sm",
              isNav ? "text-street-muted" : "text-lamp-muted"
            )}
          >
            {t("noSuggestions")}
          </li>
        )}

        {loading && results.length === 0 && (
          <li
            className={clx(
              "px-3 py-2 text-sm",
              isNav ? "text-street-muted" : "text-lamp-muted"
            )}
          >
            {t("searching")}
          </li>
        )}

        {results.length > 0 && (
          <li
            id={`${id}-opt-${seeAllIndex}`}
            role="option"
            aria-selected={activeIndex === seeAllIndex}
            onMouseEnter={() => onHover(seeAllIndex)}
            onMouseDown={(e) => {
              e.preventDefault()
              onSeeAll()
            }}
            className={clx(
              "flex cursor-pointer items-center gap-2 border-t px-3 py-2 text-sm font-medium",
              isNav ? "border-street-line" : "border-brass/30",
              activeIndex === seeAllIndex &&
                (isNav ? "bg-street-800" : "bg-lamp-raised")
            )}
          >
            <MagnifyingGlassMini className="h-4 w-4 shrink-0" />
            {t("seeAllResults", { query })}
          </li>
        )}
      </ul>
    </div>
  )
}

export default Suggestions

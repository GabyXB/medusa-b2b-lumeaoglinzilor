"use client"

import { MagnifyingGlassMini, XMarkMini } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"
import { searchProducts, type ProductSearchHit } from "@/lib/data/search"
import Suggestions from "./suggestions"

type SearchBarProps = {
  /** `nav` = bara întunecată din header; `panel` = meniul mobil / lista de rezultate. */
  variant?: "nav" | "panel"
  autoFocus?: boolean
  onNavigate?: () => void
  className?: string
}

const SUGGEST_LIMIT = 6
const DEBOUNCE_MS = 250
const MIN_CHARS = 2

/**
 * Bara de căutare produse (task 25). Submit → `/{countryCode}/search?q=` (Faza B).
 * Dropdown de autocomplete cu sugestii de produse (Faza C) — apelează server
 * action-ul `searchProducts` cu debounce + guard anti-race.
 * Pe pagina `/search` prefills din `?q=`.
 */
const SearchBar = ({
  variant = "panel",
  autoFocus = false,
  onNavigate,
  className,
}: SearchBarProps) => {
  const t = useTranslations("Search")
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { countryCode } = useParams()
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const onSearchPage = pathname?.endsWith("/search")
  const [value, setValue] = useState(
    onSearchPage ? searchParams.get("q") ?? "" : ""
  )

  const [results, setResults] = useState<ProductSearchHit[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  // Ultimul query pentru care s-a lansat o cerere — răspunsurile stale se ignoră.
  const latestQuery = useRef("")

  const isNav = variant === "nav"
  // Rândul „Vezi toate rezultatele" ocupă indexul `results.length`.
  const maxIndex = results.length > 0 ? results.length : -1

  const close = () => {
    setOpen(false)
    setActiveIndex(-1)
  }

  // Prefill + închide dropdown-ul la schimbarea rutei / a query-ului din URL.
  useEffect(() => {
    if (onSearchPage) setValue(searchParams.get("q") ?? "")
    close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams, onSearchPage])

  // Debounce pe input → sugestii.
  useEffect(() => {
    const q = value.trim()
    if (q.length < MIN_CHARS) {
      latestQuery.current = ""
      setResults([])
      setLoading(false)
      setOpen(false)
      return
    }

    setLoading(true)
    setOpen(true)
    const handle = setTimeout(async () => {
      latestQuery.current = q
      const res = await searchProducts(q, { limit: SUGGEST_LIMIT })
      if (latestQuery.current !== q) return // răspuns stale
      setResults(res.hits)
      setLoading(false)
    }, DEBOUNCE_MS)

    return () => clearTimeout(handle)
  }, [value])

  const goToResults = (raw: string) => {
    const q = raw.trim()
    if (!q) return
    onNavigate?.()
    close()
    router.push(`/${countryCode}/search?q=${encodeURIComponent(q)}`)
  }

  const pick = (hit: ProductSearchHit) => {
    onNavigate?.()
    close()
    router.push(`/${countryCode}/products/${hit.handle}`)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    goToResults(value)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      close()
      return
    }
    if (e.key === "ArrowDown") {
      e.preventDefault()
      if (!open && results.length > 0) {
        setOpen(true)
        return
      }
      setActiveIndex((i) => (maxIndex < 0 ? -1 : Math.min(i + 1, maxIndex)))
      return
    }
    if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, -1))
      return
    }
    if (e.key === "Enter" && open && activeIndex >= 0) {
      e.preventDefault()
      if (activeIndex >= results.length) goToResults(value)
      else pick(results[activeIndex])
    }
  }

  const showDropdown = open && value.trim().length >= MIN_CHARS
  const activeDescendant =
    open && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined

  return (
    <form
      role="search"
      onSubmit={submit}
      className={clx("group relative w-full", className)}
      data-testid="search-bar"
    >
      <input
        ref={inputRef}
        type="search"
        name="q"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setActiveIndex(-1)
        }}
        onKeyDown={onKeyDown}
        onFocus={() => {
          if (results.length > 0) setOpen(true)
        }}
        onBlur={() => setTimeout(close, 120)}
        placeholder={t("placeholder")}
        aria-label={t("label")}
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeDescendant}
        autoComplete="off"
        className={clx(
          "w-full rounded-[2px] py-2 pl-3 pr-9 text-sm focus:outline-none",
          isNav
            ? "bg-street-800 text-street-ink placeholder:text-street-muted border border-street-line focus:border-street-ink"
            : "bg-lamp-surface text-lamp-ink placeholder:text-lamp-muted border border-brass/40 focus:border-brass"
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("")
            setActiveIndex(-1)
            close()
            inputRef.current?.focus()
          }}
          aria-label={t("clear")}
          className={clx(
            "absolute inset-y-0 right-8 flex items-center",
            isNav ? "text-street-muted" : "text-lamp-muted"
          )}
        >
          <XMarkMini className="h-4 w-4" />
        </button>
      )}
      <button
        type="submit"
        aria-label={t("submit")}
        className={clx(
          "absolute inset-y-0 right-0 flex items-center pr-3",
          isNav ? "text-street-muted hover:text-street-ink" : "text-lamp-muted hover:text-brass"
        )}
      >
        <MagnifyingGlassMini className="h-4 w-4" />
      </button>

      {showDropdown && (
        <Suggestions
          id={listId}
          query={value.trim()}
          results={results}
          loading={loading}
          activeIndex={activeIndex}
          isNav={isNav}
          onHover={setActiveIndex}
          onPick={pick}
          onSeeAll={() => goToResults(value)}
        />
      )}
    </form>
  )
}

export default SearchBar

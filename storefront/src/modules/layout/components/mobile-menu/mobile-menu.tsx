"use client"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LanguageSwitcher from "@/modules/layout/components/language-switcher"
import SearchBar from "@/modules/layout/components/search-bar"
import { BarsThree, ChevronDownMini, XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

type MobileMenuProps = {
  categories: HttpTypes.StoreProductCategory[]
}

const MobileMenu = ({ categories }: MobileMenuProps) => {
  const t = useTranslations("MobileMenu")
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const mainCategories = categories.filter((c) => !c.parent_category_id)

  // Close on route change.
  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  // Lock body scroll + Esc-to-close while open; move focus to the close button.
  useEffect(() => {
    if (!isOpen) return

    const { overflow } = document.body.style
    document.body.style.overflow = "hidden"
    closeRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false)
    }
    window.addEventListener("keydown", onKey)

    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener("keydown", onKey)
    }
  }, [isOpen])

  const getChildren = (id: string) =>
    categories.filter((c) => c.parent_category_id === id)

  return (
    <div className="small:hidden">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t("open")}
        aria-expanded={isOpen}
        className="flex items-center justify-center rounded-[2px] p-2 text-street-ink hover:bg-street-800 transition-colors"
      >
        <BarsThree />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[60]"
          role="dialog"
          aria-modal="true"
          aria-label={t("menuLabel")}
        >
          {/* scrim */}
          <button
            type="button"
            aria-label={t("close")}
            tabIndex={-1}
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/40 backdrop-blur-sm"
          />

          {/* panel */}
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-lamp-surface text-lamp-ink shadow-[0_0_60px_-10px_rgba(0,0,0,0.5)] animate-lamp-in">
            <div className="flex items-center justify-between border-b hairline px-5 py-4">
              <span className="plate-label text-brass-deep">
                {t("menuLabel")}
              </span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t("close")}
                className="flex items-center justify-center rounded-[2px] p-1.5 text-lamp-muted hover:bg-lamp-raised hover:text-lamp-ink transition-colors"
              >
                <XMark />
              </button>
            </div>

            <div className="border-b hairline px-4 py-3">
              <SearchBar
                variant="panel"
                onNavigate={() => setIsOpen(false)}
              />
            </div>

            <nav className="flex-1 overflow-y-auto px-2 py-3">
              <LocalizedClientLink
                href="/store"
                className="block rounded-[2px] px-3 py-3 font-display text-lg tracking-wide text-lamp-ink hover:bg-lamp-raised"
              >
                {t("products")}
              </LocalizedClientLink>

              {mainCategories.length > 0 && (
                <>
                  <p className="plate-label px-3 pb-1 pt-4 text-lamp-muted">
                    {t("categories")}
                  </p>
                  <ul className="flex flex-col">
                    {mainCategories.map((category) => {
                      const children = getChildren(category.id)
                      const isExpanded = expanded === category.id

                      return (
                        <li key={category.id}>
                          <div className="flex items-center">
                            <LocalizedClientLink
                              href={`/categories/${category.handle}`}
                              className="flex-1 rounded-[2px] px-3 py-2.5 text-lamp-ink hover:bg-lamp-raised"
                            >
                              {category.name}
                            </LocalizedClientLink>
                            {children.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpanded(isExpanded ? null : category.id)
                                }
                                aria-label={category.name}
                                aria-expanded={isExpanded}
                                className="flex items-center justify-center rounded-[2px] p-2 text-lamp-muted hover:bg-lamp-raised"
                              >
                                <ChevronDownMini
                                  className={clx(
                                    "transition-transform duration-150",
                                    isExpanded && "rotate-180"
                                  )}
                                />
                              </button>
                            )}
                          </div>
                          {children.length > 0 && isExpanded && (
                            <ul className="mb-1 ml-3 flex flex-col border-l hairline pl-2">
                              {children.map((child) => (
                                <li key={child.id}>
                                  <LocalizedClientLink
                                    href={`/categories/${child.handle}`}
                                    className="block rounded-[2px] px-3 py-2 text-sm text-lamp-muted hover:bg-lamp-raised hover:text-lamp-ink"
                                  >
                                    {child.name}
                                  </LocalizedClientLink>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}

              <div className="my-3 border-t hairline" />

              <ul className="flex flex-col">
                {[
                  { href: "/contact", label: t("contact") },
                  { href: "/terms-of-sale", label: t("terms") },
                  { href: "/privacy-policy", label: t("privacy") },
                ].map((link) => (
                  <li key={link.href}>
                    <LocalizedClientLink
                      href={link.href}
                      className="block rounded-[2px] px-3 py-2.5 text-sm text-lamp-muted hover:bg-lamp-raised hover:text-lamp-ink"
                    >
                      {link.label}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex items-center justify-between border-t hairline px-5 py-4">
              <span className="plate-label text-lamp-muted">
                {t("language")}
              </span>
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MobileMenu

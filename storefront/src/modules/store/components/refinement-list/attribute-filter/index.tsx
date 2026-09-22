"use client"

import {
  ATTRIBUTE_QUERY_KEY,
  encodeAttributeEntry,
  parseAttributeSelection,
} from "@/lib/util/attribute-filter-query"
import type { AttributeFilter as AttributeFilterType } from "@/lib/data/catalog"
import { Container, Text, clx } from "@medusajs/ui"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import CircleMinus from "@/modules/common/icons/circle-minus"
import CirclePlus from "@/modules/common/icons/circle-plus"
import { useTranslations } from "next-intl"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useMemo } from "react"

type AttributeFilterProps = {
  filters: AttributeFilterType[]
}

const AttributeFilter = ({ filters }: AttributeFilterProps) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const t = useTranslations("Store")

  const selection = useMemo(
    () => parseAttributeSelection(searchParams),
    [searchParams]
  )

  const selectedCount = useMemo(
    () => Object.values(selection).reduce((acc, v) => acc + v.length, 0),
    [selection]
  )

  const pushSelection = useCallback(
    (nextSelection: Record<string, string[]>) => {
      const params = new URLSearchParams(searchParams.toString())
      params.delete(ATTRIBUTE_QUERY_KEY)
      params.delete("page")

      for (const [title, values] of Object.entries(nextSelection)) {
        for (const value of values) {
          params.append(ATTRIBUTE_QUERY_KEY, encodeAttributeEntry(title, value))
        }
      }

      const nextSearch = params.toString()
      const nextUrl = nextSearch ? `${pathname}?${nextSearch}` : pathname
      const currentSearch = searchParams.toString()
      const currentUrl = currentSearch ? `${pathname}?${currentSearch}` : pathname
      if (nextUrl === currentUrl) return
      router.push(nextUrl)
    },
    [pathname, router, searchParams]
  )

  const toggleValue = useCallback(
    (title: string, value: string) => {
      const nextSelection: Record<string, string[]> = Object.fromEntries(
        Object.entries(selection).map(([k, v]) => [k, [...v]])
      )
      const current = nextSelection[title] ?? []
      nextSelection[title] = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value]
      pushSelection(nextSelection)
    },
    [pushSelection, selection]
  )

  const clearAll = useCallback(() => pushSelection({}), [pushSelection])

  if (!filters.length) return null

  return (
    <Container className="p-0">
      <div className="flex items-center justify-between px-4 py-3 border-b border-lamp-line">
        <Text className="text-sm font-medium text-lamp-ink">
          {t("filters")}
        </Text>
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-lamp-muted hover:text-lamp-muted"
          >
            {t("clear")}
          </button>
        )}
      </div>
      <AccordionPrimitive.Root
        type="multiple"
        defaultValue={filters.map((f) => f.title)}
        className="divide-y divide-lamp-line"
      >
        {filters.map((filter) => {
          const selectedValues = selection[filter.title] ?? []
          return (
            <AccordionPrimitive.Item
              key={filter.title}
              value={filter.title}
              className="px-4 py-3"
            >
              <AccordionPrimitive.Header>
                <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between">
                  <Text className="text-sm font-medium text-lamp-ink">
                    {filter.title}
                    {selectedValues.length > 0 && (
                      <span className="ml-1 text-lamp-muted">
                        ({selectedValues.length})
                      </span>
                    )}
                  </Text>
                  <div className="relative w-[18px] h-[18px]">
                    <CircleMinus className="absolute inset-0 opacity-0 group-data-[state=open]:opacity-100" />
                    <CirclePlus className="absolute inset-0 opacity-100 group-data-[state=open]:opacity-0" />
                  </div>
                </AccordionPrimitive.Trigger>
              </AccordionPrimitive.Header>
              <AccordionPrimitive.Content className="radix-state-closed:animate-accordion-close radix-state-open:animate-accordion-open pt-3">
                <div className="flex flex-wrap gap-2">
                  {filter.values.map((value) => {
                    const active = selectedValues.includes(value)
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => toggleValue(filter.title, value)}
                        className={clx(
                          "px-3 py-1 text-xs rounded-[2px] border transition-colors",
                          active
                            ? "bg-brass text-white border-brass"
                            : "bg-lamp-surface text-lamp-muted border-lamp-line hover:border-brass"
                        )}
                        aria-pressed={active}
                      >
                        {value}
                      </button>
                    )
                  })}
                </div>
              </AccordionPrimitive.Content>
            </AccordionPrimitive.Item>
          )
        })}
      </AccordionPrimitive.Root>
    </Container>
  )
}

export default AttributeFilter

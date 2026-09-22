import { normalizeForSearch } from "@/lib/util/diacritics"
import {
  Combobox as HeadlessCombobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react"
import { ChevronUpDown } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { forwardRef, useMemo, useState } from "react"

export type ComboboxProps = {
  name: string
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
  disabled?: boolean
  required?: boolean
  autoComplete?: string
  "data-testid"?: string
}

/**
 * Free-text input with as-you-type suggestions (diacritics-insensitive),
 * backed by `@headlessui/react`'s Combobox - it's nullable/non-strict on
 * purpose: picking a suggestion commits its exact (correctly-diacritic'd)
 * spelling, but the field still accepts anything the customer types, same as
 * the native <select> it replaces was just a fixed list. Renders a hidden
 * input under `name` (via Combobox's own `name` prop) so it still works with
 * plain FormData submission, not just controlled state.
 */
const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      name,
      value,
      onChange,
      options,
      placeholder,
      disabled,
      required,
      autoComplete,
      "data-testid": dataTestId,
    },
    ref
  ) => {
    const [query, setQuery] = useState("")

    const filtered = useMemo(() => {
      if (!query.trim()) return options
      const needle = normalizeForSearch(query)
      return options.filter((option) =>
        normalizeForSearch(option).includes(needle)
      )
    }, [options, query])

    return (
      <HeadlessCombobox
        name={name}
        value={value}
        onChange={(next) => onChange(next ?? "")}
        onClose={() => setQuery("")}
        disabled={disabled}
        immediate
      >
        <div className="relative">
          <ComboboxInput
            ref={ref}
            required={required}
            autoComplete={autoComplete}
            data-testid={dataTestId}
            placeholder={placeholder}
            displayValue={(v: string) => v ?? ""}
            onChange={(e) => {
              setQuery(e.target.value)
              onChange(e.target.value)
            }}
            className={clx(
              "relative w-full px-4 py-[10px] bg-lamp-surface focus:outline-none border rounded-[2px] focus-visible:ring-2 focus-visible:ring-opacity-75 focus-visible:ring-white focus-visible:ring-offset-gray-300 focus-visible:ring-offset-2 focus-visible:border-lamp-line text-base-regular",
              { "opacity-50": disabled }
            )}
          />
          <ComboboxButton className="absolute inset-y-0 right-0 flex items-center px-3">
            <ChevronUpDown />
          </ComboboxButton>
          <ComboboxOptions
            anchor="bottom start"
            className="z-20 w-[var(--input-width)] overflow-auto text-small-regular bg-lamp-surface border max-h-60 focus:outline-none sm:text-sm empty:invisible"
          >
            {filtered.map((option) => (
              <ComboboxOption
                key={option}
                value={option}
                className="cursor-default select-none px-4 py-2 data-[focus]:bg-lamp-raised"
              >
                {option}
              </ComboboxOption>
            ))}
          </ComboboxOptions>
        </div>
      </HeadlessCombobox>
    )
  }
)

Combobox.displayName = "Combobox"

export default Combobox

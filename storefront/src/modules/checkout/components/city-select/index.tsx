import Combobox from "@/modules/common/components/combobox"
import { getCitiesForProvince } from "@/lib/data/romania-locations"
import { useTranslations } from "next-intl"
import { useMemo } from "react"

export type CitySelectProps = {
  name: string
  value: string
  onChange: (value: string) => void
  province?: string
  required?: boolean
  autoComplete?: string
  placeholder?: string
  "data-testid"?: string
}

const CitySelect = ({
  placeholder,
  province,
  ...props
}: CitySelectProps) => {
  const t = useTranslations("AddressForm")
  const cities = useMemo(() => getCitiesForProvince(province), [province])

  return (
    <Combobox
      options={cities}
      placeholder={placeholder ?? t("city")}
      disabled={!province}
      {...props}
    />
  )
}

export default CitySelect

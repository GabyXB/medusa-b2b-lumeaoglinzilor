import Combobox from "@/modules/common/components/combobox"
import { ROMANIA_COUNTIES } from "@/lib/data/romania-locations"
import { useTranslations } from "next-intl"
import { useMemo } from "react"

export type ProvinceSelectProps = {
  name: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  autoComplete?: string
  placeholder?: string
  "data-testid"?: string
}

const ProvinceSelect = ({ placeholder, ...props }: ProvinceSelectProps) => {
  const t = useTranslations("AddressForm")
  const options = useMemo(() => ROMANIA_COUNTIES.map((c) => c.name), [])

  return (
    <Combobox
      options={options}
      placeholder={placeholder ?? t("province")}
      {...props}
    />
  )
}

export default ProvinceSelect

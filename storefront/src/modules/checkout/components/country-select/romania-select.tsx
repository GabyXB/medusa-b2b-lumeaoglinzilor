import NativeSelect from "@/modules/common/components/native-select"
import { useTranslations } from "next-intl"

/**
 * The storefront only ships within Romania, so the country field is locked
 * to "România" instead of being a real choice. A hidden input carries the
 * value so it's still included in native <form action> submissions (address
 * card forms), where a `disabled` select's value is otherwise dropped.
 */
const RomaniaCountrySelect = ({
  name,
  "data-testid": dataTestId,
  className,
}: {
  name: string
  "data-testid"?: string
  className?: string
}) => {
  const t = useTranslations("AddressForm")

  return (
    <>
      <NativeSelect
        disabled
        defaultValue="ro"
        placeholder={t("country")}
        className={className}
        data-testid={dataTestId}
      >
        <option value="ro">România</option>
      </NativeSelect>
      <input type="hidden" name={name} value="ro" />
    </>
  )
}

export default RomaniaCountrySelect

"use client"

import { addCustomerAddress } from "@/lib/data/customer"
import useToggleState from "@/lib/hooks/use-toggle-state"
import CitySelect from "@/modules/checkout/components/city-select"
import RomaniaCountrySelect from "@/modules/checkout/components/country-select/romania-select"
import ProvinceSelect from "@/modules/checkout/components/province-select"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import Modal from "@/modules/common/components/modal"
import { validateAddress } from "@/lib/util/validation"
import {
  combineAddress2,
  combineStreetNumber,
} from "@/lib/util/address"
import { getPostalCodeForCity } from "@/lib/data/romania-locations"
import { Plus } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Heading } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { FocusEvent, useActionState, useEffect, useState } from "react"

const AddAddress = ({ region }: { region: HttpTypes.StoreRegion }) => {
  const t = useTranslations("AddressForm")
  const tError = useTranslations("Validation")
  const [successState, setSuccessState] = useState(false)
  const [province, setProvince] = useState("")
  const [city, setCity] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [street, setStreet] = useState("")
  const [streetNumber, setStreetNumber] = useState("")
  const [block, setBlock] = useState("")
  const [entrance, setEntrance] = useState("")
  const [floor, setFloor] = useState("")
  const [apartment, setApartment] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const errors = validateAddress(
    {
      first_name: firstName,
      last_name: lastName,
      street,
      street_number: streetNumber,
      postal_code: postalCode,
      city,
      province,
      country_code: "ro",
      phone,
    },
    { splitStreet: true }
  )

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }))
  }

  const errorFor = (name: string) =>
    touched[name] && errors[name] ? tError(errors[name]) : undefined
  const { state, open, close: closeModal } = useToggleState(false)

  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince)
    setCity("")
  }

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity)
    const zip = getPostalCodeForCity(province, nextCity)
    if (zip) setPostalCode(zip)
  }

  const combinedAddress2 = combineAddress2({ block, entrance, floor, apartment })

  const [formState, formAction] = useActionState(addCustomerAddress, {
    success: false,
    error: null,
  })

  const close = () => {
    setSuccessState(false)
    closeModal()
  }

  useEffect(() => {
    if (successState) {
      close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [successState])

  useEffect(() => {
    if (formState.success) {
      setSuccessState(true)
    }
  }, [formState])

  return (
    <>
      <button
        className="border border-ui-border-base rounded-[2px] p-5 min-h-[220px] h-full w-full flex flex-col justify-between"
        onClick={open}
        data-testid="add-address-button"
      >
        <span className="text-base-semi">{t("newAddress")}</span>
        <Plus />
      </button>

      <Modal isOpen={state} close={close} data-testid="add-address-modal">
        <Modal.Title>
          <Heading className="mb-2">{t("addAddress")}</Heading>
        </Modal.Title>
        <form action={formAction}>
          <Modal.Body>
            <div className="flex flex-col gap-y-2">
              <div className="grid grid-cols-2 gap-x-2">
                <Input
                  label={t("firstName")}
                  name="first_name"
                  required
                  autoComplete="given-name"
                  data-testid="first-name-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  onBlur={handleBlur}
                  error={errorFor("first_name")}
                />
                <Input
                  label={t("lastName")}
                  name="last_name"
                  required
                  autoComplete="family-name"
                  data-testid="last-name-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  onBlur={handleBlur}
                  error={errorFor("last_name")}
                />
              </div>
              <Input
                label={t("company")}
                name="company"
                autoComplete="organization"
                data-testid="company-input"
              />
              <input
                type="hidden"
                name="address_1"
                value={combineStreetNumber(street, streetNumber)}
              />
              <div className="grid grid-cols-2 gap-x-2">
                <Input
                  label={t("street")}
                  name="street"
                  required
                  autoComplete="address-line1"
                  data-testid="street-input"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  onBlur={handleBlur}
                  error={errorFor("street")}
                />
                <Input
                  label={t("streetNumber")}
                  name="street_number"
                  required
                  autoComplete="address-line2"
                  data-testid="street-number-input"
                  value={streetNumber}
                  onChange={(e) => setStreetNumber(e.target.value)}
                  onBlur={handleBlur}
                  error={errorFor("street_number")}
                />
              </div>
              <input type="hidden" name="address_2" value={combinedAddress2} />
              <div className="grid grid-cols-2 gap-x-2">
                <Input
                  label={t("block")}
                  name="block"
                  value={block}
                  onChange={(e) => setBlock(e.target.value)}
                  data-testid="block-input"
                />
                <Input
                  label={t("entrance")}
                  name="entrance"
                  value={entrance}
                  onChange={(e) => setEntrance(e.target.value)}
                  data-testid="entrance-input"
                />
                <Input
                  label={t("floor")}
                  name="floor"
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  data-testid="floor-input"
                />
                <Input
                  label={t("apartment")}
                  name="apartment"
                  value={apartment}
                  onChange={(e) => setApartment(e.target.value)}
                  data-testid="apartment-input"
                />
              </div>
              <Input
                label={t("postalCode")}
                name="postal_code"
                required
                autoComplete="postal-code"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                data-testid="postal-code-input"
                onBlur={handleBlur}
                error={errorFor("postal_code")}
              />
              <div className="grid grid-cols-2 gap-x-2">
                <ProvinceSelect
                  name="province"
                  required
                  autoComplete="address-level1"
                  value={province}
                  onChange={handleProvinceChange}
                  data-testid="state-select"
                />
                <CitySelect
                  name="city"
                  required
                  autoComplete="locality"
                  province={province}
                  value={city}
                  onChange={handleCityChange}
                  data-testid="city-select"
                />
              </div>
              <RomaniaCountrySelect
                name="country_code"
                data-testid="country-select"
              />
              <Input
                label={t("phone")}
                name="phone"
                required
                autoComplete="phone"
                data-testid="phone-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={handleBlur}
                error={errorFor("phone")}
              />
            </div>
            {formState.error && (
              <div
                className="text-rose-500 text-small-regular py-2"
                data-testid="address-error"
              >
                {formState.error}
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <div className="flex gap-3 mt-6">
              <Button
                type="reset"
                variant="secondary"
                onClick={close}
                className="h-10"
                data-testid="cancel-button"
              >
                {t("cancel")}
              </Button>
              <SubmitButton
                disabled={Object.keys(errors).length > 0}
                data-testid="save-button"
              >
                {t("save")}
              </SubmitButton>
            </div>
          </Modal.Footer>
        </form>
      </Modal>
    </>
  )
}

export default AddAddress

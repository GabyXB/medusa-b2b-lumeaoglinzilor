"use client"

import {
  deleteCustomerAddress,
  updateCustomerAddress,
} from "@/lib/data/customer"
import useToggleState from "@/lib/hooks/use-toggle-state"
import CitySelect from "@/modules/checkout/components/city-select"
import RomaniaCountrySelect from "@/modules/checkout/components/country-select/romania-select"
import ProvinceSelect from "@/modules/checkout/components/province-select"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import Modal from "@/modules/common/components/modal"
import Spinner from "@/modules/common/icons/spinner"
import { validateAddress } from "@/lib/util/validation"
import {
  combineAddress2,
  combineStreetNumber,
  splitAddress2,
  splitStreetNumber,
} from "@/lib/util/address"
import { getPostalCodeForCity } from "@/lib/data/romania-locations"
import { B2BCustomer } from "@/types/global"
import { PencilSquare as Edit, Trash } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Heading, Text, clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import React, {
  FocusEvent,
  useActionState,
  useEffect,
  useState,
} from "react"

type EditAddressProps = {
  region: HttpTypes.StoreRegion
  address: HttpTypes.StoreCustomerAddress
  customer: B2BCustomer
  isActive?: boolean
}

const EditAddress: React.FC<EditAddressProps> = ({
  region,
  address,
  customer,
  isActive = false,
}) => {
  const t = useTranslations("AddressForm")
  const tError = useTranslations("Validation")
  const [removing, setRemoving] = useState(false)
  const [successState, setSuccessState] = useState(false)
  const [province, setProvince] = useState(address.province || "")
  const [city, setCity] = useState(address.city || "")
  const [postalCode, setPostalCode] = useState(address.postal_code || "")
  const address2Parts = splitAddress2(address.address_2)
  const [block, setBlock] = useState(address2Parts.block)
  const [entrance, setEntrance] = useState(address2Parts.entrance)
  const [floor, setFloor] = useState(address2Parts.floor)
  const [apartment, setApartment] = useState(address2Parts.apartment)
  const streetParts = splitStreetNumber(address.address_1)
  const [street, setStreet] = useState(streetParts.street)
  const [streetNumber, setStreetNumber] = useState(streetParts.number)
  const [firstName, setFirstName] = useState(address.first_name || "")
  const [lastName, setLastName] = useState(address.last_name || "")
  const [phone, setPhone] = useState(address.phone || "")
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

  const [formState, formAction] = useActionState(updateCustomerAddress, {
    success: false,
    error: null,
    addressId: address.id,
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

  const removeAddress = async () => {
    setRemoving(true)
    await deleteCustomerAddress(address.id)
    setRemoving(false)
  }

  return (
    <>
      <div
        className={clx(
          "border rounded-[2px] p-5 min-h-[220px] h-full w-full flex flex-col justify-between transition-colors",
          {
            "border-gray-900": isActive,
          }
        )}
        data-testid="address-container"
      >
        <div className="flex flex-col">
          <Heading
            className="text-left text-base-semi"
            data-testid="address-name"
          >
            {address.first_name} {address.last_name}
          </Heading>
          {address.company && (
            <Text
              className="txt-compact-small text-ui-fg-base"
              data-testid="address-company"
            >
              {address.company}
            </Text>
          )}
          <Text className="flex flex-col text-left text-base-regular mt-2">
            <span data-testid="address-address">
              {address.address_1}
              {address.address_2 && <span>, {address.address_2}</span>}
            </span>
            <span data-testid="address-postal-city">
              {address.postal_code}, {address.city}
            </span>
            <span data-testid="address-province-country">
              {address.province && `${address.province}, `}
              {address.country_code?.toUpperCase()}
            </span>
          </Text>
        </div>
        <div className="flex items-center gap-x-4">
          <button
            className="text-small-regular text-ui-fg-base flex items-center gap-x-2"
            onClick={open}
            data-testid="address-edit-button"
          >
            <Edit />
            {t("edit")}
          </button>
          <button
            className="text-small-regular text-ui-fg-base flex items-center gap-x-2"
            onClick={removeAddress}
            data-testid="address-delete-button"
          >
            {removing ? <Spinner /> : <Trash />}
            {t("remove")}
          </button>
        </div>
      </div>

      <Modal isOpen={state} close={close} data-testid="edit-address-modal">
        <Modal.Title>
          <Heading className="mb-2">{t("editAddress")}</Heading>
        </Modal.Title>
        <form action={formAction}>
          <Modal.Body>
            <div className="grid grid-cols-1 gap-y-2">
              <div className="grid grid-cols-2 gap-x-2">
                <Input
                  label={t("firstName")}
                  name="first_name"
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  data-testid="first-name-input"
                  onBlur={handleBlur}
                  error={errorFor("first_name")}
                />
                <Input
                  label={t("lastName")}
                  name="last_name"
                  required
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  data-testid="last-name-input"
                  onBlur={handleBlur}
                  error={errorFor("last_name")}
                />
              </div>
              <Input
                label={t("company")}
                name="company"
                autoComplete="organization"
                defaultValue={address.company || undefined}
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
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  data-testid="street-input"
                  onBlur={handleBlur}
                  error={errorFor("street")}
                />
                <Input
                  label={t("streetNumber")}
                  name="street_number"
                  required
                  autoComplete="address-line2"
                  value={streetNumber}
                  onChange={(e) => setStreetNumber(e.target.value)}
                  data-testid="street-number-input"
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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                data-testid="phone-input"
                onBlur={handleBlur}
                error={errorFor("phone")}
              />
            </div>
            {formState.error && (
              <div className="text-rose-500 text-small-regular py-2">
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

export default EditAddress

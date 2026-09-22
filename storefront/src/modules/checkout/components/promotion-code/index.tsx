"use client"

import { useOptionalCart } from "@/lib/context/cart-context"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { convertToLocale } from "@/lib/util/money"
import Trash from "@/modules/common/icons/trash"
import { B2BCart } from "@/types"
import { ChevronDownMini, ChevronUpMini } from "@medusajs/icons"
import { Badge, Heading, Input, Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import React from "react"
import { SubmitButton } from "../submit-button"

type PromotionCodeProps = {
  cart: B2BCart
}

const PromotionCode: React.FC<PromotionCodeProps> = ({ cart }) => {
  const t = useTranslations("PromotionCode")
  const [isOpen, setIsOpen] = React.useState(false)
  const { promotions = [] } = cart

  const { isPendingAdminApproval, isPendingSalesManagerApproval } =
    getCartApprovalStatus(cart)

  const isPendingApproval =
    isPendingAdminApproval || isPendingSalesManagerApproval

  const cartContext = useOptionalCart()

  const removePromotionCode = async (code: string) => {
    await cartContext?.handleRemovePromotionCode(code)
  }

  const addPromotionCode = async (formData: FormData) => {
    const code = formData.get("code")
    if (!code) {
      return
    }
    const input = document.getElementById("promotion-input") as HTMLInputElement

    await cartContext?.handleAddPromotionCode(code.toString())

    if (input) {
      input.value = ""
    }
  }

  return (
    <div className="w-full bg-lamp-surface flex flex-col">
      <div className="txt-medium">
        {!isPendingApproval && (
          <form action={(a) => addPromotionCode(a)} className="w-full mb-5">
            <button
              onClick={() => setIsOpen(!isOpen)}
              type="button"
              className="flex gap-x-1 my-2 items-center txt-medium text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="add-discount-button"
            >
              {t("enterCode")}{" "}
              {isOpen ? <ChevronUpMini /> : <ChevronDownMini />}
            </button>

            {isOpen && (
              <div className="grid grid-cols-[1fr_auto] w-full gap-x-2">
                <Input
                  className="w-full border-brass/60 focus:border-brass"
                  id="promotion-input"
                  name="code"
                  type="text"
                  autoFocus={false}
                  placeholder={t("enterCode")}
                  data-testid="discount-input"
                />
                <SubmitButton
                  className="w-fit h-8"
                  variant="secondary"
                  data-testid="discount-apply-button"
                >
                  {t("apply")}
                </SubmitButton>
              </div>
            )}
          </form>
        )}

        {promotions.length > 0 && (
          <div className="w-full flex items-center">
            <div className="flex flex-col w-full">
              <Heading className="txt-medium mb-2">
                {t("applied", { count: promotions.length })}
              </Heading>

              {promotions.filter(Boolean).map((promotion) => {
                return (
                  <div
                    key={promotion.id}
                    className="flex items-center justify-between w-full max-w-full mb-2"
                    data-testid="discount-row"
                  >
                    <Text className="flex gap-x-1 items-baseline txt-small-plus w-4/5 pr-1">
                      <span className="truncate" data-testid="discount-code">
                        <Badge
                          color={promotion.is_automatic ? "green" : "blue"}
                          size="small"
                        >
                          {promotion.code}
                        </Badge>{" "}
                        (
                        {promotion.application_method?.value !== undefined &&
                          promotion.application_method.currency_code !==
                            undefined && (
                            <>
                              {promotion.application_method.type ===
                              "percentage"
                                ? `${promotion.application_method.value}%`
                                : convertToLocale({
                                    amount: promotion.application_method.value,
                                    currency_code:
                                      promotion.application_method
                                        .currency_code,
                                  })}
                            </>
                          )}
                        )
                      </span>
                    </Text>
                    {!promotion.is_automatic && (
                      <button
                        className="flex items-center"
                        onClick={() => {
                          if (!promotion.code) {
                            return
                          }

                          removePromotionCode(promotion.code)
                        }}
                        data-testid="remove-discount-button"
                      >
                        <Trash size={14} />
                        <span className="sr-only">{t("remove")}</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PromotionCode

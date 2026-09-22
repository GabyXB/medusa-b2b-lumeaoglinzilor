"use client"

import {
  addToCartBulk,
  applyPromotions,
  deleteLineItem,
  emptyCart,
  updateLineItem,
} from "@/lib/data/cart"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import { ApprovalStatusType } from "@/types/approval"
import { B2BCart } from "@/types/global"
import type {
  HttpTypes,
  StoreCart,
  StoreCartLineItem,
  StoreProduct,
  StoreProductVariant,
} from "@medusajs/types"
import { toast } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useParams } from "next/navigation"
import type { PropsWithChildren } from "react"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
} from "react"

export type AddToCartEventPayload = {
  lineItems: {
    productVariant: StoreProductVariant & {
      product: StoreProduct
    }
    quantity: number
  }[]
  regionId: string
}

const CartContext = createContext<
  | {
      cart: B2BCart | null
      handleDeleteItem: (lineItem: string) => Promise<void>
      handleUpdateCartQuantity: (
        lineItem: string,
        newQuantity: number
      ) => Promise<void>
      handleEmptyCart: () => Promise<void>
      handleAddPromotionCode: (code: string) => Promise<void>
      handleRemovePromotionCode: (code: string) => Promise<void>
      isUpdatingCart: boolean
    }
  | undefined
>(undefined)

export function CartProvider({
  cart,
  children,
}: PropsWithChildren<{
  cart: B2BCart | null
}>) {
  const { countryCode } = useParams()
  const t = useTranslations("Cart")

  const [optimisticCart, setOptimisticCart] = useOptimistic<B2BCart | null>(
    cart
  )

  const [isUpdatingCart, setIsUpdatingCart] = useState(false)

  const [, startTransition] = useTransition()

  useEffect(() => {
    setIsUpdatingCart(false)
  }, [cart])

  const handleOptimisticAddToCart = useCallback(
    async (payload: AddToCartEventPayload) => {
      let prevCart = {} as B2BCart

      if (
        cart?.approvals?.some(
          (approval) => approval.status === ApprovalStatusType.PENDING
        )
      ) {
        toast.error(t("toasts.lockedForApproval"))
        return
      }

      startTransition(async () => {
        setOptimisticCart((prev) => {
          prevCart = structuredClone(prev) as B2BCart

          const items = [...(prev?.items || [])]

          const lineItems = payload.lineItems

          const newItems: StoreCartLineItem[] = [...items]

          for (const lineItem of lineItems) {
            const existingItemIndex = newItems.findIndex(
              ({ variant }) => variant?.id === lineItem.productVariant.id
            )

            if (existingItemIndex > -1) {
              const item = newItems[existingItemIndex]

              newItems[existingItemIndex] = {
                ...item,
                quantity: item.quantity + lineItem.quantity,
                total: (item.total || 0) + lineItem.quantity * item.unit_price,
                original_total:
                  (item.original_total || 0) + lineItem.quantity * item.unit_price,
              }

              continue
            }

            const calculatedPrice = lineItem.productVariant.calculated_price

            // calculated_amount reflects whatever inclusivity the price
            // itself was configured with, which may or may not include tax.
            // Use the explicit with/without-tax fields so the optimistic
            // totals already match the tax-accurate totals the server will
            // return, instead of flashing a tax-incomplete value first.
            const grossAmount =
              calculatedPrice?.calculated_amount_with_tax ??
              calculatedPrice?.calculated_amount ??
              0
            const netAmount =
              calculatedPrice?.calculated_amount_without_tax ?? grossAmount
            const unitTax = grossAmount - netAmount

            const newItem: StoreCartLineItem = {
              cart: (prev || {}) as StoreCart,
              cart_id: prev?.id || "",
              discount_tax_total: 0,
              discount_total: 0,
              id: generateOptimisticItemId(lineItem.productVariant.id),
              is_discountable: false,
              is_tax_inclusive: true,
              item_subtotal: grossAmount * lineItem.quantity,
              item_tax_total: unitTax * lineItem.quantity,
              item_total: grossAmount * lineItem.quantity,
              original_subtotal: grossAmount * lineItem.quantity,
              original_tax_total: unitTax * lineItem.quantity,
              original_total: grossAmount * lineItem.quantity,
              product: lineItem.productVariant.product || undefined,
              quantity: lineItem.quantity,
              requires_shipping: true,
              subtotal: grossAmount * lineItem.quantity,
              tax_total: unitTax * lineItem.quantity,
              title: lineItem.productVariant.title || "",
              total: grossAmount * lineItem.quantity,
              thumbnail:
                lineItem.productVariant.product?.thumbnail || undefined,
              unit_price: grossAmount,
              variant: lineItem.productVariant || undefined,
              // @ts-expect-error
              created_at: new Date().toISOString(),
            }

            newItems.push(newItem)
          }

          const newTotal = calculateCartTotal(newItems)

          return {
            ...prev,
            item_subtotal: newTotal,
            items: newItems,
          } as B2BCart
        })

        setIsUpdatingCart(true)

        await addToCartBulk({
          lineItems: payload.lineItems.map((lineItem) => ({
            variant_id: lineItem.productVariant.id,
            quantity: lineItem.quantity,
          })),
          countryCode: countryCode as string,
        })
          .catch((e) => {
            if (e.message === "Cart is pending approval") {
              toast.error(t("toasts.lockedForApproval"))
            } else {
              toast.error(t("toasts.addError"))
            }
            setOptimisticCart(prevCart)
          })
      })
    },
    [setOptimisticCart, countryCode, t]
  )

  useEffect(() => {
    addToCartEventBus.registerCartAddHandler(handleOptimisticAddToCart)
  }, [handleOptimisticAddToCart])

  const handleDeleteItem = async (lineItem: string) => {
    const item = optimisticCart?.items?.find(({ id }) => id === lineItem)

    if (!item) return

    let prevCart = {} as B2BCart

    startTransition(() => {
      setOptimisticCart((prev) => {
        if (!prev) return prev

        prevCart = structuredClone(prev) as B2BCart

        const optimisticItems = prev.items?.filter(({ id }) => id !== lineItem)

        const optimisticTotal = optimisticItems?.reduce(
          (acc, item) => acc + item.unit_price * item.quantity,
          0
        )

        return {
          ...prev,
          item_subtotal: optimisticTotal || 0,
          items: optimisticItems,
        }
      })
    })

    setIsUpdatingCart(true)

    await deleteLineItem(lineItem)
      .then(() => toast.success(t("toasts.removed")))
      .catch((e) => {
        toast.error(t("toasts.removeError"))
        setOptimisticCart(prevCart)
      })
  }

  const handleUpdateCartQuantity = async (
    lineItem: string,
    quantity: number
  ) => {
    const item = optimisticCart?.items?.find(({ id }) => id === lineItem)

    if (!item) return

    let prevCart = {} as B2BCart

    startTransition(() => {
      setOptimisticCart((prev) => {
        if (!prev) return prev

        prevCart = structuredClone(prev) as B2BCart

        const optimisticItems = prev.items?.reduce(
          (acc: StoreCartLineItem[], item) => {
            if (item.id === lineItem) {
              const newQuantity = quantity === 0 ? 0 : quantity
              const total = item.unit_price * newQuantity

              return [
                ...acc,
                {
                  ...item,
                  quantity: newQuantity,
                  total,
                  original_total: total,
                },
              ]
            }
            return [...acc, item]
          },
          []
        )

        const optimisticTotal = optimisticItems?.reduce(
          (acc, item) => acc + item.unit_price * item.quantity,
          0
        )

        return {
          ...prev,
          item_subtotal: optimisticTotal || 0,
          items: optimisticItems,
        }
      })
    })

    if (!isOptimisticItemId(lineItem)) {
      setIsUpdatingCart(true)
      await updateLineItem({
        lineId: lineItem,
        data: { quantity },
      }).catch((e) => {
        toast.error(t("toasts.updateQuantityError"))
        setOptimisticCart(prevCart)
      })
    }
  }

  const handleEmptyCart = async () => {
    let prevCart = {} as B2BCart

    startTransition(() => {
      setOptimisticCart((prev) => {
        prevCart = structuredClone(prev) as B2BCart
        return null
      })
    })

    setIsUpdatingCart(true)

    await emptyCart()
      .then(() => toast.success(t("toasts.emptied")))
      .catch((e) => {
        toast.error(t("toasts.emptyError"))
        setOptimisticCart(prevCart)
      })
  }

  const handleAddPromotionCode = async (code: string) => {
    const existingCodes = (optimisticCart?.promotions || [])
      .filter((promotion) => promotion?.code !== undefined)
      .map((promotion) => promotion.code!)

    if (existingCodes.includes(code)) return

    let prevCart = {} as B2BCart

    startTransition(() => {
      setOptimisticCart((prev) => {
        if (!prev) return prev

        prevCart = structuredClone(prev) as B2BCart

        const optimisticPromotion = {
          id: generateOptimisticPromotionId(code),
          code,
          is_automatic: false,
        } as unknown as HttpTypes.StorePromotion

        return {
          ...prev,
          promotions: [...(prev.promotions || []), optimisticPromotion],
        }
      })
    })

    setIsUpdatingCart(true)

    await applyPromotions([...existingCodes, code])
      .then(() => toast.success(t("toasts.promoAdded")))
      .catch((e) => {
        toast.error(e.message || t("toasts.promoAddError"))
        setOptimisticCart(prevCart)
        setIsUpdatingCart(false)
      })
  }

  const handleRemovePromotionCode = async (code: string) => {
    const remainingCodes = (optimisticCart?.promotions || [])
      .filter((promotion) => promotion?.code !== undefined && promotion.code !== code)
      .map((promotion) => promotion.code!)

    let prevCart = {} as B2BCart

    startTransition(() => {
      setOptimisticCart((prev) => {
        if (!prev) return prev

        prevCart = structuredClone(prev) as B2BCart

        return {
          ...prev,
          promotions: (prev.promotions || []).filter(
            (promotion) => promotion?.code !== code
          ),
        }
      })
    })

    setIsUpdatingCart(true)

    await applyPromotions(remainingCodes)
      .then(() => toast.success(t("toasts.promoRemoved")))
      .catch((e) => {
        toast.error(e.message || t("toasts.promoRemoveError"))
        setOptimisticCart(prevCart)
        setIsUpdatingCart(false)
      })
  }

  const sortedItems = useMemo(() => {
    return optimisticCart?.items?.sort((a, b) => {
      return (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
    })
  }, [optimisticCart])

  return (
    <CartContext.Provider
      value={{
        cart: { ...optimisticCart, items: sortedItems } as B2BCart,
        handleDeleteItem,
        handleUpdateCartQuantity,
        handleEmptyCart,
        handleAddPromotionCode,
        handleRemovePromotionCode,
        isUpdatingCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}

// Same as useCart, but returns undefined instead of throwing when rendered
// outside a CartProvider (e.g. checkout, which fetches its own cart prop
// server-side and doesn't mount CartProvider).
export const useOptionalCart = () => useContext(CartContext)

const OPTIMISTIC_ITEM_ID_PREFIX = "__optimistic__"

function generateOptimisticItemId(variantId: string) {
  return `${OPTIMISTIC_ITEM_ID_PREFIX}-${variantId}`
}

export function isOptimisticItemId(id: string) {
  return id.startsWith(OPTIMISTIC_ITEM_ID_PREFIX)
}

function generateOptimisticPromotionId(code: string) {
  return `${OPTIMISTIC_ITEM_ID_PREFIX}-promotion-${code}`
}

function calculateCartTotal(cartItems: StoreCartLineItem[]) {
  return (
    cartItems.reduce((acc, item) => acc + item.unit_price * item.quantity, 0) ||
    0
  )
}

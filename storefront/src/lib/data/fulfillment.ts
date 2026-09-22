"use server"

import { sdk } from "@/lib/config"
import { getAuthHeaders, getCacheOptions } from "@/lib/data/cookies"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import { HttpTypes } from "@medusajs/types"

export const listCartShippingMethods = async (cartId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("fulfillment")),
  }

  return sdk.client
    .fetch<HttpTypes.StoreShippingOptionListResponse>(
      `/store/shipping-options`,
      {
        method: "GET",
        query: { cart_id: cartId },
        headers,
        next,
      }
    )
    .then(({ shipping_options }) => shipping_options)
    .then((shippingOptions) =>
      shippingOptions
        ? resolveCalculatedShippingOptionPrices(shippingOptions, cartId)
        : shippingOptions
    )
    .catch(() => {
      return null
    })
}

/**
 * `GET /store/shipping-options` doesn't compute the price of "calculated"
 * (price_type) options - only flat rate ones. Calculated options (e.g. the
 * Colete Online courier option) need an explicit call per option to
 * `POST /store/shipping-options/:id/calculate`, otherwise the storefront
 * shows the price as NaN even though selecting the option works fine.
 *
 * When the courier can't price a given address (route not serviced, address
 * not resolvable, weight out of range...), `/calculate` errors. We surface
 * that as `amount: null` so the delivery step can render the option as
 * disabled ("unavailable for this address") instead of showing a NaN price
 * and letting the customer pick an option that then 500s on selection.
 */
const resolveCalculatedShippingOptionPrices = async (
  shippingOptions: HttpTypes.StoreCartShippingOption[],
  cartId: string
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return Promise.all(
    shippingOptions.map(async (option) => {
      if (option.price_type !== "calculated" || option.amount != null) {
        return option
      }

      return sdk.client
        .fetch<{ shipping_option: HttpTypes.StoreCartShippingOption }>(
          `/store/shipping-options/${option.id}/calculate`,
          {
            method: "POST",
            body: { cart_id: cartId, data: option.data ?? {} },
            headers,
          }
        )
        .then(({ shipping_option }) => shipping_option)
        .catch(
          () =>
            ({
              ...option,
              amount: null,
            }) as unknown as HttpTypes.StoreCartShippingOption
        )
    })
  )
}

export const listCartFreeShippingPrices = async (
  cartId: string
): Promise<StoreFreeShippingPrice[]> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("freeShipping")),
  }

  return sdk.client
    .fetch<{
      prices: StoreFreeShippingPrice[]
    }>(`/store/free-shipping/prices`, {
      method: "GET",
      query: { cart_id: cartId },
      headers,
      next,
    })
    .then((data) => data.prices)
}

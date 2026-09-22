"use server"

import { sdk } from "@/lib/config"
import { getAuthHeaders, getCacheOptions } from "@/lib/data/cookies"
import medusaError from "@/lib/util/medusa-error"
import { HttpTypes } from "@medusajs/types"

export const retrieveOrder = async (id: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("orders")),
  }

  return sdk.client
    .fetch<HttpTypes.StoreOrderResponse>(`/store/orders/${id}`, {
      method: "GET",
      query: {
        fields:
          "*payment_collections.payments,*items,+items.metadata,*items.variant,*items.product",
      },
      headers,
      next,
    })
    .then(({ order }) => order)
    .catch((err) => medusaError(err))
}

export type OrderShippingInfo = {
  invoice: {
    formatted_number: string
    issued_at: string
    pdf_url: string
  } | null
  awb: {
    number: string
    courier: string | null
    tracking_url: string | null
    status: "pending" | "in_transit" | "problem" | "delivered" | null
    delivered_at: string | null
    history: { date: string; code: number | null; text: string; details: string }[]
  } | null
}

// Invoice PDF + AWB for one of the customer's own orders. Returns null on any
// error (not logged in, no invoice/AWB yet) so callers can render nothing.
export const getOrderShippingInfo = async (
  id: string
): Promise<OrderShippingInfo | null> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("orders")),
  }

  return sdk.client
    .fetch<OrderShippingInfo>(`/store/orders/${id}/shipping-info`, {
      method: "GET",
      headers,
      next,
    })
    .catch(() => null)
}

export const listOrders = async (
  limit: number = 10,
  offset: number = 0,
  filters?: Record<string, any>
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("orders")),
  }

  return sdk.client
    .fetch<HttpTypes.StoreOrderListResponse>(`/store/orders`, {
      method: "GET",
      query: {
        limit,
        offset,
        order: "-created_at",
        fields:
          "*items,+items.metadata,*items.variant,*items.product,*customer",
        ...filters,
      },
      headers,
      next,
    })
    .then(({ orders }) => orders)
    .catch((err) => medusaError(err))
}

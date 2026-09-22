import { HttpTypes } from "@medusajs/framework/types";
import { FetchError } from "@medusajs/js-sdk";
import { QueryKey, useQuery, UseQueryOptions } from "@tanstack/react-query";
import { sdk } from "../../lib/client";
import { queryKeysFactory } from "../../lib/query-key-factory";

export const salesChannelQueryKey = queryKeysFactory("sales_channels");

type SalesChannelsResponse = {
  sales_channels: HttpTypes.AdminSalesChannel[];
};

export const useSalesChannels = (
  options?: Omit<
    UseQueryOptions<
      SalesChannelsResponse,
      FetchError,
      SalesChannelsResponse,
      QueryKey
    >,
    "queryFn" | "queryKey"
  >
) => {
  const { data, ...rest } = useQuery({
    queryFn: () => sdk.admin.salesChannel.list(),
    queryKey: salesChannelQueryKey.list(),
    ...options,
  });

  return { ...data, ...rest };
};

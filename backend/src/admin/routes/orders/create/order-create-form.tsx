import { HttpTypes } from "@medusajs/framework/types";
import { Button, Heading, Input, Select, Text, toast } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  RouteFocusModal,
  useRouteModal,
} from "../../../components/common/modals/route-focus-modal";
import { useCustomers, useRegions, useSalesChannels } from "../../../hooks/api";
import { sdk } from "../../../lib/client";

type CartLine = {
  variant_id: string;
  title: string | null;
  product_title: string | null;
  sku: string | null;
  quantity: number;
  unit_price?: number;
};

type CustomerOption = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

// This store only ships domestically via Colete Online - every order created
// here gets a fixed, correctly-cased "ro" country_code so it never runs into
// the native Medusa "Edit shipping address" trap (that form's country field
// is permanently disabled and any update whose country_code doesn't match
// exactly what's already on the order is rejected with "Country code cannot
// be changed" - see @medusajs/core-flows updateOrderValidationStep).
const SHIPPING_COUNTRY_CODE = "ro";
const COLETE_ONLINE_PROVIDER_ID = "colete-online_colete-online";

type AddressForm = {
  first_name: string;
  last_name: string;
  phone: string;
  company: string;
  address_1: string;
  address_2: string;
  city: string;
  province: string;
  postal_code: string;
};

const emptyAddress: AddressForm = {
  first_name: "",
  last_name: "",
  phone: "",
  company: "",
  address_1: "",
  address_2: "",
  city: "",
  province: "",
  postal_code: "",
};

const customerDisplayName = (customer: CustomerOption) => {
  const name = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ");
  return name || customer.email;
};

const useCustomerAddress = (customerId: string | undefined) => {
  return useQuery({
    queryKey: ["order-create-customer-address", customerId],
    queryFn: async () => {
      const { addresses } = await sdk.admin.customer.listAddresses(
        customerId!
      );
      return (
        addresses.find((a) => a.is_default_shipping) ??
        addresses[0] ??
        null
      );
    },
    enabled: !!customerId,
  });
};

const useColeteOnlineShippingOptions = () => {
  return useQuery({
    queryKey: ["order-create-colete-online-shipping-options"],
    queryFn: async () => {
      const { shipping_options } = await sdk.admin.shippingOption.list({
        fields: "id,name,provider_id",
        limit: 100,
      });
      return shipping_options.filter(
        (o: any) => o.provider_id === COLETE_ONLINE_PROVIDER_ID
      );
    },
  });
};

const useVariantSearch = (search: string) => {
  return useQuery({
    queryKey: ["order-create-variant-search", search],
    queryFn: () =>
      sdk.admin.productVariant.list({
        q: search,
        limit: 5,
        fields: "id,title,sku,product.title",
      }),
    enabled: !!search,
  });
};

export const OrderCreateForm = () => {
  const { handleSuccess } = useRouteModal();

  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerOption | null>(null);
  const [regionId, setRegionId] = useState("");
  const [salesChannelId, setSalesChannelId] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [address, setAddress] = useState<AddressForm>(emptyAddress);
  const [shippingOptionId, setShippingOptionId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { customers: customerResults, isPending: isSearchingCustomers } =
    useCustomers(
      { q: customerSearch, limit: 5, fields: "id,email,first_name,last_name" },
      { enabled: !!customerSearch }
    );

  const { regions } = useRegions();
  const { sales_channels: salesChannels } = useSalesChannels();
  const { data: variantResults, isPending: isSearchingItems } =
    useVariantSearch(itemSearch);
  const { data: customerAddress, isPending: isLoadingAddress } =
    useCustomerAddress(selectedCustomer?.id);
  const { data: coleteOnlineOptions, isPending: isLoadingShippingOptions } =
    useColeteOnlineShippingOptions();

  useEffect(() => {
    if (!regionId && regions?.length === 1) {
      setRegionId(regions[0].id);
    }
  }, [regions, regionId]);

  useEffect(() => {
    if (!salesChannelId && salesChannels?.length === 1) {
      setSalesChannelId(salesChannels[0].id);
    }
  }, [salesChannels, salesChannelId]);

  // Pre-fill from the customer's saved address as a starting point - admin
  // can freely edit or overwrite every field before submit, and a customer
  // with no saved address just gets an empty, fully editable form.
  useEffect(() => {
    if (!selectedCustomer) {
      setAddress(emptyAddress);
      return;
    }
    if (isLoadingAddress) return;
    setAddress({
      first_name: customerAddress?.first_name ?? "",
      last_name: customerAddress?.last_name ?? "",
      phone: customerAddress?.phone ?? "",
      company: customerAddress?.company ?? "",
      address_1: customerAddress?.address_1 ?? "",
      address_2: customerAddress?.address_2 ?? "",
      city: customerAddress?.city ?? "",
      province: customerAddress?.province ?? "",
      postal_code: customerAddress?.postal_code ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCustomer?.id, isLoadingAddress]);

  useEffect(() => {
    if (!shippingOptionId && coleteOnlineOptions?.length) {
      setShippingOptionId(coleteOnlineOptions[0].id);
    }
  }, [coleteOnlineOptions, shippingOptionId]);

  const updateAddress = (field: keyof AddressForm, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const addItem = (variant: HttpTypes.AdminProductVariant) => {
    setCart((prev) => {
      const existing = prev.find((line) => line.variant_id === variant.id);
      if (existing) {
        return prev.map((line) =>
          line.variant_id === variant.id
            ? { ...line, quantity: line.quantity + 1 }
            : line
        );
      }
      return [
        ...prev,
        {
          variant_id: variant.id,
          title: variant.title,
          product_title: (variant as any).product?.title ?? null,
          sku: variant.sku ?? null,
          quantity: 1,
        },
      ];
    });
    setItemSearch("");
  };

  const removeItem = (variantId: string) => {
    setCart((prev) => prev.filter((line) => line.variant_id !== variantId));
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    setCart((prev) =>
      prev.map((line) =>
        line.variant_id === variantId ? { ...line, quantity } : line
      )
    );
  };

  const updatePrice = (variantId: string, value: string) => {
    setCart((prev) =>
      prev.map((line) => {
        if (line.variant_id !== variantId) return line;
        if (value === "") {
          const { unit_price, ...rest } = line;
          return rest;
        }
        return { ...line, unit_price: Number(value) };
      })
    );
  };

  const handleSubmit = async () => {
    if (!selectedCustomer) {
      toast.error("Selectează un client.");
      return;
    }
    if (!regionId) {
      toast.error("Selectează o regiune.");
      return;
    }
    if (cart.length === 0) {
      toast.error("Adaugă cel puțin un produs.");
      return;
    }
    if (
      !address.address_1.trim() ||
      !address.city.trim() ||
      !address.postal_code.trim()
    ) {
      toast.error("Completează adresa de livrare (stradă, oraș, cod poștal).");
      return;
    }
    if (!shippingOptionId) {
      toast.error("Selectează un curier pentru livrare.");
      return;
    }

    setIsSubmitting(true);
    let createdDraftOrderId: string | undefined;
    try {
      const shippingAddress = {
        first_name: address.first_name,
        last_name: address.last_name,
        phone: address.phone,
        company: address.company,
        address_1: address.address_1,
        address_2: address.address_2,
        city: address.city,
        country_code: SHIPPING_COUNTRY_CODE,
        province: address.province,
        postal_code: address.postal_code,
      };

      const { draft_order } = await sdk.admin.draftOrder.create({
        customer_id: selectedCustomer.id,
        region_id: regionId,
        sales_channel_id: salesChannelId || undefined,
        shipping_address: shippingAddress,
        items: cart.map((line) => ({
          variant_id: line.variant_id,
          quantity: line.quantity,
          ...(line.unit_price !== undefined
            ? { unit_price: line.unit_price }
            : {}),
        })),
        shipping_methods: [{ shipping_option_id: shippingOptionId }],
      });
      createdDraftOrderId = draft_order.id;

      const { order } = await sdk.admin.draftOrder.convertToOrder(
        draft_order.id
      );

      toast.success("Comanda a fost creată.");
      handleSuccess(`/orders/${order.id}`);
    } catch (e: any) {
      // The draft order is only an intermediate step for this flow (we always
      // convert it immediately) — if conversion fails (e.g. insufficient
      // stock), delete the orphaned draft instead of leaving it behind, so a
      // retry after fixing the issue doesn't pile up duplicate drafts.
      if (createdDraftOrderId) {
        try {
          await sdk.admin.draftOrder.delete(createdDraftOrderId);
        } catch {
          // ignore cleanup failure
        }
      }
      const message = e?.message?.includes("does not have the required inventory")
        ? "Unul dintre produse nu are stoc suficient în locația implicită."
        : e?.message ?? "A apărut o eroare la crearea comenzii.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex size-full justify-center overflow-y-auto">
        <div className="mt-16 w-[720px] max-w-[100%] px-4 pb-16 md:p-0">
          <Heading level="h1">Comandă nouă</Heading>
          <Text size="small" className="text-ui-fg-subtle mt-1">
            Creează manual o comandă pentru un client existent (ex: comandă
            telefonică). Comanda este creată direct, fără etapă de ofertă.
          </Text>

          {/* Customer */}
          <div className="mt-8 flex flex-col gap-y-2">
            <Text size="small" weight="plus">
              Client
            </Text>
            {selectedCustomer ? (
              <div className="bg-ui-bg-field flex items-center justify-between rounded-md border px-3 py-2">
                <Text size="small">{customerDisplayName(selectedCustomer)}</Text>
                <Button
                  variant="transparent"
                  size="small"
                  onClick={() => setSelectedCustomer(null)}
                >
                  Schimbă
                </Button>
              </div>
            ) : null}
            {selectedCustomer && !isLoadingAddress && !customerAddress && (
              <Text size="xsmall" className="text-ui-fg-subtle">
                Acest client nu are nicio adresă salvată — completează adresa
                de livrare mai jos.
              </Text>
            )}
            {!selectedCustomer && (
              <div className="relative">
                <Input
                  placeholder="Caută client după nume, email sau telefon..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
                {customerSearch && (
                  <div className="bg-ui-bg-base shadow-elevation-flyout absolute z-10 mt-1 w-full rounded-md border">
                    {isSearchingCustomers && (
                      <div className="px-3 py-2">
                        <Text size="small" className="text-ui-fg-subtle">
                          Se caută...
                        </Text>
                      </div>
                    )}
                    {!isSearchingCustomers &&
                      (customerResults?.length ?? 0) === 0 && (
                        <div className="px-3 py-2">
                          <Text size="small" className="text-ui-fg-subtle">
                            Niciun rezultat.
                          </Text>
                        </div>
                      )}
                    {(customerResults ?? []).map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        className="hover:bg-ui-bg-base-hover flex w-full flex-col items-start px-3 py-2 text-left"
                        onClick={() => {
                          setSelectedCustomer(customer as CustomerOption);
                          setCustomerSearch("");
                        }}
                      >
                        <Text size="small" weight="plus">
                          {customerDisplayName(customer as CustomerOption)}
                        </Text>
                        <Text size="xsmall" className="text-ui-fg-subtle">
                          {customer.email}
                        </Text>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Shipping address */}
          {selectedCustomer && (
            <div className="mt-8 flex flex-col gap-y-2">
              <Text size="small" weight="plus">
                Adresă de livrare
              </Text>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Prenume"
                  value={address.first_name}
                  onChange={(e) => updateAddress("first_name", e.target.value)}
                />
                <Input
                  placeholder="Nume"
                  value={address.last_name}
                  onChange={(e) => updateAddress("last_name", e.target.value)}
                />
                <Input
                  placeholder="Telefon"
                  value={address.phone}
                  onChange={(e) => updateAddress("phone", e.target.value)}
                />
                <Input
                  placeholder="Companie (opțional)"
                  value={address.company}
                  onChange={(e) => updateAddress("company", e.target.value)}
                />
                <Input
                  placeholder="Adresă (stradă, număr)"
                  className="col-span-2"
                  value={address.address_1}
                  onChange={(e) => updateAddress("address_1", e.target.value)}
                />
                <Input
                  placeholder="Bl./Sc./Et./Ap. (opțional)"
                  className="col-span-2"
                  value={address.address_2}
                  onChange={(e) => updateAddress("address_2", e.target.value)}
                />
                <Input
                  placeholder="Oraș"
                  value={address.city}
                  onChange={(e) => updateAddress("city", e.target.value)}
                />
                <Input
                  placeholder="Județ"
                  value={address.province}
                  onChange={(e) => updateAddress("province", e.target.value)}
                />
                <Input
                  placeholder="Cod poștal"
                  value={address.postal_code}
                  onChange={(e) => updateAddress("postal_code", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Courier */}
          {selectedCustomer && (
            <div className="mt-6 flex flex-col gap-y-2">
              <Text size="small" weight="plus">
                Curier livrare (Colete Online)
              </Text>
              <Select value={shippingOptionId} onValueChange={setShippingOptionId}>
                <Select.Trigger>
                  <Select.Value
                    placeholder={
                      isLoadingShippingOptions
                        ? "Se încarcă..."
                        : "Selectează curierul"
                    }
                  />
                </Select.Trigger>
                <Select.Content>
                  {(coleteOnlineOptions ?? []).map((option: any) => (
                    <Select.Item key={option.id} value={option.id}>
                      {option.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
              {!isLoadingShippingOptions &&
                (coleteOnlineOptions?.length ?? 0) === 0 && (
                  <Text size="xsmall" className="text-ui-fg-subtle">
                    Nicio opțiune de livrare Colete Online găsită — rulează
                    scriptul de setup înainte de a crea comanda.
                  </Text>
                )}
            </div>
          )}

          {/* Region / sales channel */}
          {regions && regions.length > 1 && (
            <div className="mt-6 flex flex-col gap-y-2">
              <Text size="small" weight="plus">
                Regiune
              </Text>
              <Select value={regionId} onValueChange={setRegionId}>
                <Select.Trigger>
                  <Select.Value placeholder="Selectează regiunea" />
                </Select.Trigger>
                <Select.Content>
                  {regions.map((region) => (
                    <Select.Item key={region.id} value={region.id}>
                      {region.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          )}

          {salesChannels && salesChannels.length > 1 && (
            <div className="mt-6 flex flex-col gap-y-2">
              <Text size="small" weight="plus">
                Canal de vânzare
              </Text>
              <Select value={salesChannelId} onValueChange={setSalesChannelId}>
                <Select.Trigger>
                  <Select.Value placeholder="Selectează canalul de vânzare" />
                </Select.Trigger>
                <Select.Content>
                  {salesChannels.map((sc) => (
                    <Select.Item key={sc.id} value={sc.id}>
                      {sc.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          )}

          {/* Items */}
          <div className="mt-8 flex flex-col gap-y-2">
            <Text size="small" weight="plus">
              Produse
            </Text>
            <div className="relative">
              <Input
                placeholder="Caută produs după nume sau SKU..."
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
              />
              {itemSearch && (
                <div className="bg-ui-bg-base shadow-elevation-flyout absolute z-10 mt-1 w-full rounded-md border">
                  {isSearchingItems && (
                    <div className="px-3 py-2">
                      <Text size="small" className="text-ui-fg-subtle">
                        Se caută...
                      </Text>
                    </div>
                  )}
                  {!isSearchingItems &&
                    (variantResults?.variants?.length ?? 0) === 0 && (
                      <div className="px-3 py-2">
                        <Text size="small" className="text-ui-fg-subtle">
                          Niciun rezultat.
                        </Text>
                      </div>
                    )}
                  {(variantResults?.variants ?? []).map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      className="hover:bg-ui-bg-base-hover flex w-full flex-col items-start px-3 py-2 text-left"
                      onClick={() => addItem(variant)}
                    >
                      <Text size="small" weight="plus">
                        {(variant as any).product?.title} — {variant.title}
                      </Text>
                      {variant.sku && (
                        <Text size="xsmall" className="text-ui-fg-subtle">
                          {variant.sku}
                        </Text>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {cart.length === 0 && (
              <Text size="small" className="text-ui-fg-subtle mt-2">
                Niciun produs adăugat încă.
              </Text>
            )}

            {cart.map((line) => (
              <div
                key={line.variant_id}
                className="bg-ui-bg-subtle mt-2 flex items-center justify-between gap-x-3 rounded-lg p-3"
              >
                <div className="flex flex-col">
                  <Text size="small" weight="plus">
                    {line.product_title
                      ? `${line.product_title} — ${line.title}`
                      : line.title}
                  </Text>
                  {line.sku && (
                    <Text size="xsmall" className="text-ui-fg-subtle">
                      {line.sku}
                    </Text>
                  )}
                </div>
                <div className="flex items-center gap-x-2">
                  <Input
                    type="number"
                    min={1}
                    className="w-[70px]"
                    value={line.quantity}
                    onChange={(e) =>
                      updateQuantity(
                        line.variant_id,
                        Math.max(1, Number(e.target.value) || 1)
                      )
                    }
                  />
                  <Input
                    type="number"
                    min={0}
                    placeholder="preț auto"
                    className="w-[110px]"
                    value={line.unit_price ?? ""}
                    onChange={(e) =>
                      updatePrice(line.variant_id, e.target.value)
                    }
                  />
                  <Button
                    variant="transparent"
                    size="small"
                    onClick={() => removeItem(line.variant_id)}
                  >
                    Șterge
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex w-full items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button type="button" variant="secondary" size="small">
              Anulează
            </Button>
          </RouteFocusModal.Close>
          <Button
            type="button"
            variant="primary"
            size="small"
            isLoading={isSubmitting}
            onClick={handleSubmit}
          >
            Creează comanda
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </>
  );
};

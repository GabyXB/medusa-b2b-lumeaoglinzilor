import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { Container, Heading, Table } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { QueryCompany } from "../../types";
import { sdk } from "../lib/client";

const useCustomerCompany = (customerId: string) => {
  return useQuery({
    queryKey: ["customer-company", customerId],
    queryFn: () =>
      sdk.client.fetch<{ company: QueryCompany | null }>(
        `/admin/customers/${customerId}/company`,
        { method: "GET" }
      ),
  });
};

const CustomerCompanyWidget = ({
  data: customer,
}: DetailWidgetProps<HttpTypes.AdminCustomer>) => {
  const { data, isPending } = useCustomerCompany(customer.id);
  const company = data?.company;

  if (isPending || !company) {
    return null;
  }

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Heading level="h2">Companie (Persoană Juridică)</Heading>
      </div>
      <Table>
        <Table.Body>
          <Table.Row>
            <Table.Cell className="font-medium font-sans txt-compact-small max-w-fit">
              Nume
            </Table.Cell>
            <Table.Cell>{company.name}</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="font-medium font-sans txt-compact-small">
              CUI
            </Table.Cell>
            <Table.Cell>{company.vat_number || "-"}</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="font-medium font-sans txt-compact-small">
              Nr. Reg. Com.
            </Table.Cell>
            <Table.Cell>{company.registration_number || "-"}</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="font-medium font-sans txt-compact-small">
              Adresă
            </Table.Cell>
            <Table.Cell>{company.address || "-"}</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="font-medium font-sans txt-compact-small">
              Oraș
            </Table.Cell>
            <Table.Cell>{company.city || "-"}</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="font-medium font-sans txt-compact-small">
              Monedă
            </Table.Cell>
            <Table.Cell>{company.currency_code?.toUpperCase() || "-"}</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "customer.details.after",
});

export default CustomerCompanyWidget;

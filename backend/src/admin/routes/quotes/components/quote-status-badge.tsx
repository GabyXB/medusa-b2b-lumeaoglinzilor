import { StatusBadge } from "@medusajs/ui";

const StatusTitles: Record<string, string> = {
  accepted: "Acceptată",
  customer_rejected: "Respinsă de client",
  merchant_rejected: "Respinsă de comerciant",
  pending_merchant: "În așteptarea comerciantului",
  pending_customer: "În așteptarea clientului",
};

const StatusColors: Record<string, "green" | "orange" | "red" | "blue"> = {
  accepted: "green",
  customer_rejected: "orange",
  merchant_rejected: "red",
  pending_merchant: "blue",
  pending_customer: "blue",
};

export default function QuoteStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge color={StatusColors[status]}>
      {StatusTitles[status]}
    </StatusBadge>
  );
}

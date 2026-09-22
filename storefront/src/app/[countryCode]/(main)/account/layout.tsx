import { getVerificationStatus, retrieveCustomer } from "@/lib/data/customer"
import VerifyEmailPending from "@/modules/account/components/verify-email-pending"

export default async function AccountPageLayout({
  dashboard,
  login,
}: {
  dashboard?: React.ReactNode
  login?: React.ReactNode
}) {
  const customer = await retrieveCustomer().catch(() => null)

  if (customer) {
    const verified = await getVerificationStatus()

    if (!verified) {
      return <VerifyEmailPending email={customer.email} />
    }
  }

  return <>{customer ? dashboard : login}</>
}

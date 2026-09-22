import { listApprovals } from "@/lib/data/approvals"
import AccountNav from "@/modules/account/components/account-nav"
import IdentityHeader from "@/modules/account/components/identity-header"
import { B2BCustomer } from "@/types"
import { ApprovalStatusType, ApprovalType } from "@/types/approval"
import React from "react"

interface AccountLayoutProps {
  customer: B2BCustomer | null
  children: React.ReactNode
}

const AccountLayout: React.FC<AccountLayoutProps> = async ({
  customer,
  children,
}) => {
  let numPendingApprovals = 0

  if (customer?.employee?.company_id) {
    const { carts_with_approvals } = await listApprovals({
      type: ApprovalType.ADMIN,
      status: ApprovalStatusType.PENDING,
    })

    numPendingApprovals = carts_with_approvals?.length || 0
  }

  return (
    <div
      className="flex-1 small:py-12 bg-lamp-bg"
      data-testid="account-page"
    >
      <div className="flex-1 content-container h-full max-w-7xl mx-auto flex flex-col gap-y-6 py-12">
        {customer && <IdentityHeader customer={customer} />}
        <div className="grid grid-cols-1 small:grid-cols-[240px_1fr] gap-x-8">
          <div>
            {customer && (
              <AccountNav
                customer={customer}
                numPendingApprovals={numPendingApprovals}
              />
            )}
          </div>
          <div className="flex-1">{children}</div>
        </div>
      </div>
    </div>
  )
}

export default AccountLayout

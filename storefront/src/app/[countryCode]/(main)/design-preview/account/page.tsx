import { Metadata } from "next"
import AccountVariants from "./variants"

// Temporary review page — NOT linked from navigation. Delete this whole
// `design-preview` route once a variant is picked and built for real.
export const metadata: Metadata = {
  title: "Cont — variante (preview)",
  robots: { index: false, follow: false },
}

export default function AccountDesignPreview() {
  return <AccountVariants />
}

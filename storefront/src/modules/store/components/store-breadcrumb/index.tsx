import { useTranslations } from "next-intl"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"

const StoreBreadcrumbItem = ({
  title,
  handle,
}: {
  title: string
  handle?: string
}) => {
  return (
    <li className="text-lamp-muted">
      <LocalizedClientLink
        className="hover:text-lamp-ink"
        href={handle ? `${handle}` : "/store"}
      >
        {title}
      </LocalizedClientLink>
    </li>
  )
}

const StoreBreadcrumb = () => {
  const t = useTranslations("Store")

  return (
    <ul className="flex items-center gap-x-3 text-sm">
      <StoreBreadcrumbItem title={t("breadcrumbProducts")} key="base" />
      <span className="text-lamp-muted">{">"}</span>
      <StoreBreadcrumbItem title={t("breadcrumbAllProducts")} handle="/store" />
    </ul>
  )
}

export default StoreBreadcrumb

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import { getTranslations } from "next-intl/server"

const CollectionBreadcrumbItem = ({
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
        href={handle ? `/collections/${handle}` : "/store"}
      >
        {title}
      </LocalizedClientLink>
    </li>
  )
}

const CollectionBreadcrumb = async ({
  collection,
}: {
  collection: HttpTypes.StoreCollection
}) => {
  const t = await getTranslations("CategoryPage")

  return (
    <ul className="flex items-center gap-x-3 text-sm">
      <CollectionBreadcrumbItem title={t("breadcrumbBase")} key="base" />
      <span className="text-lamp-muted">{">"}</span>
      <CollectionBreadcrumbItem
        title={collection.title}
        handle={collection.handle}
        key={collection.id}
      />
    </ul>
  )
}

export default CollectionBreadcrumb

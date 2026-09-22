import InteractiveLink from "@/modules/common/components/interactive-link"
import { Heading, Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"

const EmptyCartMessage = () => {
  const t = useTranslations("EmptyCart")

  return (
    <div
      className="py-32 px-2 flex flex-col justify-center items-start"
      data-testid="empty-cart-message"
    >
      <Heading
        level="h1"
        className="font-display text-3xl tracking-wide text-lamp-ink"
      >
        {t("heading")}
      </Heading>
      <Text className="text-base mt-3 mb-6 max-w-[32rem] text-lamp-muted">
        {t("description")}
      </Text>
      <div>
        <InteractiveLink href="/store">{t("explore")}</InteractiveLink>
      </div>
    </div>
  )
}

export default EmptyCartMessage

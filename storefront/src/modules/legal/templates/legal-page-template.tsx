import Markdown from "react-markdown"
import { getLocale, getTranslations } from "next-intl/server"
import { LegalPage } from "@/lib/data/legal"

const LegalPageTemplate = async ({ page }: { page: LegalPage }) => {
  const locale = await getLocale()
  const t = await getTranslations("Legal")

  const isRo = locale === "ro"
  const content = isRo ? page.content_ro : page.content_en
  const fallback = isRo ? page.content_en : page.content_ro
  const body = content?.trim() ? content : fallback

  const updated = new Date(page.updated_at).toLocaleDateString(
    isRo ? "ro-RO" : "en-GB"
  )

  return (
    <div className="content-container py-12">
      <div className="max-w-3xl mx-auto">
        <p className="txt-compact-small text-ui-fg-muted mb-8">
          {t("lastUpdated", { date: updated })}
        </p>
        <div
          className="
            text-ui-fg-subtle text-base-regular
            [&_h1]:text-2xl [&_h1]:font-medium [&_h1]:text-ui-fg-base [&_h1]:mb-6
            [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-ui-fg-base [&_h2]:mt-8 [&_h2]:mb-3
            [&_h3]:text-base [&_h3]:font-medium [&_h3]:text-ui-fg-base [&_h3]:mt-6 [&_h3]:mb-2
            [&_p]:mb-4 [&_p]:leading-relaxed
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-1
            [&_a]:text-ui-fg-interactive [&_a]:underline
            [&_strong]:text-ui-fg-base [&_strong]:font-medium
            [&_table]:w-full [&_table]:my-4 [&_table]:text-sm
            [&_th]:text-left [&_th]:font-medium [&_th]:text-ui-fg-base [&_th]:border-b [&_th]:border-ui-border-base [&_th]:py-2 [&_th]:pr-4
            [&_td]:align-top [&_td]:border-b [&_td]:border-ui-border-base [&_td]:py-2 [&_td]:pr-4
            [&_em]:italic
          "
        >
          <Markdown>{body}</Markdown>
        </div>
      </div>
    </div>
  )
}

export default LegalPageTemplate

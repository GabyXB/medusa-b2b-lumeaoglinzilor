import { getBaseURL } from "@/lib/util/env"
import { STORE_NAME } from "@/lib/site-config"
import { jsonLdScript } from "@/lib/util/json-ld"
import { pageSocial } from "@/lib/util/metadata"
import {
  CONSENT_COOKIE,
  parseConsent,
} from "@/lib/util/cookie-consent"
import {
  CookieBanner,
  CookieConsentProvider,
} from "@/modules/common/components/cookie-consent"
import { Toaster } from "@medusajs/ui"
import { GeistSans } from "geist/font/sans"
import { Metadata } from "next"
import { cookies } from "next/headers"
import { Marcellus } from "next/font/google"
import { NextIntlClientProvider } from "next-intl"
import { getLocale } from "next-intl/server"
import "@/styles/globals.css"

// Display face for the "Vitrina" world — engraved shopfront / gold-leaf window
// lettering. Body + UI stay on Geist (the quiet workhorse).
const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-marcellus",
  display: "swap",
})

const STORE_DESCRIPTION =
  "Lumea Oglinzilor — oglinzi pentru casă și pentru afaceri, livrate în toată țara."

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  title: {
    default: STORE_NAME,
    template: `%s | ${STORE_NAME}`,
  },
  description: STORE_DESCRIPTION,
  applicationName: STORE_NAME,
  ...pageSocial(STORE_NAME, STORE_DESCRIPTION),
}

const DIRECTION_CONTRACT = `
Vitrina — direction contract (impeccable, seed 7015d46b)
THESIS: The storefront is a shop looked into from the street at dusk, then
stepped inside. It refuses the template's white product grid floating on nothing.
OWN-WORLD: Two fields. Chrome (header/hero/footer) is the street at blue hour —
deep dusk blue (#1c2530), warm pale lettering (#eae3d3), brass (#b6893f).
Task surfaces (grid, PDP, cart, checkout, account) are the lit interior — warm
cream (#f6efe1), near-black warm ink (#241f1a), hairline #e3d8c4, one brass
accent. Display type is engraved shopfront lettering (Marcellus); UI is Geist.
State labels stay literal (stoc epuizat is "stoc epuizat"), never metaphor.
STORY: A shopper imagines a mirror on their wall; sees it lit in the window,
steps in, judges size and frame, buys — simply or via a company account.
FIRST VIEWPORT: a shopfront window slightly angled, 2-3 mirrors in warm light,
the street faintly reflected in the glass, the shop name on the pane,
"Intra in magazin" in brass at bottom-left.
FORM: shopfront window / vitrina at dusk; #1 of the familiar-register hand; seed 7015d46b.
FINISH: unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance.
`

const organizationJsonLd = jsonLdScript({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: STORE_NAME,
  url: getBaseURL(),
  logo: `${getBaseURL()}/logo.svg`,
})

export default async function RootLayout(props: { children: React.ReactNode }) {
  const locale = await getLocale()
  const consent = parseConsent((await cookies()).get(CONSENT_COOKIE)?.value)

  return (
    <html
      lang={locale}
      data-mode="light"
      className={`${GeistSans.variable} ${marcellus.variable}`}
    >
      <body className="bg-lamp-bg text-lamp-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: organizationJsonLd }}
        />
        <div hidden dangerouslySetInnerHTML={{ __html: `<!--${DIRECTION_CONTRACT}-->` }} />
        <NextIntlClientProvider>
          <CookieConsentProvider initialConsent={consent}>
            <main className="relative">{props.children}</main>
            <CookieBanner />
            <Toaster className="z-[99999]" position="bottom-left" />
          </CookieConsentProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}

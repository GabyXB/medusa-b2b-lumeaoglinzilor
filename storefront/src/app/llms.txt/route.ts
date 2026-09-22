import { getBaseURL } from "@/lib/util/env"
import { STORE_NAME } from "@/lib/site-config"

/**
 * Served at /llms.txt — curated markdown summary for LLM crawlers/agents
 * (llmstxt.org convention). Deliberately static and short: a duplicate of
 * `sitemap.xml` (already served, already linked from `robots.txt`) would add
 * noise, not clarity, for something meant to be read whole by a model.
 */
export async function GET() {
  const baseUrl = getBaseURL()
  const prefix = `${baseUrl}/ro`

  const body = `# ${STORE_NAME}

> Magazin online de oglinzi pentru casă și pentru afaceri, cu livrare în toată România.

## Pagini principale
- [Magazin](${prefix}/store): catalogul complet de produse, cu filtre pe categorie.
- [Contact](${prefix}/contact): date de contact și formular.

## Politici
- [Termeni și condiții](${prefix}/terms-of-sale)
- [Politica de confidențialitate](${prefix}/privacy-policy)
- [Politica de cookie-uri](${prefix}/cookie-policy)

## Note pentru agenți
- Lista completă și actualizată de pagini/produse: [sitemap.xml](${baseUrl}/sitemap.xml).
- Zonele de cont (\`/account\`, \`/checkout\`, \`/cart\`, \`/auth\`) sunt tranzacționale,
  specifice fiecărui utilizator autentificat, și nu sunt indexabile public
  (vezi [robots.txt](${baseUrl}/robots.txt)).
`

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  })
}

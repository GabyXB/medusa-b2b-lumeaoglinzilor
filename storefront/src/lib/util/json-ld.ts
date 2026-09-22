/**
 * Serializes a JSON-LD object for embedding in a <script type="application/ld+json">
 * tag. Product/Organization data can contain arbitrary text (titles,
 * descriptions from Medusa) - escaping "<" prevents a value like
 * "</script><script>..." from breaking out of the JSON-LD block, since this
 * is injected via dangerouslySetInnerHTML rather than JSX text content.
 */
export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

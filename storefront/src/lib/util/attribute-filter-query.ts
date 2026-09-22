/**
 * Category attribute filters are carried in the URL as repeated `attr` query
 * params, each shaped `"<option title>::<value>"` (e.g. `attr=Storage::256 GB`).
 *
 * Values are matched against Medusa product option values by exact string, so
 * the picker never has to know about per-product option-value IDs — which do not
 * scale (a catalog of thousands of products has thousands of distinct IDs for
 * the same "Black").
 */

export const ATTRIBUTE_QUERY_KEY = "attr"
const SEP = "::"

export type AttributeSelection = Record<string, string[]>

type ParamsLike = {
  getAll: (key: string) => string[]
}

export const parseAttributeSelection = (
  searchParams: ParamsLike | Record<string, string | string[] | undefined>
): AttributeSelection => {
  let raw: string[] = []

  if (typeof (searchParams as ParamsLike).getAll === "function") {
    raw = (searchParams as ParamsLike).getAll(ATTRIBUTE_QUERY_KEY)
  } else {
    const value = (searchParams as Record<string, string | string[] | undefined>)[
      ATTRIBUTE_QUERY_KEY
    ]
    raw = Array.isArray(value) ? value : value ? [value] : []
  }

  const selection: AttributeSelection = {}

  for (const entry of raw) {
    const idx = entry.indexOf(SEP)
    if (idx === -1) continue
    const title = entry.slice(0, idx).trim()
    const value = entry.slice(idx + SEP.length).trim()
    if (!title || !value) continue
    if (!selection[title]) selection[title] = []
    if (!selection[title].includes(value)) selection[title].push(value)
  }

  return selection
}

export const encodeAttributeEntry = (title: string, value: string) =>
  `${title}${SEP}${value}`

export const hasAnyAttributeSelection = (selection: AttributeSelection) =>
  Object.values(selection).some((values) => values.length > 0)

import { NextRequest, NextResponse } from "next/server"

// Colector simplu pentru violarile CSP Report-Only (A.1, planificare_2.md).
// Doar logheaza - de urmarit in consola serverului ~1 saptamana pe domeniul
// de productie, apoi se elimina directivele nefolosite si se trece pe enforce
// (E.4). Nu persista nimic - daca volumul devine mare, de mutat pe un sistem de
// logging centralizat (E.7).
//
// Deduplicare: fiecare pereche (directiva, blocked-uri) se logheaza o singura
// data pe proces, altfel aceeasi violare (ex. o imagine) umple consola la fiecare
// pagina. Se reseteaza la restartul serverului.
const seen = new Set<string>()
const MAX_SEEN = 500

export async function POST(request: NextRequest) {
  const body = await request.text().catch(() => "")

  let key = body
  let line = body
  try {
    const parsed = JSON.parse(body)
    const r = parsed?.["csp-report"] ?? (Array.isArray(parsed) ? parsed[0]?.body : parsed)
    const directive = r?.["effective-directive"] ?? r?.effectiveDirective ?? r?.["violated-directive"]
    const blocked = r?.["blocked-uri"] ?? r?.blockedURL
    if (directive || blocked) {
      key = `${directive}|${blocked}`
      line = `${directive} <- ${blocked} (pagina: ${r?.["document-uri"] ?? r?.documentURL ?? "?"})`
    }
  } catch {
    // corp neparsabil: se deduplica pe textul brut
  }

  if (!seen.has(key) && seen.size < MAX_SEEN) {
    seen.add(key)
    console.warn("[CSP Report-Only]", line)
  }
  return NextResponse.json({ ok: true })
}

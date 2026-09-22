import { ColeteOnlineOrderStatus, ColeteOnlineStatusEvent } from "./client";

/**
 * Status codes confirmed from the official OAS3 docs example for
 * /order/status/{uniqueId}: 9000/10000/11000 are pre-pickup admin steps
 * (order sent to courier, document issued, allocated for pickup), 20000+
 * are physical courier-network events (pickup, warehouse, transit, out for
 * delivery), and 20800 ("Colet livrat") is the final delivered state.
 *
 * There is no confirmed numeric code for "canceled" or "problem" - the API
 * doesn't expose an error/cancellation flag in the response type, only free
 * text (statusTextParts / comment). PROBLEM_KEYWORDS below is a best-effort
 * fallback agreed with the store owner: it can miss phrasings the courier
 * hasn't used yet, so treat "problem" as a hint to check the raw event text,
 * not a guaranteed classification.
 */
const DELIVERED_CODE = 20800;
const PRE_SHIPMENT_MAX_CODE = 19999;

const PROBLEM_KEYWORDS = [
  "anulat",
  "anulare",
  "retur",
  "refuzat",
  "refuz",
  "problem",
  "eșuat",
  "esuat",
  "nelivrat",
  "avarie",
  "avariat",
  "adresa gresita",
  "adresă greșită",
  "adresă gresita",
  "gresita",
  "greșită",
];

export type ColeteOnlineDeliveryState = "delivered" | "in_transit" | "problem" | "pending";

/**
 * `comment` is typed as Record<string, string> (per-locale text), but the
 * staging API has been observed returning it as a plain string instead -
 * Object.values() on a string splits it into individual characters, which
 * silently corrupted both the problem-keyword match and the stored history
 * details. Handle both shapes defensively rather than trusting the type.
 */
function commentValues(comment: ColeteOnlineStatusEvent["comment"]): string[] {
  if (!comment) return [];
  if (typeof comment === "string") return [comment];
  if (typeof comment === "object") return Object.values(comment).filter(Boolean);
  return [];
}

/** Per-event free text used both for problem-keyword matching and for the stored "details". */
export function getEventDetailText(event: ColeteOnlineStatusEvent): string {
  const ro = event.statusTextParts?.ro;
  const en = event.statusTextParts?.en;
  const parts = [ro?.reason ?? en?.reason, ...commentValues(event.comment)].filter(
    (part): part is string => typeof part === "string" && part.trim().length > 0
  );
  return [...new Set(parts)].join(" · ");
}

function looksLikeProblem(event: ColeteOnlineStatusEvent): boolean {
  const name = event.statusTextParts?.ro?.name ?? event.statusTextParts?.en?.name ?? "";
  const text = `${name} ${getEventDetailText(event)}`.toLowerCase();
  return PROBLEM_KEYWORDS.some((keyword) => text.includes(keyword));
}

export function classifyColeteOnlineStatus(
  status: ColeteOnlineOrderStatus
): { state: ColeteOnlineDeliveryState; latestEvent?: ColeteOnlineStatusEvent } {
  const history = status?.history ?? [];
  if (!history.length) {
    return { state: "pending" };
  }

  const latestEvent = [...history].sort((a, b) => b.unixDateTime - a.unixDateTime)[0];

  if (looksLikeProblem(latestEvent)) {
    return { state: "problem", latestEvent };
  }

  if (latestEvent.code === DELIVERED_CODE) {
    return { state: "delivered", latestEvent };
  }
  if (latestEvent.code > PRE_SHIPMENT_MAX_CODE) {
    return { state: "in_transit", latestEvent };
  }
  return { state: "pending", latestEvent };
}

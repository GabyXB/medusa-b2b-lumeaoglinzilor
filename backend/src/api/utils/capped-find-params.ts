import { createFindParams } from "@medusajs/medusa/api/utils/validators";
import { z } from "@medusajs/framework/zod";

// `createFindParams` din Medusa core accepta orice `?limit=` de la client, fara
// plafon (doar parseInt) - un `?limit=999999999` forteaza un query/serializare
// uriasa (DoS). Wrapper drop-in care pastreaza comportamentul (acelasi default,
// acelasi preprocess string->number) dar respinge/plafoneaza orice peste MAX.
// Ref: planificare_2.md A.3, securitate/02-rate-limiting-validare.md §4.
const MAX_LIST_LIMIT = 100;

export function cappedFindParams(
  opts: { limit?: number; offset?: number; order?: string } = {}
) {
  const defaultLimit = opts.limit ?? 20;

  return createFindParams(opts).extend({
    limit: z.preprocess((val) => {
      if (val && typeof val === "string") {
        return parseInt(val);
      }
      return val;
    }, z.number().int().min(1).max(MAX_LIST_LIMIT).optional().default(defaultLimit)),
  });
}

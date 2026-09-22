import { z } from "@medusajs/framework/zod";

// z.string().url() singur accepta orice URL valid WHATWG, inclusiv scheme
// periculoase pentru un `<img src>` (javascript:, data:). Randat azi doar ca
// atribut src (nefetch-uit server-side, deci nu e SSRF), dar o gardă explicită
// e mai curată decât sa te bazezi pe faptul ca browserul ignora `javascript:`
// pe <img>. Ref: planificare_2.md A.5, securitate/14-audit-dependinte.md §5.
export const httpUrl = z
  .string()
  .url({ message: "URL invalid" })
  .refine((val) => /^https?:\/\//i.test(val), {
    message: "URL-ul trebuie sa inceapa cu http:// sau https://",
  });

/**
 * Fail-fast pe variabile de mediu critice. Rulat din `medusa-config.ts` imediat
 * după `loadEnv`, deci înainte ca serverul / migrările / testele să pornească.
 *
 * Scop (securitate §5.1, bug B1): niciun secret nu mai are fallback în cod.
 * Dacă `JWT_SECRET` / `COOKIE_SECRET` lipsesc sau sunt valori demo, procesul
 * refuză să pornească — altfel oricine cunoaște valoarea publică poate forja
 * JWT-uri de admin.
 */

const REQUIRED_VARS = [
  "DATABASE_URL",
  "JWT_SECRET",
  "COOKIE_SECRET",
  "STORE_CORS",
  "ADMIN_CORS",
  "AUTH_CORS",
] as const;

const SECRET_VARS = ["JWT_SECRET", "COOKIE_SECRET"] as const;

// Valori demo / slabe care nu au ce căuta nici măcar în dev.
const WEAK_SECRETS = new Set([
  "supersecret",
  "secret",
  "changeme",
  "change_me",
  "change-me",
  "password",
  "__generate_me__",
  "__genereaza_ma__",
]);

const MIN_SECRET_LENGTH = 32;
const RECOMMENDED_SECRET_LENGTH = 64;

const GENERATE_HINT =
  'node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64\'))"';

export function assertEnv(): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  const missing = REQUIRED_VARS.filter((k) => !process.env[k]?.trim());
  if (missing.length) {
    errors.push(
      `Variabile obligatorii lipsă: ${missing.join(", ")}. ` +
        `Vezi backend/.env.template.`
    );
  }

  for (const key of SECRET_VARS) {
    const value = process.env[key]?.trim();
    if (!value) {
      continue; // deja raportat la `missing`
    }
    if (WEAK_SECRETS.has(value.toLowerCase())) {
      errors.push(
        `${key} folosește o valoare demo („${value}"). Generează una reală: ${GENERATE_HINT}`
      );
    } else if (value.length < MIN_SECRET_LENGTH) {
      errors.push(
        `${key} e prea scurt (${value.length} caractere). Minim ${MIN_SECRET_LENGTH}, ` +
          `recomandat ${RECOMMENDED_SECRET_LENGTH}+. Generează: ${GENERATE_HINT}`
      );
    } else if (value.length < RECOMMENDED_SECRET_LENGTH) {
      warnings.push(
        `${key} are doar ${value.length} caractere — recomandat ${RECOMMENDED_SECRET_LENGTH}+.`
      );
    }
  }

  const jwt = process.env.JWT_SECRET?.trim();
  const cookie = process.env.COOKIE_SECRET?.trim();
  if (jwt && cookie && jwt === cookie) {
    errors.push(
      "JWT_SECRET și COOKIE_SECRET trebuie să fie valori diferite."
    );
  }

  // CORS: în producție nu au ce căuta origini de dev. Hard-fail-ul vine în
  // faza următoare (securitate §5.2) — deocamdată doar avertisment.
  if (process.env.NODE_ENV === "production") {
    const devOrigins = ["localhost", "docs.medusajs.com", "127.0.0.1"];
    for (const key of ["STORE_CORS", "ADMIN_CORS", "AUTH_CORS"] as const) {
      const value = process.env[key] ?? "";
      const hits = devOrigins.filter((o) => value.includes(o));
      if (hits.length) {
        warnings.push(
          `${key} conține origini de dev (${hits.join(", ")}) în producție — securitate §5.2.`
        );
      }
    }
  }

  for (const w of warnings) {
    console.warn(`⚠️  [env] ${w}`);
  }

  if (errors.length) {
    const msg =
      "\n❌ Configurare de mediu invalidă — pornirea a fost oprită:\n" +
      errors.map((e) => `   • ${e}`).join("\n") +
      "\n";
    throw new Error(msg);
  }
}

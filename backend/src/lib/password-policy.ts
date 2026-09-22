/**
 * Regula unică de parolă pentru tot proiectul (register client, reset parolă,
 * setare manuală din Admin): minim 8 caractere + cel puțin o cifră. Nicio altă
 * cerință (fără majuscule, caractere speciale, verificare de breșe).
 *
 * Sursă unică pentru backend — folosită atât de rutele API (`validateAndTransformBody`
 * cu `passwordZodSchema`), cât și de widget-ul Admin „Cont client" (`isValidPassword`).
 * Mirror identic pe storefront: `storefront/src/lib/util/password-policy.ts`.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_DIGIT_REGEX = /\d/;
export const PASSWORD_ERROR_RO =
  "Parola trebuie să aibă minim 8 caractere și cel puțin o cifră.";

export function isValidPassword(password: unknown): password is string {
  return (
    typeof password === "string" &&
    password.length >= PASSWORD_MIN_LENGTH &&
    PASSWORD_DIGIT_REGEX.test(password)
  );
}

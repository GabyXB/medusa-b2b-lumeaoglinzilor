/**
 * Regula unică de parolă pentru tot proiectul (register client, reset parolă):
 * minim 8 caractere + cel puțin o cifră. Nicio altă cerință (fără majuscule,
 * caractere speciale, verificare de breșe).
 *
 * Mirror identic pe backend: `backend/src/lib/password-policy.ts`. Repo-ul nu
 * are un pachet partajat între cele două servicii, deci regula e duplicată
 * intenționat — orice schimbare aici trebuie oglindită și acolo.
 *
 * UX-only aici (vezi nota din `validation.ts`) — regula reală e impusă de
 * backend, pe `/auth/customer/emailpass/{register,update}`.
 */

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_DIGIT_REGEX = /\d/
export const PASSWORD_ERROR_RO =
  "Parola trebuie să aibă minim 8 caractere și cel puțin o cifră."

export function isValidPassword(password?: string | null): boolean {
  return (
    !!password &&
    password.length >= PASSWORD_MIN_LENGTH &&
    PASSWORD_DIGIT_REGEX.test(password)
  )
}

# 07 — Plan de verificare securitate

Status: PLAN LIVRAT — `SECURITATE.md` la rădăcină (2026-08-28). Implementarea (faze P0/P1/P2)
rămâne TODO; vezi §16 din document.

## Cerință
Generare document/plan de verificare a securității. Puncte cerute explicit:
- rate-limiting
- data sanitizing
- cross-site scripting (XSS)
- alte lucruri recomandate (de completat în plan)

## Livrabil
Un document (ex: `SECURITATE.md` la rădăcină) cu, pentru fiecare punct:
stare curentă în proiect, risc, recomandare, efort. Candidați de inclus dincolo de cei ceruți:
- CSRF / SameSite cookies
- security headers (CSP, HSTS, X-Frame-Options) pe storefront + admin
- management secrete / `.env` (ce e expus, rotație)
- CORS config backend
- auth hardening (rate-limit login, lockout, forța parolă, sesiuni)
- audit dependențe (`pnpm audit`) + Dependabot
- upload fișiere (validare tip/dimensiune, bucket proxy read-only)
- SQL/NoSQL injection (Medusa ORM acoperă mult, dar rutele custom?)
- logging / expunere stack traces în producție
- webhook signature verification (plăți viitoare)

## Notă
Task de tip cercetare + document, fără modificări de cod în prima fază.
Poate folosi `/security-review` pe branch ca punct de plecare.

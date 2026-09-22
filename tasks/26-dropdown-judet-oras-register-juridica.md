# 26 — Dropdown județ/oraș la înregistrarea unei persoane juridice

Status: **DONE (2026-09-12)**. Desprins din `ramas.md` (sesiunea 2026-09-10), item 2.
Implementat direct pe formularul de register existent (câmpurile de firmă erau deja
acolo din task 04) — **nu a fost nevoie să se redeschidă task 13** (fluxul complet
Company+Employee la register rămâne PARKED); scope-ul a fost strict câmpurile
județ/oraș. `company_country` (Select generic țări) rămas neschimbat. Checkout
neatins. Detalii: `rollback/28-alerte-telegram-i.md` §„Task 26".

## Scop
La înregistrarea unei firme (persoană juridică), câmpurile **județ** și **oraș** să fie
meniuri dropdown cu listă încărcată dinamic — exact ca la checkout, nu input liber.

## Context
Pattern-ul există deja — **task 19** („Autocomplete județ + oraș + Bloc/Scară/Etaj/Apartament
+ cod poștal", IMPLEMENTAT 2026-09-08, doc `documentatie/11-autocomplete-adresa-cod-postal.md`
§23; memoria `autocomplete_address_task19`). Sursă de date:
- storefront: `storefront/src/lib/data/romania-locations.ts` + `lib/util/diacritics.ts`
- backend: `backend/src/lib/romanian-counties.ts` + rutele
  `GET /store/colete-online/{counties,cities}` (`backend/src/api/store/colete-online/**`)

Componentele combobox sunt deja folosite în checkout
(`storefront/src/modules/checkout/components/{shipping,billing}-address-form`) și în
adresele din cont (`storefront/src/modules/account/components/address-card/**`). De
reutilizat pe formularul de register.

## Dependență — de confirmat cu owner-ul înainte de plan
**Task 13** (`13-register-tip-client.md`, register fizică/juridică) e **PARKED** — momentan
doar adminul își face cont pe platformă (marcat automat admin). Itemul ăsta presupune
re-deschiderea fluxului de register persoană juridică. Fără decizia owner-ului aici, nu se
poate stabili scope-ul exact (formularul de register persoană juridică nu e activ azi).

## Fișiere probabile
- `storefront/src/modules/account/components/register/index.tsx` (deja importă
  `romania-locations`)
- Componentele de adresă din `storefront/src/modules/checkout/components/**` (de reutilizat,
  nu de reinventat)

## Legătură
Task 19 (pattern gata de reutilizat), task 13 (PARKED — dependență de scope).

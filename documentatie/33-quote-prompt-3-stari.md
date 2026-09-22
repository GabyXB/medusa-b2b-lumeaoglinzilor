# §55 — Butonul „Cere o ofertă" din nav: 3 stări distincte

Cerință (feedback owner): butonul „Solicită o ofertă" din bara de navigare (vizibil pe orice
pagină, nu doar pe coș) amesteca două situații complet diferite sub același popup — client
delogat și client logat cu coșul gol. Detalii tehnice + revert: `rollback/51-quote-prompt-states.md`.

## Ce s-a schimbat

`storefront/src/modules/layout/templates/nav/index.tsx` avea o singură ramificare:

```
customer && cart?.items?.length > 0 ? <RequestQuoteConfirmation> : <RequestQuotePrompt>
```

`<RequestQuotePrompt>` (pași: autentificare/creare cont → adaugă produse → deschide coșul,
plus un footer „Te vom contacta cât mai curând prin email") apărea și pentru un client
**logat** cu coșul gol, deși pasul 1 (autentificare) nu mai are sens pentru el — și footer-ul
promitea contact prin email chiar și pentru un vizitator **delogat**, pentru care admin-ul nu
are de unde ști emailul în acel moment.

Acum sunt trei stări:

1. **Logat + produse în coș** — `RequestQuoteConfirmation` (neschimbat): confirmă și
   transformă coșul în ofertă.
2. **Logat + coș gol** (nou) — `RequestQuoteEmptyCartPrompt`
   (`storefront/src/modules/quotes/components/request-quote-empty-cart-prompt/index.tsx`):
   popup minimal, „Coșul tău este gol" + „Adaugă produse în coș pentru a putea solicita o
   ofertă." + buton „Continuă cumpărăturile" → `/store`. Fără pasul de autentificare (nu are
   sens, e deja logat).
3. **Delogat** — `RequestQuotePrompt` (existent), dar fără footer-ul „te vom contacta prin
   email" (eliminat — promisiune fără sens înainte de a exista vreun cont/email asociat).

Chei de traducere: `Quotes.promptFooter` eliminată (ro+en, `messages/{ro,en}/cart-checkout.json`);
adăugate `Quotes.emptyCartPromptTitle` / `emptyCartPromptBody` / `emptyCartPromptCta`.

## Ce NU s-a atins

Pagina `/cart` (`cart/templates/index.tsx`) ascunde deja întregul bloc de sumar (inclusiv
butonul de ofertă) când coșul e gol (`cart?.items?.length` gate) — comportamentul de acolo
era deja corect, bug-ul era doar la butonul din nav (vizibil pe orice pagină).

## Verificare

`npx tsc --noEmit` curat, `npx next lint` — doar cele 2 warning-uri preexistente nelegate,
`pnpm build` succes complet. Testare live (cele 3 stări: delogat / logat fără produse / logat
cu produse) — de verificat manual de owner.

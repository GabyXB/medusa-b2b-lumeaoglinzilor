> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 4. Limba interfeței Admin (română)

### Interfața principală Medusa (produse, comenzi, clienți, setări etc.)

Medusa Admin are deja suport oficial pentru română, inclus în pachetul `@medusajs/dashboard` (`node_modules/@medusajs/dashboard/src/i18n/translations/ro.json`, ~1886 din 2359 de chei traduse, ~80% acoperire — restul cad automat pe engleză).

**Activare** (per utilizator, nu necesită cod): Admin → click pe avatar (colț stânga-jos) → **Profile** → buton editare (creion) → câmpul **Language** → **Română** → Save. Limba se salvează în cookie/localStorage (`lng`) și persistă la reconectare.

### Secțiunile custom B2B (Companies, Quotes, Approvals)

Aceste rute (`backend/src/admin/routes/{companies,quotes,approvals}`) sunt cod propriu al proiectului, nu parte din pachetul Medusa, deci nu aveau nicio traducere.

**Status actual:** textul din aceste trei secțiuni (plus câteva componente comune — `delete-prompt.tsx`, `select-filter.tsx`) a fost tradus în română **hardcodat direct în cod** (traducere mecanică, cu glosar de termeni consistent: Company→Companie, Quote→Ofertă, Approval→Aprobare etc.).

**Limitare cunoscută, în curs de rezolvare:** varianta hardcodată afișează română indiferent de setarea de Language din Settings → Profile (nu comută pe engleză dacă utilizatorul alege engleză). S-a identificat mecanismul oficial pentru a repara asta — un fișier `backend/src/admin/i18n/index.ts` ale cărui resurse `en`/`ro` se îmbină automat, la build, cu instanța i18next comună a dashboard-ului (aceeași folosită de switch-ul din Settings). Conversia efectivă a celor trei secțiuni la acest mecanism (chei `t("b2b....")` + resurse EN/RO) este **în lucru, neterminată** la momentul acestei documentații.

## 5. Optimizare imagini storefront (viteză de încărcare)

**Cauza încărcării lente:** `storefront/next.config.js` avea `images.unoptimized: true` — optimizarea de imagini din Next.js era complet dezactivată, deși componentele de produs (`thumbnail/index.tsx`) erau deja scrise să profite de ea (`quality={50}`, `sizes="..."` responsive). Rezultat: fiecare imagine se servea la rezoluție originală, needimensionată, indiferent cât de mic era thumbnail-ul afișat.

**Ce s-a schimbat:**
- `storefront/next.config.js`: `unoptimized: true` eliminat, adăugat `images.minimumCacheTTL: 60*60*24*7` (7 zile) — Next.js acum redimensionează, comprimă și **cache-uiește local pe disc** (`.next/cache/images`) fiecare variantă de imagine cerută, în loc să refacă fetch la backend la fiecare request.
- `storefront/package.json`: adăugat `sharp` (necesar ca Next.js să poată optimiza imagini când rulează self-hosted, nu doar pe Vercel). A fost nevoie și de `storefront/pnpm-workspace.yaml` cu `onlyBuiltDependencies: [sharp]` + `pnpm rebuild sharp`, pentru că pnpm blochează implicit scripturile de instalare native.

**Verificat:** aceeași imagine, 66 446 bytes original → 11 375 bytes optimizată (lățime 256px, calitate 50) — o reducere de ~83%. A doua cerere pentru aceeași imagine a întors `X-Nextjs-Cache: HIT` (nu mai bate la backend, servește din cache-ul local).

**Notă (nu s-a putut corija):** backend-ul Medusa trimite `Cache-Control: public, max-age=0` pe fișierele din `/static` — hardcodat în core, fără opțiune de configurare, riscant de patch-uit în `node_modules`. Cache-ul de la Next.js (de mai sus) rezolvă problema oricum, la nivelul care contează pentru viteza percepută.

## 6. Scripturi de restart (`soft-restart` / `hard-restart`)

Adăugat un `package.json` la rădăcina proiectului (doar scripturi de dev, nu afectează Railway/backend/storefront — vezi `description` din fișier) cu:

```
pnpm soft-restart   # repornește doar backend+storefront (păstrează Redis/cache)
pnpm hard-restart   # curățenie totală: omoară toate procesele orfane ale proiectului,
                     # șterge cache-ul .next, verifică Redis, repornește tot
```

Logica reală e în `soft-restart.ps1` / `hard-restart.ps1` (necesită manipulare de procese Windows). **Important:** ambele pornesc backend-ul și storefront-ul **ascuns/detașat** (`Start-Process -WindowStyle Hidden`, log-uri redirecționate în `logs/backend.log` și `logs/storefront.log`) — nu într-o fereastră vizibilă. Asta a fost o corecție necesară: prima variantă deschidea ferestre PowerShell vizibile, iar închiderea lor omora procesele. Cu varianta curentă, serverele rămân pornite indiferent dacă închizi vreo fereastră de terminal.

**Două bug-uri găsite și corectate în timpul testării scripturilor:**
1. `Start-Process pnpm ...` dădea `%1 is not a valid Win32 application` — `pnpm` pe Windows e un shim `.cmd`, nu un `.exe`, deci nu poate fi lansat direct de `Start-Process`. Fix: lansat prin `cmd.exe /c "pnpm dev"`.
2. Backend-ul rămânea agățat la „Creating server" (fără eroare) — cauza: containerul `medusa-redis` era **paused** (Docker Desktop poate face asta automat la resurse reduse), nu oprit. `docker start` pe un container paused nu face nimic; era nevoie de `docker unpause`. Ambele scripturi rulează acum și `docker unpause medusa-redis` pe lângă `docker start`. Dacă backend-ul se blochează din nou fără mesaj de eroare după „Connection to Redis... established", primul lucru de verificat e `docker ps -a --filter name=medusa-redis` (coloana STATUS ar trebui să zică `Up`, nu `Up (Paused)`).

## 7. `CLAUDE.md`

Generat cu `/init` — ghid pentru instanțele viitoare de Claude Code care lucrează în acest repo: comenzi de build/test/dev pentru backend și storefront, arhitectura modulelor custom (company/quote/approval), module links, workflow-uri, note de deployment Railway.

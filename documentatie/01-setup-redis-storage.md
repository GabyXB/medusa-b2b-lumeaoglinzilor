> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 1. Setup local (backend + storefront)

- Backend: rulează cu `pnpm dev` din `backend/`, pe `http://localhost:9000` (server + Admin la `/app`).
- Storefront: rulează cu `pnpm dev` din `storefront/`, pe `http://localhost:8000`.
- `storefront/.env.local` a fost creat din `.env.template`, cu `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` completată cu cheia reală obținută de la backend (endpoint-ul Railway-specific `GET /key-exchange`), nu placeholder-ul `pk_test`.

### Admin — cont existent

- Singurul user admin din baza de date locală: **`admin@test.com`**, parolă **`supersecret`** (parola nu poate fi „văzută" — Medusa o stochează hash-uit cu scrypt; se poate doar reseta, nu recupera).
- Lista completă de admini: `http://localhost:9000/app/settings/users` (Settings → Team).

## 2. Redis

Inițial `REDIS_URL` era comentat în `backend/.env`, deci backend-ul rula cu module in-memory (cache, event bus, workflow engine) — suficient pentru dev pe o singură instanță, dar nepotrivit pentru producție multi-instanță.

**Ce s-a făcut:**
- Container Docker nou, `medusa-redis` (imagine `redis:7-alpine`), publicat pe portul standard `6379`.
- `REDIS_URL=redis://localhost:6379` activat în `backend/.env`.
- Backend repornit — confirmat în loguri: conexiuni stabilite pentru `event-bus-redis`, `cache-redis`, `workflow-engine-redis`.

**Rolul Redis în proiect** (din `backend/medusa-config.ts`): dacă `REDIS_URL` e setat, trei module Medusa trec pe backend Redis:
- **Event bus** — propagă evenimente interne (ex. `order.created`) între procese.
- **Cache**.
- **Workflow engine** — stochează stările workflow-urilor long-running/retry.

Fără `REDIS_URL`, toate trei cad automat pe variante in-memory (funcționale doar single-instance).

*(Notă: exista deja un container Docker separat, `RE`, bazat pe `redislabs/redis` — e Redis Enterprise, nu expune portul standard 6379, necesită configurare separată de bază de date internă. Nu a fost folosit.)*

**Plasă de siguranță (optimizare #9, 2026-08-28):** `backend/medusa-config.ts` afișează
acum un `console.warn` vizibil la boot dacă `NODE_ENV === "production"` și `REDIS_URL`
lipsește — ca să nu ajungă din greșeală un deploy pe module in-memory. Fallback-ul
in-memory rămâne activ pentru `pnpm dev`. `.env.template` are acum `REDIS_URL`
necomentat, marcat obligatoriu în producție.

**Recomandare config Redis (nu în cod — pe container / `redis.conf`):** setează
`maxmemory` (ex. `256mb`) + `maxmemory-policy allkeys-lru`, ca instanța de cache să
evacueze automat cheile vechi când se umple, în loc să respingă scrierile cu eroare.
Pentru `medusa-redis` (Docker): `docker run ... redis:7-alpine redis-server
--maxmemory 256mb --maxmemory-policy allkeys-lru`.

## 3. Switch storage: S3 vs. local (self-hosting)

Proiectul original era gândit doar pentru Railway (S3/bucket). Cum planul e self-hosting pe Windows, s-a adăugat un switch explicit între storage S3 și storage local.

### Fișiere noi/modificate

| Fișier | Ce conține |
|---|---|
| `backend/src/lib/storage-config.ts` | **Nou.** Toată logica de alegere a providerului de fișiere (S3 / legacy MinIO / local), extrasă din `medusa-config.ts` pentru modularitate. |
| `backend/medusa-config.ts` | Simplificat — apelează `getFileStorageProviders()` din fișierul de mai sus, în loc să conțină logica inline. |
| `backend/.env` / `.env.template` | Variabile noi: `STORAGE_DRIVER` și `LOCAL_UPLOAD_DIR` (vezi mai jos). |
| `README.md` | Secțiune nouă „Local vs. S3 storage". |
| `ROLLBACK.md` + `rollback/storage-switch/` | Instrucțiuni de rollback și copii ale fișierelor originale (dinainte de switch). |

### Variabile noi (`backend/.env`)

```env
STORAGE_DRIVER=local
LOCAL_UPLOAD_DIR=C:\Users\pavel\Documents\e-commerce_abel\medusa-b2b-for-railway-main\backend\static
```

- `STORAGE_DRIVER=local` (implicit) → fișierele sunt scrise pe disc local, servite de backend pe `/static`.
- `STORAGE_DRIVER=s3` → folosește variabilele `S3_*` (sau legacy `MINIO_*`) exact ca înainte — necesar pe Railway, unde discul e efemer.
- Dacă `STORAGE_DRIVER=s3` dar variabilele `S3_*` sunt incomplete, se loghează un warning și se cade automat pe `local`.

### De ce `LOCAL_UPLOAD_DIR` țintește `backend/static` și nu un folder nou `uploads`

Descoperire importantă în timpul implementării: watcher-ul de dev al Medusa (`medusa develop`) are hardcodat un restart complet al serverului la orice modificare de fișier din proiect, **cu excepția** unei liste fixe de foldere ignorate: `node_modules`, `dist`, `static`, `private`, `src/admin`, `.medusa`. Nu există o opțiune de configurare pentru asta.

Testat inițial cu un folder nou `backend/uploads` → fiecare upload de imagine declanșa un restart al serverului de dev (request-ul în curs pica). Soluție: `LOCAL_UPLOAD_DIR` țintește `backend/static`, care:
1. E deja în lista de excepții a watcher-ului → niciun restart la upload.
2. Era deja folosit de pozele produselor din seed-ul inițial → nu se rup imaginile existente.

**Verificat funcțional:** upload de test prin API-ul Admin (`POST /admin/uploads`) → fișier salvat corect pe disc, URL accesibil (200 OK), fără restart de server; pozele vechi din seed rămân accesibile.

### Rollback

Vezi `ROLLBACK.md` din rădăcina proiectului — două opțiuni:
1. **Rapid:** doar schimbi `STORAGE_DRIVER=s3` înapoi în `.env` (nicio modificare de cod necesară).
2. **Complet:** restaurezi fișierele originale din `rollback/storage-switch/*.bak` și ștergi `backend/src/lib/storage-config.ts`.

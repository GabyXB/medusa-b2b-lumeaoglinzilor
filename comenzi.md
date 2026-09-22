# Comenzi pnpm

## Backend (`cd backend`)

```bash
pnpm install                 # instalează dependențele
pnpm medusa db:migrate       # rulează migrațiile (alias: pnpm seed)
pnpm medusa user -e admin@test.com -p supersecret   # creează un user admin
pnpm dev                     # medusa develop — http://localhost:9000 (server + Admin)
pnpm build                   # medusa build + postBuild.js
pnpm start                   # init-backend (migrații/setup) + pornește .medusa/server
```

### Teste (jest, rulate secvențial, trei suite separate)

```bash
pnpm test:integration:http      # integration-tests/http/**/*.spec.ts — teste API complete
pnpm test:integration:modules   # src/modules/*/__tests__/**/*.[jt]s — teste la nivel de modul
pnpm test:unit                  # src/**/__tests__/**/*.unit.spec.[jt]s — teste unitare
```

Un singur fișier de test:
```bash
TEST_TYPE=integration:http NODE_OPTIONS=--experimental-vm-modules pnpm jest integration-tests/http/quotes/quotes.spec.ts --runInBand
```

## Storefront (`cd storefront`)

```bash
pnpm install    # instalează dependențele
pnpm dev        # await-backend + launch-storefront dev — http://localhost:8000
pnpm build      # await-backend + launch-storefront build
pnpm start      # launch-storefront start
pnpm lint       # next lint
```

## Postgres (Docker, pentru storage local self-hosted)

> Fix securitate 2026-09-12: container legat public pe `0.0.0.0:5432` +
> `POSTGRES_HOST_AUTH_METHOD=trust` (fără parolă) → recreat cu port doar pe
> `127.0.0.1` + parolă + `pg_hba.conf` pe `scram-sha-256`.

```bash
docker start medusa-postgres   # pornește containerul existent (păstrează volumul + parola)
# Dacă trebuie recreat de la zero (volum nou, fără date): NU rula un docker run simplu -
# ar reintroduce trust fără parolă. Cere parola din backend/.env (DATABASE_URL) și
# configurează manual POSTGRES_PASSWORD + pg_hba.conf pe scram-sha-256 înainte de a
# publica portul, sau cere-i lui Claude s-o facă.
docker exec medusa-postgres pg_isready -U postgres   # verifică
```

## Redis (Docker, pentru storage local self-hosted)

> Fix securitate 2026-09-12: container legat public pe `0.0.0.0:6379` fără
> `requirepass` → recreat cu port doar pe `127.0.0.1` + `--requirepass`.

```bash
docker start medusa-redis                                   # pornește containerul existent (păstrează parola + volumul)
# Dacă trebuie recreat de la zero, NU folosi comanda veche fără --requirepass:
docker run -d --name medusa-redis -p 127.0.0.1:6379:6379 redis:7-alpine redis-server --requirepass "<parolă din backend/.env REDIS_URL>" --protected-mode yes
docker exec medusa-redis redis-cli -a "<parolă>" ping       # verifică (răspunde PONG)
```

## nginx — reverse proxy (Docker)

Pune backend + storefront in spatele unui singur punct de intrare (pregatire
pentru domeniu real + HTTPS). Detalii: `infra/nginx/README.md`.

```bash
# O SINGURA DATA: adauga in C:\Windows\System32\drivers\etc\hosts (Notepad ca Admin)
#   127.0.0.1 www.localhost panel.localhost

pnpm nginx:up        # porneste proxy-ul (container medusa-nginx)
pnpm nginx:reload    # aplica modificari din infra/nginx/ fara downtime
pnpm nginx:test      # valideaza sintaxa (nginx -t)
pnpm nginx:logs      # urmareste logurile
pnpm nginx:down      # opreste si sterge TOATE containerele compose
```

## Cloudflare Tunnel

Punte spre internet pentru `lumeaoglinzilor.com` (fără port deschis pe router).
Decizie owner: **nu** e instalat ca serviciu Windows — pornire manuală, de fiecare
dată. Config: `infra/cloudflared/config.yml`. Oprire: `infra/cloudflared/OPRIRE-TUNEL.md`.

```bash
cloudflared tunnel --config infra/cloudflared/config.yml run   # pornire (Ctrl+C oprește)
```

Dupa pornire (backend + storefront trebuie sa ruleze deja pe host):
- storefront: http://www.localhost
- Admin:      http://panel.localhost/app

Backend/storefront raman accesibile si direct pe :9000 / :8000. Proxy-ul e
optional in dev — nu-l porneste `hard-restart`.

## Restart: soft vs. hard

```
pnpm soft-restart
pnpm hard-restart
```

(rulate din rădăcina proiectului; există un `package.json` acolo doar pentru aceste scripturi, nu afectează backend/storefront/Railway)

- **`soft-restart`** — oprește și repornește doar backend + storefront (procesele de pe porturile 9000/8000). Nu atinge Redis/Docker, nu șterge niciun cache. Pentru un reload rapid, ex. după ce ai schimbat ceva în `backend/.env`.
- **`hard-restart`** — curățenie totală: omoară *toate* procesele `node.exe` care aparțin proiectului (inclusiv orfane rămase din tab-uri duplicate sau crash-uri), șterge cache-ul `.next` al storefront-ului (corectează erorile de tip "jest worker encountered N child process exceptions"), verifică/pornește containerul Redis, apoi repornește backend + storefront curat. Nu șterge datele din Redis (doar se asigură că rulează).

Ambele pornesc backend-ul și storefront-ul **ascuns, fără fereastră** — rămân pornite chiar dacă închizi orice terminal. Loguri: `logs\backend.log` și `logs\storefront.log` (create automat la rădăcina proiectului).

### Manual, pas cu pas (dacă preferi să nu folosești scripturile)

```bash
netstat -ano | grep -E ":8000|:9000" | grep LISTENING   # vezi ce PID ascultă
taskkill //PID <PID> //F                                # oprește-l
rm -rf storefront/.next                                 # doar dacă ai erori "jest worker"
cd backend && pnpm dev
cd storefront && pnpm dev
```

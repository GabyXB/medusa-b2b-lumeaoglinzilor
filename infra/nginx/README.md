# Reverse proxy nginx (dev / self-hosting)

Pune backend-ul si storefront-ul in spatele unui singur punct de intrare, ca
pregatire pentru un domeniu real + HTTPS. Recomandat ca P0 in `SECURITATE.md`
§3 si §8.6.

```
                        ┌─────────────────────────────┐
  browser ──:80──▶       │  nginx  (container Docker)   │
                        │  medusa-nginx               │
                        └──────┬───────────────┬──────┘
              www.localhost ──┘               └─── panel.localhost
                    │                                  │
        host.docker.internal:8000            host.docker.internal:9000
          storefront (pnpm dev)               backend + Admin (pnpm dev)
```

## De ce nginx

- **Un domeniu real mai tarziu** fara sa atingi codul: `www.exemplu.ro` /
  `panel.exemplu.ro` -> schimbi doar `conf.d/medusa.conf` + DNS.
- **TLS intr-un singur loc** — Node-ul nu stie de certificate.
- **Security headers globale** pentru ambele servicii (`SECURITATE.md` §6.1).
- **Rate-limiting / connection-limiting** ca plasa de siguranta (`SECURITATE.md` §3, §7).
- **`client_max_body_size`, timeouts, buffering** controlate central.
- **Ascunde topologia** — porturile 8000/9000 nu mai trebuie expuse.

E 100% compatibil cu Medusa (aplicatie Node/Express standard; reverse proxy in
fata e configuratia recomandata pentru productie).

## Pornire

1. **O singura data** — adauga in `C:\Windows\System32\drivers\etc\hosts`
   (Notepad ca Administrator):

   ```
   127.0.0.1 www.localhost panel.localhost
   ```

2. Porneste backend + storefront ca de obicei (`pnpm hard-restart` din radacina).

3. Porneste proxy-ul:

   ```
   pnpm nginx:up
   ```

4. Deschide:
   - storefront: <http://www.localhost>
   - Admin:      <http://panel.localhost/app>
   - health:     <http://panel.localhost/health>

## Comenzi

| Comanda | Efect |
|---|---|
| `pnpm nginx:up` | porneste containerul (sau il recreeaza dupa modificari in compose) |
| `pnpm nginx:reload` | valideaza config-ul si il reincarca fara downtime |
| `pnpm nginx:test` | doar `nginx -t` (validare sintaxa) |
| `pnpm nginx:logs` | urmareste logurile |
| `pnpm nginx:down` | opreste si sterge containerul |

Fisierele din `conf.d/` si `snippets/` sunt montate read-only; dupa ce le
editezi ruleaza `pnpm nginx:reload`.

## `trust proxy` (de facut inainte de HTTPS/rate-limit real)

Cand aplicatia e in spatele proxy-ului, Express (sub Medusa) trebuie sa aiba
incredere in `X-Forwarded-*` ca sa vada IP-ul real al clientului si schema
`https`. Pe HTTP local (`:80`) nu deranjeaza nimic, dar **inainte** de a activa
HTTPS, cookie-uri `Secure` sau rate-limiting pe IP:

- verifica in `backend/medusa-config.ts` optiunea suportata de Medusa 2.17
  pentru `trust proxy` (`projectConfig.http`), SAU
- pune rate-limiting-ul + citirea IP-ului la nivel de nginx (`limit_req`, deja
  pregatit in `conf.d/medusa.conf`).

Netratat inca — vezi `SECURITATE.md` §3.

## Trecerea la domeniu real + HTTPS

In `conf.d/medusa.conf`, la final, e un bloc `server {}` HTTPS comentat. Pasi:

1. DNS: `A` record `shop` / `api` -> IP-ul public.
2. Certificat: certbot, Cloudflare Origin Certificate, sau `mkcert` pentru test local.
3. Pune certificatele in `infra/nginx/certs/`, decomenteaza volumul `certs` in
   `docker-compose.yml` si portul `443:443`.
4. Decomenteaza blocurile HTTPS, schimba `server_name`, `pnpm nginx:reload`.
5. Actualizeaza `STORE_CORS` / `ADMIN_CORS` / `AUTH_CORS`, `BACKEND_URL`,
   `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_BASE_URL`, `GOOGLE_CALLBACK_URL`
   la noile domenii `https://`.

Alternativa fara porturi deschise: **Cloudflare Tunnel** (`SECURITATE.md` §8.6).

## Dezinstalare

Vezi `ROLLBACK.md`, sectiunea „nginx reverse proxy".

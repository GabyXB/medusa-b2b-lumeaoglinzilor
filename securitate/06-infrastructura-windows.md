> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 8. Infrastructură — self-hosting pe PC Windows

> Un singur PC = single point of failure. Presupune că se strică / e furat / ia ransomware.

### 8.1 Sistem de operare Windows — hardening
| Măsură | Detaliu | Prio |
|---|---|---|
| **Windows dedicat serverului** | Nu PC-ul personal. Fără browsing, email, jocuri, alte aplicații pe el | P0 |
| **Windows Update automat** | Update-uri de securitate instalate automat; reboot programat noaptea | P0 |
| **Ediție** | Windows 11 **Pro** minim (pt. BitLocker, Hyper-V, politici). Ideal Windows Server sau LTSC | P1 |
| **Cont de serviciu non-admin** | Procesele Node rulează sub un user Windows local dedicat, **fără** drepturi de Administrator. Nu rula `pnpm start` din cont admin | P0 |
| **UAC la maxim** | | P0 |
| **BitLocker** | Criptare disc complet (protejează la furt fizic) + TPM. Salvează cheia de recuperare offline | P0 |
| **Microsoft Defender** | Activ, cloud protection, tamper protection, PUA blocking. Scanări programate | P0 |
| **Controlled Folder Access (anti-ransomware Defender)** | Protejează folderele cu date/backup; allowlist procesele legitime | P1 |
| **Attack Surface Reduction rules** | Activează regulile ASR Defender (blochează exec din Office, scripturi obfuscate etc.) | P1 |
| **Dezactivează servicii nefolosite** | SMB/CIFS dacă nu e nevoie (sau restricționează), Print Spooler, WinRM, Remote Registry, Xbox, telemetrie inutilă | P1 |
| **SMBv1 dezactivat** | | P0 |
| **RDP** | **Dezactivat** dacă nu e strict necesar. Dacă da: doar prin VPN, NLA obligatoriu, port ne-standard, account lockout policy, cont dedicat, MFA (Duo/Azure), *niciodată* expus pe internet | P0 |
| **Account lockout policy** | 5 încercări greșite → blocare 15 min (pt. conturi locale Windows) | P1 |
| **AutoPlay/AutoRun dezactivat** | anti USB malițios | P1 |
| **PowerShell** | Constrained Language Mode / Execution Policy `AllSigned` pt. contul de serviciu; logging PowerShell (ScriptBlock) activ | P2 |
| **Local Administrator** | Redenumit, parolă lungă unică, LAPS dacă e domain | P2 |
| **Auditare** | Activează Audit Policy: logon events, account management, process creation (4688), object access pe foldere sensibile | P1 |
| **Timp sincronizat (NTP)** | esențial pt. corelarea logurilor și validarea TLS/JWT | P0 |
| **Fără conturi partajate** | fiecare persoană cu contul ei | P0 |

### 8.2 Firewall Windows (host)
| Regulă | Detaliu | Prio |
|---|---|---|
| Default **deny inbound** | Blochează tot ce nu e permis explicit | P0 |
| Permite inbound doar: `80`/`443` **de la IP-urile Cloudflare** (dacă folosești Cloudflare ca reverse proxy) sau doar de la reverse proxy-ul local | P0 |
| **Blochează** inbound direct pe `9000` (Medusa), `8000` (Next), `5432` (Postgres), `6379` (Redis) din orice sursă externă | P0 |
| Postgres & Redis: `bind 127.0.0.1` — nu ascultă pe interfața de rețea deloc | P0 |
| Outbound: ideal allowlist (SMTP, PSP, S3, update-uri, Cloudflare) — realist măcar loghează | P2 |
| Regulile de firewall documentate și versionate (script `netsh advfirewall` / PowerShell) | P1 |

### 8.3 Bază de date PostgreSQL — hardening
| Măsură | Prio |
|---|---|
| `listen_addresses = 'localhost'` — doar loopback | P0 |
| User aplicație **fără** `SUPERUSER`, `CREATEDB`, `CREATEROLE`; doar `CONNECT` + DML pe schema aplicației | P0 |
| Parolă DB lungă, unică, în `.env` (nu în `pg_hba` trust) | P0 |
| `pg_hba.conf`: `scram-sha-256`, doar `127.0.0.1/32`, fără `trust`, fără `md5` | P0 |
| SSL local opțional; obligatoriu dacă vreodată DB e pe altă mașină | P1 |
| `log_connections`, `log_disconnections`, `log_statement = 'ddl'`, `log_min_duration_statement` (query lente = posibil abuz/DoS) | P1 |
| Backup-uri criptate (vezi §8.7); `pg_dump` zilnic + WAL archiving pt. PITR | P0 |
| `statement_timeout` + `idle_in_transaction_session_timeout` — anti-DoS prin conexiuni blocate | P1 |
| Extensii minime; fără `dblink`/`postgres_fdw` dacă nu e nevoie (anti-SSRF din DB) | P1 |
| Versiune suportată, patch-uri aplicate | P0 |
| Rulează în container Docker cu resurse limitate + volum dedicat, sau ca serviciu Windows cu cont restrâns | P1 |

### 8.4 Redis — hardening
**Stare:** memory menționează container Docker `medusa-redis`.
| Măsură | Prio |
|---|---|
| `bind 127.0.0.1` + `protected-mode yes` | P0 |
| `requirepass <parolă lungă>` — **chiar și pe localhost** (proces compromis, alt user) | P0 |
| `port` non-default opțional | P2 |
| `rename-command FLUSHALL ""`, `FLUSHDB ""`, `CONFIG ""`, `DEBUG ""`, `KEYS ""` — dezactivează comenzi periculoase | P1 |
| Nu expune portul containerului pe `0.0.0.0` — `127.0.0.1:6379:6379`, nu `6379:6379` | P0 |
| `maxmemory` + `maxmemory-policy` — anti-OOM al PC-ului | P1 |
| Persistență: dacă Redis ține sesiuni/queue, activează AOF; altfel acceptă pierderea | P2 |
| Update imagine Docker regulat | P1 |

### 8.5 Docker (dacă backend/DB/Redis rulează containerizat)
| Măsură | Prio |
|---|---|
| Containere **fără** `--privileged`, fără `--network host` | P0 |
| Port mapping doar pe `127.0.0.1` | P0 |
| `read-only` rootfs unde se poate + volume explicite | P1 |
| User non-root în container (`USER node`) | P1 |
| `--cap-drop ALL` + adaugă doar ce trebuie | P1 |
| `--memory`, `--cpus`, `--pids-limit` pe fiecare container (protejează PC-ul de un container scăpat) | P1 |
| Imagini pinned pe digest (`@sha256:...`), nu `:latest` | P1 |
| Scanare imagini (`docker scout` / Trivy) | P1 |
| `restart: unless-stopped` + healthcheck | P0 |
| Docker Desktop update la zi; sau Docker Engine pe WSL2 | P1 |
| Secretele **nu** în `docker-compose.yml` commit-uit — `.env` ne-versionat sau Docker secrets | P0 |
| Log driver cu rotație (`max-size`, `max-file`) — anti umplere disc | P1 |

### 8.6 Reverse proxy & TLS
| Măsură | Detaliu | Prio |
|---|---|---|
| **Reverse proxy în față** (Caddy recomandat — HTTPS automat; sau nginx; sau IIS ARR) | Termină TLS, adaugă security headers global, rate-limit, buffering, `client_max_body_size` | P0 |
| **HTTPS obligatoriu**, redirect 80→443 | Let's Encrypt via Caddy/Certbot; auto-renew | P0 |
| TLS 1.2+ only, cipher suite modern, OCSP stapling | | P1 |
| Headere de securitate injectate în proxy (acoperă și Admin-ul, §6.1) | | P0 |
| `Host` header validation — respinge cereri cu Host necunoscut (anti cache-poisoning, host-header injection) | | P1 |
| Timeouts (read/write/idle) + limită body → anti slowloris / DoS | | P1 |
| Dacă folosești **Cloudflare**: proxy-ul acceptă **doar** conexiuni de la [range-urile Cloudflare](https://www.cloudflare.com/ips/) (firewall §8.2) — altfel oricine lovește IP-ul direct și ocolește WAF-ul | | P0 |
| **Cloudflare Tunnel (cloudflared)** — alternativă superioară: PC-ul nu are **niciun** port deschis spre internet, tunelul iese outbound la Cloudflare | | P0/P1 |
| Ascunde versiunile (server tokens off) | | P1 |

### 8.7 Backup & Disaster Recovery
| Măsură | Detaliu | Prio |
|---|---|---|
| **Regula 3-2-1** | 3 copii, 2 medii, 1 offsite/offline | P0 |
| **Backup Postgres zilnic** | `pg_dump` criptat (GPG / age) + test de restore lunar | P0 |
| **WAL archiving / PITR** | Recuperare la minut, nu doar la „ieri" | P1 |
| **Backup fișiere** | uploads/, `facturi/`, `.env` (criptat separat, în password manager / kdbx) | P0 |
| **Offsite** | S3/Backblaze B2/rsync.net criptat client-side; sau disc extern rotit fizic | P0 |
| **Offline / immutable** | Cel puțin o copie pe care ransomware-ul nu o poate atinge: object lock S3, disc deconectat, sau versiuni imutabile. **Critic** pt. PC Windows | P0 |
| **Backup-urile NU pe același disc / același cont** cu producția | | P0 |
| **Restore drill** | Simulează „PC-ul a murit" trimestrial: cât durează să fii live pe alt hardware? Documentează pașii | P1 |
| **Runbook de recuperare** | Pas cu pas: OS, Node, pnpm, env, DB restore, DNS repointing | P1 |
| Retenție backup: 7 zilnice, 4 săptămânale, 12 lunare | | P1 |
| Alertă dacă un backup a eșuat / nu s-a făcut de 24h | | P0 |
| UPS (sursă neîntreruptibilă) + shutdown grațios → evită corupția DB la pană de curent | | P1 |

### 8.8 Disponibilitate / reziliență (un singur PC)
| Măsură | Detaliu | Prio |
|---|---|---|
| **Process manager** | PM2 (`pm2-windows-startup`) sau NSSM — rulează Node ca serviciu, auto-restart la crash, la reboot | P0 |
| **Healthcheck + auto-restart** | endpoint `/health`; watchdog extern (UptimeRobot / Cloudflare Health Check / cron local) | P0 |
| **Limite resurse per proces** | evită ca un memory leak să înghețe tot PC-ul | P1 |
| **Cloudflare cache + "Always Online"** | servește pagini din cache dacă originul cade | P1 |
| **Maintenance page** | Cloudflare Worker / pagină statică când faci deploy | P2 |
| **Plan de failover** | al doilea PC / VPS mic pe standby cu restore automat? (opțional, dar „paranoia") | P2 |
| **Monitorizare disc** | alertă la 80% ocupare (loguri, backupuri, uploads umplu discul → DB crash) | P0 |
| **Monitorizare temperatură / SMART** | disc pe moarte = pierdere date | P1 |

### 8.9 Rețea
| Măsură | Prio |
|---|---|
| PC-ul serverului pe VLAN/subrețea separată de rețeaua personală/de birou | P1 |
| Router: firmware la zi, parolă admin schimbată, UPnP dezactivat, fără port forwarding decât strict necesar (ideal **zero**, cu Cloudflare Tunnel) | P0 |
| IP static intern + rezervare DHCP | P1 |
| DNS: DNSSEC pe domeniu, registrar cu 2FA + registrar lock | P0 |
| Fără WiFi pentru server — cablu | P2 |
| Segmentare: dacă e compromis PC-ul, nu ajunge la NAS/alte device-uri | P1 |

### 8.10 Analytics self-host (Umami — task 17)

| Măsură | Stare curentă | Prio |
|---|---|---|
| Zero third-party — analytics rulează local (Docker `umami` + `umami-db`) | ✅ | — |
| Umami fără port public (doar `127.0.0.1:3000` pe loopback pentru procesele de pe host); browserul intră prin nginx | ✅ | — |
| `umami-db` (Postgres) izolat de baza Medusa, fără port pe host, volum dedicat | ✅ | — |
| Secrete Umami (`UMAMI_APP_SECRET`, `UMAMI_DB_PASSWORD`, `UMAMI_USERNAME/PASSWORD`) doar în `.env` gitignored, folosite server-side | ✅ | — |
| Schimbă parola default `admin`/`umami` + actualizează `UMAMI_PASSWORD` | ❌ default | P1 |
| SSO bridge: `/admin/analytics/sso` gated de sesiunea admin; token în URL fragment (nu în loguri); `sso.html` validează token înainte de stocare | ✅ | — |
| **La HTTPS/domeniu real:** token-ul SSO ajunge în history + `localStorage` pe subdomeniul analytics — de mutat pe cookie `HttpOnly` pe domeniu părinte comun | de făcut la migrare | P1 |
| Umami nu pune cookie-uri de tracking → fără consimțământ cookie necesar | ✅ | — |
| `data-do-not-track="true"` pe scriptul din storefront (respectă DNT) | ✅ | — |

---

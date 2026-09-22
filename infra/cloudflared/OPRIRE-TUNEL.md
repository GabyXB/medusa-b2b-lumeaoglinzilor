# Oprirea Cloudflare Tunnel (cloudflared)

Cum întrerupi legătura dintre Cloudflare și proiect — util înainte de a închide
PC-ul, sau oricând vrei ca `lumeaoglinzilor.com` să nu mai răspundă (fără să
umbli la DNS sau la nginx).

## Dacă `cloudflared` rulează ca serviciu Windows (instalare recomandată, pornește automat la boot)

Oprire (rămâne instalat, repornește automat la următorul boot al PC-ului dacă
nu schimbi și tipul de pornire):

```powershell
sc.exe stop Cloudflared
```

sau, dacă ai `nssm` / `cloudflared` gestionat prin el:

```powershell
nssm stop Cloudflared
```

Verificare că s-a oprit (nu mai listează `RUNNING`):

```powershell
sc.exe query Cloudflared
```

### Ca tunelul să NU mai pornească automat la următoarea repornire a PC-ului

```powershell
sc.exe config Cloudflared start= demand
```

(`demand` = pornire manuală; revii la automat cu `start= auto`). Asta e util
dacă vrei ca site-ul să fie offline ori de câte ori PC-ul e oprit/repornit,
fără să dezinstalezi nimic.

### Dezinstalare completă a serviciului (dacă renunți definitiv la cloudflared pe acest PC)

```powershell
cloudflared service uninstall
```

## Dacă `cloudflared` rulează manual, într-un terminal (`cloudflared tunnel run ...`)

`Ctrl+C` în fereastra respectivă oprește tunelul imediat. Închiderea PC-ului
oricum omoară procesul, deci în acest mod nu ai nimic special de făcut la
shutdown — dar dacă vrei să-l oprești fără să închizi PC-ul, `Ctrl+C` e tot ce
trebuie.

## Ce se întâmplă pe partea de site cât tunelul e oprit

- DNS-ul din Cloudflare pentru `www.` / `api.` / `panel.` / `analytics.` rămâne
  neschimbat (înregistrările CNAME către tunel nu se șterg singure).
- Vizitatorii vor primi o eroare de conexiune (Cloudflare nu mai are la cine
  să trimită traficul) — **nu** o pagină 502/504 vizibilă cu detalii interne.
- nginx, backend-ul și storefront-ul pot rămâne pornite local fără nicio
  problemă — tunelul e singura punte spre internet; oprirea lui nu afectează
  datele sau starea aplicației.
- La următoarea pornire a tunelului (`cloudflared tunnel run ...` sau
  `sc.exe start Cloudflared`), site-ul devine din nou accesibil imediat, fără
  nicio altă acțiune.

## Referință

Config-ul tunelului: `infra/cloudflared/config.yml`. Decizia de arhitectură
(Cloudflare Tunnel în loc de expunere directă): `planificare_2.md` §C.1, A.2.

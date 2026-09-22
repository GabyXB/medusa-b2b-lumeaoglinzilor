# Backup criptat (securitate §10 secțiunea H)

Backup zilnic local, criptat cu [`age`](https://github.com/FiloSottile/age): Postgres
(`medusa-b2b`) + `backend/static/` (uploads) + `facturi/` + `backend/.env`.

**Scop curent (2026-09-12):** doar date de test pe acest PC — versiune redusă, **fără
offsite** (regula 3-2-1 nu e completă) și **fără automatizare pornită** (Task Scheduler
creat, dezactivat — vezi `rollback/27-backup-encrypted-h.md`). De completat la migrarea
pe PC-ul de producție (`server.md`) sau când apar date reale.

## Cheia de criptare

- **Publică** (poate fi expusă oriunde, e hardcodată în `backup.ps1`):
  `age1445n03jaytg3nc0k6yttz5kcff7zlhryu3tzs9sw8ertlkjuu5rq9phnyw`
- **Privată**: `C:\Users\pavel\.backup-keys\medusa-b2b-age-key.txt` — **NU e în acest
  repo**, permisiuni restrânse doar la contul curent (`icacls`). **De mutat într-un
  password manager** (când owner-ul instalează unul, §10 secțiunea A) sau copiat pe un
  disc extern separat — dacă se pierde acest fișier, backup-urile existente devin
  irecuperabile.

## Rulare manuală

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File infra\backup\backup.ps1
```

Rezultat: `C:\Users\pavel\medusa-backups\medusa-backup-<timestamp>.zip.age` +
log în `C:\Users\pavel\medusa-backups\backup.log`. Fișierele necriptate intermediare
sunt șterse la final (chiar și la eroare, prin `catch`).

## Restore (test sau recuperare reală)

```powershell
# 1. Decriptare
$AgeBin = "C:\Users\pavel\AppData\Local\Microsoft\WinGet\Packages\FiloSottile.age_Microsoft.Winget.Source_8wekyb3d8bbwe\age\age.exe"
& $AgeBin -d -i "C:\Users\pavel\.backup-keys\medusa-b2b-age-key.txt" -o restore.zip medusa-backup-<timestamp>.zip.age

# 2. Dezarhivare
Expand-Archive restore.zip -DestinationPath restore-test

# 3. Restore SQL - NICIODATA direct peste baza de productie fara sa verifici intai
#    (creeaza o baza noua de test, nu suprascrie medusa-b2b in continuare):
docker exec -i medusa-postgres psql -U postgres -c "CREATE DATABASE medusa_restore_test;"
Get-Content restore-test\medusa-b2b.sql | docker exec -i medusa-postgres psql -U postgres -d medusa_restore_test
# apoi verifica: docker exec medusa-postgres psql -U postgres -d medusa_restore_test -c "\dt"
# curatenie: docker exec medusa-postgres psql -U postgres -c "DROP DATABASE medusa_restore_test;"
```

Fișierele (`static/`, `facturi/`, `backend.env`) sunt direct în `restore-test\files\`
după dezarhivare, fără pas suplimentar.

**Un restore de test real (nu doar citirea acestui doc) rămâne de făcut de owner** —
checklist §10 secțiunea H îl cere explicit înainte de „GO".

## Activare automatizare (Task Scheduler)

Task-ul `MedusaB2B-DailyBackup` există dar e **dezactivat** (decizie owner, date doar
de test momentan). Pentru activare:

```powershell
Enable-ScheduledTask -TaskName "MedusaB2B-DailyBackup"
```

Pentru dezactivare (dacă a fost activat și trebuie oprit temporar):

```powershell
Disable-ScheduledTask -TaskName "MedusaB2B-DailyBackup"
```

## Ce lipsește încă din secțiunea H (checklist)

- Offsite / copie offline (disc extern sau cloud) — decizie owner, amânată.
- Alertă automată dacă backup-ul eșuează / lipsește 24h (I — alerte, încă neimplementat).
- Process manager (PM2/NSSM) + uptime monitoring extern — restul secțiunii H/8.8,
  neatinse în această sesiune.
- Retenție pe termen lung (7 zilnice/4 săptămânale/12 lunare) — acum doar 7 zilnice,
  fără eșalonare săptămânală/lunară (P1, nu blochează).

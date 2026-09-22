# Backup zilnic criptat: Postgres (medusa-b2b) + backend/static (uploads) + facturi/ + backend/.env
# Sursa: securitate/10-owner-ops-checklist.md sectiunea H. Detalii + restore: infra/backup/README.md
#
# Rulare manuala:
#   powershell -NoProfile -ExecutionPolicy Bypass -File infra\backup\backup.ps1
#
# Rulare automata: Task Scheduler "MedusaB2B-DailyBackup" (creat, dezactivat -
# vezi rollback/27-backup-encrypted-h.md pentru cum il activezi).

$ErrorActionPreference = "Stop"

$RepoRoot = "C:\Users\pavel\Documents\e-commerce_abel\medusa-b2b-for-railway-main"
$BackupRoot = "C:\Users\pavel\medusa-backups"
$AgePublicKey = "age1445n03jaytg3nc0k6yttz5kcff7zlhryu3tzs9sw8ertlkjuu5rq9phnyw"
$AgeBin = "C:\Users\pavel\AppData\Local\Microsoft\WinGet\Packages\FiloSottile.age_Microsoft.Winget.Source_8wekyb3d8bbwe\age\age.exe"
$RetentionDays = 7

$Timestamp = Get-Date -Format "yyyy-MM-dd_HHmmss"
New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
$WorkDir = Join-Path $BackupRoot "tmp_$Timestamp"
New-Item -ItemType Directory -Force -Path $WorkDir | Out-Null

$LogFile = Join-Path $BackupRoot "backup.log"
function Write-Log($msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg"
  Add-Content -Path $LogFile -Value $line
  Write-Host $line
}

# Alerta minima (securitate/10 sectiunea I) - citeste token/chat id direct din
# backend/.env (scriptul ruleaza standalone, fara env-ul Node incarcat).
function Send-TelegramAlert($msg) {
  try {
    $envPath = Join-Path $RepoRoot "backend\.env"
    if (-not (Test-Path $envPath)) { return }
    $envContent = Get-Content $envPath
    $token = ($envContent | Where-Object { $_ -match '^TELEGRAM_BOT_TOKEN=' }) -replace '^TELEGRAM_BOT_TOKEN=', ''
    $chatId = ($envContent | Where-Object { $_ -match '^TELEGRAM_CHAT_ID=' }) -replace '^TELEGRAM_CHAT_ID=', ''
    if (-not $token -or -not $chatId) { return }
    $body = @{ chat_id = $chatId; text = $msg } | ConvertTo-Json
    Invoke-RestMethod -Uri "https://api.telegram.org/bot$token/sendMessage" -Method Post -ContentType "application/json" -Body $body | Out-Null
  } catch {
    # O alerta esuata nu trebuie sa strice fluxul de backup.
  }
}

try {
  Write-Log "=== Backup start ($Timestamp) ==="

  if (-not (Test-Path $AgeBin)) { throw "age.exe not found at $AgeBin" }

  # 1. Postgres dump (prin docker exec - fara sa expuna parola in afara containerului)
  $SqlDump = Join-Path $WorkDir "medusa-b2b.sql"
  docker exec medusa-postgres pg_dump -U postgres -d medusa-b2b --no-owner --no-privileges | Out-File -Encoding utf8 $SqlDump
  if ($LASTEXITCODE -ne 0) { throw "pg_dump a esuat (exit code $LASTEXITCODE)" }
  if ((Get-Item $SqlDump).Length -eq 0) { throw "pg_dump a produs un fisier gol" }

  # 2. Fisiere: uploads locale, facturi, .env
  $FilesDir = Join-Path $WorkDir "files"
  New-Item -ItemType Directory -Force -Path $FilesDir | Out-Null
  Copy-Item -Recurse -Force (Join-Path $RepoRoot "backend\static") (Join-Path $FilesDir "static")
  $FacturiDir = Join-Path $RepoRoot "facturi"
  if (Test-Path $FacturiDir) {
    Copy-Item -Recurse -Force $FacturiDir (Join-Path $FilesDir "facturi")
  }
  Copy-Item -Force (Join-Path $RepoRoot "backend\.env") (Join-Path $FilesDir "backend.env")

  # 3. Arhiveaza tot intr-un singur .zip
  $ZipPath = Join-Path $WorkDir "medusa-backup-$Timestamp.zip"
  Compress-Archive -Path (Join-Path $WorkDir "*") -DestinationPath $ZipPath -Force

  # 4. Cripteaza cu age (doar cheia publica e in acest script; privata ramane in .backup-keys/)
  $EncryptedPath = Join-Path $BackupRoot "medusa-backup-$Timestamp.zip.age"
  & $AgeBin -r $AgePublicKey -o $EncryptedPath $ZipPath
  if ($LASTEXITCODE -ne 0) { throw "age encryption a esuat (exit code $LASTEXITCODE)" }

  $sizeKb = [math]::Round((Get-Item $EncryptedPath).Length / 1KB, 1)
  Write-Log "Backup criptat OK: $EncryptedPath ($sizeKb KB)"

  # 5. Curatenie - fisierele necriptate nu raman niciodata pe disc
  Remove-Item -Recurse -Force $WorkDir

  # 6. Retentie: sterge backup-urile mai vechi de $RetentionDays zile
  Get-ChildItem $BackupRoot -Filter "medusa-backup-*.zip.age" |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
    ForEach-Object {
      Write-Log "Sterg backup vechi: $($_.Name)"
      Remove-Item $_.FullName -Force
    }

  Write-Log "=== Backup OK ==="
}
catch {
  Write-Log "=== Backup FAILED: $_ ==="
  Send-TelegramAlert "[Medusa B2B] Backup ESUAT ($Timestamp): $_"
  if (Test-Path $WorkDir) { Remove-Item -Recurse -Force $WorkDir -ErrorAction SilentlyContinue }
  exit 1
}

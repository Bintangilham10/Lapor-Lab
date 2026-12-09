# Backs up the PostgreSQL database and the evidence images into backups\<timestamp>.
# Run from the project folder while the db container is running: powershell -File scripts\backup.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$target = Join-Path $root "backups\$stamp"
New-Item -ItemType Directory -Force $target | Out-Null

# The dump is written inside the container and copied out, because PowerShell 5.1 re-encodes
# redirected binary output and would corrupt it.
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/laporlab.dump'
if ($LASTEXITCODE -ne 0) { throw 'pg_dump gagal. Pastikan container db berjalan.' }
docker compose cp db:/tmp/laporlab.dump (Join-Path $target 'laporlab.dump')
if ($LASTEXITCODE -ne 0) { throw 'Gagal menyalin hasil dump dari container.' }
docker compose exec -T db rm -f /tmp/laporlab.dump | Out-Null

$uploads = Join-Path $root 'storage\uploads'
$files = Get-ChildItem $uploads -File | Where-Object Name -ne '.gitkeep'
if ($files) { Compress-Archive -Path $files.FullName -DestinationPath (Join-Path $target 'uploads.zip') }

Write-Output "Backup tersimpan di $target ($(@($files).Count) berkas bukti)."
Write-Output 'Isinya data laporan asli: salin ke drive terenkripsi, jangan ke folder publik atau Git.'

# Reconcilia counts nightly – Fase 4
# Programar con Task Scheduler cada hora
param(
  [string]$PostgresUrl = "postgresql://egresados:egresados_secret@localhost:5432/egresados_hex",
  [string]$MongoUrl = "mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO"
)

Write-Host "── Reconciliación Fase 4 $(Get-Date) ──" -ForegroundColor Cyan
& python "$PSScriptRoot\verify_dual_write.py" --mongo-url $MongoUrl --postgres-url $PostgresUrl
if ($LASTEXITCODE -ne 0) { Write-Host "⚠️ Reconciliación con diferencias" -ForegroundColor Yellow; exit 1 }
Write-Host "✅ OK" -ForegroundColor Green

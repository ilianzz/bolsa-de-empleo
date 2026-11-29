# Verifica Fase 0 – Health checks hexagonales
param(
  [string]$Gateway = "http://localhost:8081",
  [string]$S1 = "http://localhost:8000",
  [string]$S2 = "http://localhost:8001",
  [string]$S3 = "http://localhost:8002"
)

function Check($url, $label) {
  try {
    $r = Invoke-RestMethod -Uri $url -TimeoutSec 5
    Write-Host "✅ $label → $($r.status) $($r.service) v$($r.version)" -ForegroundColor Green
    return $true
  } catch {
    Write-Host "❌ $label → $($_.Exception.Message)" -ForegroundColor Red
    return $false
  }
}

Write-Host "`n── Verificando Fase 0 Hexagonal ──" -ForegroundColor Cyan
$ok = $true
$ok = (Check "$Gateway/health" "Gateway :8081") -and $ok
$ok = (Check "$S1/health" "S1 CORE :8000") -and $ok
$ok = (Check "$S2/api/v1/connect/health" "S2 CONNECT :8001") -and $ok
$ok = (Check "$S3/health" "S3 INSIGHT :8002") -and $ok
$ok = (Check "$Gateway/api/v1/core/health" "Gateway→S1") -and $ok
$ok = (Check "$Gateway/api/v1/connect/health" "Gateway→S2") -and $ok
$ok = (Check "$Gateway/api/v1/insight/health" "Gateway→S3") -and $ok

if ($ok) { Write-Host "`n🎉 Fase 0 OK – todos los servicios saludables" -ForegroundColor Green; exit 0 }
else { Write-Host "`n⚠️ Algunos checks fallaron – revisa docker compose logs" -ForegroundColor Yellow; exit 1 }

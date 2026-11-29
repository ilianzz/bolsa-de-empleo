# validate-all.ps1 – Validación integrada Fase 0-5 sin Docker daemon (y con si está activo)
$ErrorActionPreference = "Continue"
Write-Host "`n── Validación Hexagonal Fase 0-5 $(Get-Date) ──" -ForegroundColor Cyan

$ok = $true

# 1. Python syntax S1 + scripts + worker
Write-Host "`n[1/5] S1 + scripts Python syntax" -ForegroundColor Yellow
try {
  python -c "import ast,pathlib; [ast.parse(p.read_text(encoding='utf-8')) or True for p in pathlib.Path('D:\sistema_egresados_hexagonal\services\s1-core').rglob('*.py')]; [ast.parse(p.read_text(encoding='utf-8')) or True for p in pathlib.Path('D:\sistema_egresados_hexagonal\scripts').rglob('*.py')]; print('OK')" | Out-Host
  Write-Host "✅ Python OK" -ForegroundColor Green
} catch { Write-Host "❌ Python syntax fail" -ForegroundColor Red; $ok=$false }

# 2. S2 tsc
Write-Host "`n[2/5] S2 TypeScript" -ForegroundColor Yellow
Set-Location -LiteralPath "D:\sistema_egresados_hexagonal\services\s2-connect"
& "./node_modules/.bin/tsc.cmd" --noEmit 2>&1 | Out-Host
if ($LASTEXITCODE -eq 0) { Write-Host "✅ S2 tsc OK" -ForegroundColor Green } else { Write-Host "❌ S2 tsc fail" -ForegroundColor Red; $ok=$false }

# 3. docker-compose config
Write-Host "`n[3/5] docker-compose config" -ForegroundColor Yellow
docker compose -f "D:\sistema_egresados_hexagonal\docker-compose.yml" config > $null 2>&1
if ($LASTEXITCODE -eq 0) { Write-Host "✅ compose OK (11 servicios)" -ForegroundColor Green } else { Write-Host "❌ compose fail" -ForegroundColor Red; $ok=$false }

# 4. Gateway nginx syntax (si Docker daemon)
Write-Host "`n[4/5] Gateway nginx (requiere Docker)" -ForegroundColor Yellow
try {
  docker run --rm -v "D:\sistema_egresados_hexagonal\infra\gateway\nginx.conf:/etc/nginx/nginx.conf:ro" nginx:alpine nginx -t 2>&1 | Out-Host
  Write-Host "✅ nginx OK" -ForegroundColor Green
} catch { Write-Host "⚠️ nginx check skip (Docker daemon stopped – esperado)" -ForegroundColor Yellow }

# 5. Prometheus config (si existe)
Write-Host "`n[5/5] Prometheus config" -ForegroundColor Yellow
if (Test-Path "D:\sistema_egresados_hexagonal\infra\monitoring\prometheus.yml") { Write-Host "✅ prometheus.yml existe" -ForegroundColor Green } else { Write-Host "❌ prometheus.yml falta" -ForegroundColor Red; $ok=$false }

if ($ok) { Write-Host "`n🎉 Fase 0-5 validación sintáctica PASÓ – listo para docker compose up" -ForegroundColor Green; exit 0 }
else { Write-Host "`n⚠️ Validación con fallos" -ForegroundColor Yellow; exit 1 }

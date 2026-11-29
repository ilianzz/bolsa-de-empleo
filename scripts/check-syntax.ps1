# Verifica sintaxis de todos los servicios Fase 0 sin Docker
Write-Host "── S1 Python syntax ──" -ForegroundColor Cyan
python -m py_compile (Get-ChildItem -Recurse -LiteralPath "D:\sistema_egresados_hexagonal\services\s1-core" -Filter *.py | ForEach-Object FullName) 2>&1 | Out-String
# alternative ast check done earlier

Write-Host "`n── S2 TypeScript ──" -ForegroundColor Cyan
Set-Location -LiteralPath "D:\sistema_egresados_hexagonal\services\s2-connect"
& "$pwd\node_modules\.bin\tsc.cmd" --noEmit
if ($LASTEXITCODE -eq 0) { Write-Host "✅ S2 tsc OK" -ForegroundColor Green } else { Write-Host "❌ S2 tsc fail" -ForegroundColor Red }

Write-Host "`n── Docker compose config ──" -ForegroundColor Cyan
docker compose -f "D:\sistema_egresados_hexagonal\docker-compose.yml" config > $null
if ($LASTEXITCODE -eq 0) { Write-Host "✅ docker-compose.yml válido" -ForegroundColor Green } else { Write-Host "❌ compose inválido" -ForegroundColor Red }

Write-Host "`n── Gateway nginx syntax ──" -ForegroundColor Cyan
docker run --rm -v "D:\sistema_egresados_hexagonal\infra\gateway\nginx.conf:/etc/nginx/nginx.conf:ro" nginx:alpine nginx -t 2>&1 | Out-String -Width 400

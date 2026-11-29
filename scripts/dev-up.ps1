# Levanta infra Fase 0 para desarrollo local (sin build de servicios)
# Útil si quieres correr S1/S2/S3 con uvicorn/nest/go run local

Write-Host "── Levantando infra hexagonal (postgres, mongo, redis, rabbitmq, gateway) ──" -ForegroundColor Cyan
docker compose up -d postgres mongo redis rabbitmq --wait
if ($LASTEXITCODE -ne 0) { Write-Error "Fallo infra"; exit 1 }

Write-Host "`nInfra lista:" -ForegroundColor Green
docker compose ps
Write-Host "`nPara correr servicios en local:"
Write-Host "  S1: cd services/s1-core; uvicorn app.main:app --reload --port 8000"
Write-Host "  S2: cd services/s2-connect; npm run dev"
Write-Host "  S3: cd services/s3-insight; go run ./cmd/server"
Write-Host "`nO todo dockerizado: docker compose up -d --build"

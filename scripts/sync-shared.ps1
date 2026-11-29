# Sincroniza libs/shared entre servicios (SSOT)
# Uso: .\scripts\sync-shared.ps1
Copy-Item -Path "D:\sistema_egresados_hexagonal\libs\shared\enums.py" -Destination "D:\sistema_egresados_hexagonal\services\s1-core\libs\shared\enums.py" -Force
Copy-Item -Path "D:\sistema_egresados_hexagonal\libs\shared\events.py" -Destination "D:\sistema_egresados_hexagonal\services\s1-core\libs\shared\events.py" -Force
Copy-Item -Path "D:\sistema_egresados_hexagonal\libs\shared\dto.py" -Destination "D:\sistema_egresados_hexagonal\services\s1-core\libs\shared\dto.py" -Force
Copy-Item -Path "D:\sistema_egresados_hexagonal\libs\shared\enums.ts" -Destination "D:\sistema_egresados_hexagonal\services\s2-connect\libs\shared\enums.ts" -Force
Copy-Item -Path "D:\sistema_egresados_hexagonal\libs\shared\events.ts" -Destination "D:\sistema_egresados_hexagonal\services\s2-connect\libs\shared\events.ts" -Force
Write-Host "✅ Shared synced" -ForegroundColor Green

# JAPHub - Tudo na mesma URL (http://localhost:5175)
# Um único endereço: login e cliques nos ícones levam ao app correto

$ErrorActionPreference = 'Stop'
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " JAPHub - Modo unificado (uma URL)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1) Backend (porta 3001)
Write-Host "[1/9] Backend (3001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\backend'; `$env:PORT='3001'; Write-Host 'Backend em http://localhost:3001' -ForegroundColor Green; npx ts-node src/index.ts"
)
Start-Sleep -Seconds 2

# 2) Auth-app na 5177 (o proxy encaminha 5175 -> 5177)
Write-Host "[2/9] Auth-app (5177)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\auth-app'; `$env:PORT='5177'; Write-Host 'Auth em http://localhost:5177' -ForegroundColor Magenta; npm run dev"
)
Start-Sleep -Seconds 2

# 3) Sistema Admin na 3000 com base /admin (PUBLIC_URL para assets, REACT_APP_BASE_PATH para o cliente)
Write-Host "[3/9] Admin do Sistema (3000, base /admin)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\sistema_admin'; `$env:PUBLIC_URL='/admin'; `$env:REACT_APP_BASE_PATH='/admin'; `$env:PORT='3000'; Write-Host 'Sistema Admin em http://localhost:3000 (base /admin)' -ForegroundColor Blue; npm start"
)
Start-Sleep -Seconds 2

# 4) Dashboard (5173, base /dashboard)
Write-Host "[4/9] Dashboard (5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\dashboard-app'; Write-Host 'Dashboard em http://localhost:5173' -ForegroundColor Cyan; npm run dev"
)
Start-Sleep -Seconds 2

# 5) Submission (5174, base /submission)
Write-Host "[5/9] Submission (5174)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\submission-app'; Write-Host 'Submission em http://localhost:5174' -ForegroundColor Green; npm run dev"
)
Start-Sleep -Seconds 2

# 6) JAPFinance (5176, base /japfinance)
Write-Host "[6/9] JAPFinance (5176)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\japfinance-app'; Write-Host 'JAPFinance em http://localhost:5176' -ForegroundColor DarkCyan; npm run dev"
)
Start-Sleep -Seconds 2

# 7) JAPLog / japfleet (5178, base /japfleet)
Write-Host "[7/9] JAPLog / japfleet (5178)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\japfleet'; Write-Host 'JAPLog em http://localhost:5178/japfleet' -ForegroundColor DarkYellow; npm run dev"
)
Start-Sleep -Seconds 2

# 8) JapStation (5179, base /japstation)
Write-Host "[8/9] JapStation (5179)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath\japstation-app'; Write-Host 'JapStation em http://localhost:5179/japstation' -ForegroundColor DarkMagenta; npm run dev"
)
Start-Sleep -Seconds 2

# 9) Proxy na 5175 (única URL para o usuário)
Write-Host "[9/9] Proxy unificado (5175)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath'; Write-Host 'Proxy JAPHub - use http://localhost:5175' -ForegroundColor Yellow; node proxy-server.js"
)

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host " Tudo rodando. Use UMA URL:" -ForegroundColor Green
Write-Host "   http://localhost:5175" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Green
Write-Host " Login: http://localhost:5175/login" -ForegroundColor Gray
Write-Host " Módulos: http://localhost:5175/apps" -ForegroundColor Gray
Write-Host " Clique nos ícones e você será encaminhada ao app correto." -ForegroundColor Gray
Write-Host ""
Write-Host " Aguarde ~1 minuto para todos os servidores subirem." -ForegroundColor Yellow
Write-Host " Para parar: feche as janelas ou execute .\stop-all.ps1" -ForegroundColor Red
Write-Host ""
Read-Host "Pressione Enter para fechar esta janela (serviços continuam rodando)"

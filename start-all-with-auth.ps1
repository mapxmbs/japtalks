# Script para iniciar TODOS os apps do JAPHub (incluindo Auth-App)
# Executa em modo background, mantendo uma única janela do PowerShell

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Iniciando JAPHub com Auth-App, JAPFinance e Vehicle" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Verificar se Node.js está instalado
try {
    $nodeVersion = node --version
    Write-Host "Node.js detectado: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "Node.js nao encontrado! Por favor, instale Node.js primeiro." -ForegroundColor Red
    Read-Host "Pressione Enter para sair"
    exit 1
}

Write-Host ""
Write-Host "Iniciando servicos..." -ForegroundColor Yellow
Write-Host ""

# Obter caminho base do script (usa caminhos relativos)
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# Backend (porta 3001)
Write-Host "[1/7] Backend (porta 3001)..." -ForegroundColor Cyan
$backendPath = Join-Path $scriptPath "backend"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$backendPath'; Write-Host 'Backend rodando em http://localhost:3001' -ForegroundColor Green; npx ts-node src/index.ts"
)

Start-Sleep -Seconds 3

# Auth-App (porta 5175) - Login Único
Write-Host "[2/7] Auth-App - Login Unico (porta 5175)..." -ForegroundColor Cyan
$authPath = Join-Path $scriptPath "auth-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$authPath'; Write-Host 'Auth-App rodando em http://localhost:5175' -ForegroundColor Magenta; npm run dev"
)

Start-Sleep -Seconds 2

# Frontend Administrativo (porta 3000)
Write-Host "[3/7] Frontend Administrativo (porta 3000)..." -ForegroundColor Cyan
$frontendPath = Join-Path $scriptPath "sistema_admin"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$frontendPath'; Write-Host 'Frontend rodando em http://localhost:3000' -ForegroundColor Blue; `$env:GENERATE_SOURCEMAP='false'; npm start"
)

Start-Sleep -Seconds 2

# Dashboard App (porta 5173)
Write-Host "[4/7] Dashboard App (porta 5173)..." -ForegroundColor Cyan
$dashboardPath = Join-Path $scriptPath "dashboard-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$dashboardPath'; Write-Host 'Dashboard rodando em http://localhost:5173' -ForegroundColor Yellow; npm run dev"
)

Start-Sleep -Seconds 2

# Submission App (porta 5174)
Write-Host "[5/7] Submission App (porta 5174)..." -ForegroundColor Cyan
$submissionPath = Join-Path $scriptPath "submission-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$submissionPath'; Write-Host 'Submission App rodando em http://localhost:5174' -ForegroundColor Green; npm run dev"
)

Start-Sleep -Seconds 2

# JAPFinance App (porta 5176)
Write-Host "[6/7] JAPFinance App (porta 5176)..." -ForegroundColor Cyan
$financePath = Join-Path $scriptPath "japfinance-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$financePath'; Write-Host 'JAPFinance rodando em http://localhost:5176' -ForegroundColor DarkCyan; npm run dev"
)

Start-Sleep -Seconds 2

# Vehicle App (porta 5177)
Write-Host "[7/7] Vehicle App (porta 5177)..." -ForegroundColor Cyan
$vehiclePath = Join-Path $scriptPath "vehicle-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$vehiclePath'; Write-Host 'Vehicle App rodando em http://localhost:5177' -ForegroundColor DarkYellow; npm run dev"
)

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Todos os servicos iniciados!" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "URLs disponiveis:" -ForegroundColor White
Write-Host "  Login:          http://localhost:5175" -ForegroundColor Magenta
Write-Host "  Frontend Admin: http://localhost:3000" -ForegroundColor Blue
Write-Host "  Dashboard:      http://localhost:5173" -ForegroundColor Yellow
Write-Host "  Submissions:    http://localhost:5174" -ForegroundColor Green
Write-Host "  JAPFinance:     http://localhost:5176" -ForegroundColor DarkCyan
Write-Host "  Vehicle:        http://localhost:5177" -ForegroundColor DarkYellow
Write-Host "  Backend API:    http://localhost:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "IMPORTANTE: Comece acessando http://localhost:5175 (Login Unico)" -ForegroundColor Yellow
Write-Host ""
Write-Host "Credenciais de teste:" -ForegroundColor White
Write-Host "  Admin:  admin@japura.com.br  / admin123" -ForegroundColor Gray
Write-Host "  Teste:  teste@japura.com.br  / teste123" -ForegroundColor Gray
Write-Host ""
Write-Host "Para parar todos os servicos:" -ForegroundColor Red
Write-Host "   Execute: .\stop-all.ps1" -ForegroundColor Red
Write-Host ""
Read-Host "Pressione Enter para fechar esta janela (os servicos continuarao rodando)"

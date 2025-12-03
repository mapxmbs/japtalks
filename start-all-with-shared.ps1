# Script para iniciar TODOS os apps do JAPHub (incluindo Shared em watch mode)
# Executa em modo background, mantendo janelas separadas do PowerShell

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Iniciando JAPHub Completo" -ForegroundColor Cyan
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

# Obter caminho base do script
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# [0/6] Shared - Watch Mode (compilação automática)
Write-Host "[0/6] Shared Library - Watch Mode..." -ForegroundColor Magenta
$sharedPath = Join-Path $scriptPath "shared"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$sharedPath'; Write-Host 'Shared em Watch Mode - Compilacao Automatica' -ForegroundColor Magenta; npm run dev"
)

Start-Sleep -Seconds 3

# [1/6] Backend (porta 3001)
Write-Host "[1/6] Backend (porta 3001)..." -ForegroundColor Cyan
$backendPath = Join-Path $scriptPath "backend"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$backendPath'; Write-Host 'Backend rodando em http://localhost:3001' -ForegroundColor Green; npx ts-node src/index-simple.ts"
)

Start-Sleep -Seconds 3

# [2/6] Auth-App (porta 5175) - Login Único
Write-Host "[2/6] Auth-App - Login Unico (porta 5175)..." -ForegroundColor Cyan
$authPath = Join-Path $scriptPath "auth-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$authPath'; Write-Host 'Auth-App rodando em http://localhost:5175' -ForegroundColor Magenta; npm run dev"
)

Start-Sleep -Seconds 2

# [3/6] Frontend Administrativo (porta 3000)
Write-Host "[3/6] Frontend Administrativo (porta 3000)..." -ForegroundColor Cyan
$frontendPath = Join-Path $scriptPath "frontend"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$frontendPath'; Write-Host 'Frontend rodando em http://localhost:3000' -ForegroundColor Blue; `$env:GENERATE_SOURCEMAP='false'; npm start"
)

Start-Sleep -Seconds 2

# [4/6] Dashboard App (porta 5173)
Write-Host "[4/6] Dashboard App (porta 5173)..." -ForegroundColor Cyan
$dashboardPath = Join-Path $scriptPath "dashboard-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$dashboardPath'; Write-Host 'Dashboard rodando em http://localhost:5173' -ForegroundColor Yellow; npm run dev"
)

Start-Sleep -Seconds 2

# [5/6] Submission App (porta 5174)
Write-Host "[5/6] Submission App (porta 5174)..." -ForegroundColor Cyan
$submissionPath = Join-Path $scriptPath "submission-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$submissionPath'; Write-Host 'Submission App rodando em http://localhost:5174' -ForegroundColor Green; npm run dev"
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
Write-Host "  Backend API:    http://localhost:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "DEV MODE:" -ForegroundColor Yellow
Write-Host "  Shared Library em Watch Mode = Mudancas automaticas!" -ForegroundColor Magenta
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





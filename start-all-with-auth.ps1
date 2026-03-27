# Script para iniciar TODOS os apps do JAPHub (incluindo Auth-App)
# Executa em modo background, mantendo uma única janela do PowerShell

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Iniciando JAPHub com Auth-App e JAPFinance" -ForegroundColor Cyan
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

function Stop-ProcessOnPort {
    param(
        [Parameter(Mandatory = $true)]
        [int]$Port,
        [string]$ServiceName = "Servico"
    )

    $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if (-not $connections) {
        return
    }

    $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($procId in $pids) {
        try {
            $proc = Get-Process -Id $procId -ErrorAction Stop
            Write-Host "[$ServiceName] Encerrando processo '$($proc.ProcessName)' (PID $procId) na porta $Port..." -ForegroundColor Yellow
            Stop-Process -Id $procId -Force -ErrorAction Stop
        } catch {
            Write-Host "[$ServiceName] Nao foi possivel encerrar PID $procId na porta $Port." -ForegroundColor DarkYellow
        }
    }

    Start-Sleep -Milliseconds 500
}

# Backend (porta 3001)
Write-Host "[1/6] Backend (porta 3001)..." -ForegroundColor Cyan
$backendPath = Join-Path $scriptPath "backend"
Stop-ProcessOnPort -Port 3001 -ServiceName "Backend"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$backendPath'; Write-Host 'Backend rodando em http://localhost:3001 (nodemon watch)' -ForegroundColor Green; npm run dev"
)

Start-Sleep -Seconds 3

# Auth-App (porta 5177 — o proxy na 5175 encaminha para cá)
Write-Host "[2/6] Auth-App - Login Unico (porta 5177)..." -ForegroundColor Cyan
$authPath = Join-Path $scriptPath "auth-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$authPath'; `$env:PORT='5177'; Write-Host 'Auth-App rodando em http://localhost:5177' -ForegroundColor Magenta; npm run dev"
)

Start-Sleep -Seconds 2

# Frontend Administrativo (porta 3000) — PUBLIC_URL=/admin para funcionar atrás do proxy 5175
Write-Host "[3/6] Frontend Administrativo (porta 3000)..." -ForegroundColor Cyan
$frontendPath = Join-Path $scriptPath "sistema_admin"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$frontendPath'; `$env:PUBLIC_URL='/admin'; `$env:GENERATE_SOURCEMAP='false'; Write-Host 'Frontend rodando em http://localhost:3000 (use pelo proxy: http://localhost:5175/admin)' -ForegroundColor Blue; npm start"
)

Start-Sleep -Seconds 2

# Dashboard App (porta 5173)
Write-Host "[4/6] Dashboard App (porta 5173)..." -ForegroundColor Cyan
$dashboardPath = Join-Path $scriptPath "dashboard-app"
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$dashboardPath'; Write-Host 'Dashboard rodando em http://localhost:5173' -ForegroundColor Yellow; npm run dev"
)

Start-Sleep -Seconds 2

# Submission App (porta 5174)
Write-Host "[5/6] Submission App (porta 5174)..." -ForegroundColor Cyan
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

# Proxy unificado (porta 5175) — URL unica para todos os apps
Write-Host "[7/7] Proxy unificado (porta 5175)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$scriptPath'; Write-Host 'Proxy JAPHub rodando em http://localhost:5175' -ForegroundColor Yellow; node proxy-server.js"
)

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Todos os servicos iniciados!" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "URLs disponiveis:" -ForegroundColor White
Write-Host "  >>> USE APENAS: http://localhost:5175 <<<" -ForegroundColor Yellow
Write-Host "  Login:          http://localhost:5175/login" -ForegroundColor Magenta
Write-Host "  Frontend Admin: http://localhost:5175/admin" -ForegroundColor Blue
Write-Host "  Dashboard:      http://localhost:5175/dashboard" -ForegroundColor Cyan
Write-Host "  Submissions:    http://localhost:5175/submission" -ForegroundColor Green
Write-Host "  JAPFinance:     http://localhost:5175/japfinance" -ForegroundColor DarkCyan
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

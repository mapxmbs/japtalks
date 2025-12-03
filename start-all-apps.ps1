# JAPHub - Script Master para Iniciar Todos os Apps
Write-Host "JAPHub - Iniciando Ambiente Completo de Desenvolvimento" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host ""

# Obter caminho base do script
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# Verificar se o backend está rodando
Write-Host "Verificando se o backend está rodando..." -ForegroundColor Yellow
$backendRunning = Test-NetConnection -ComputerName localhost -Port 3001 -InformationLevel Quiet
if (-not $backendRunning) {
    Write-Host "Backend não está rodando na porta 3001!" -ForegroundColor Red
    Write-Host "Execute primeiro: cd backend && .\start-dev.ps1" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Iniciando backend automaticamente..." -ForegroundColor Yellow
    $backendPath = Join-Path $scriptPath "backend"
    Start-Process powershell -ArgumentList "-Command", "cd '$backendPath'; .\start-dev.ps1" -WindowStyle Minimized
    Start-Sleep -Seconds 5
    Write-Host "Backend iniciado em segundo plano" -ForegroundColor Green
} else {
    Write-Host "Backend rodando na porta 3001" -ForegroundColor Green
}

Write-Host ""
Write-Host "Escolha qual app deseja iniciar:" -ForegroundColor White
Write-Host ""
Write-Host "1. Frontend Principal (Sistema Administrativo) - Porta 3000" -ForegroundColor White
Write-Host "2. Submission App (App de Submissão) - Porta 5174" -ForegroundColor White  
Write-Host "3. Dashboard App (Plataforma Centralizada) - Porta 5173" -ForegroundColor White
Write-Host "4. Todos os apps (3 terminais separados)" -ForegroundColor White
Write-Host "5. Apenas testes (não inicia apps)" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Digite sua escolha (1-5)"

switch ($choice) {
    "1" {
        Write-Host "Iniciando Frontend Principal..." -ForegroundColor Green
        Write-Host "URL: http://localhost:3000" -ForegroundColor Yellow
        $frontendPath = Join-Path $scriptPath "sistema_admin"
        Set-Location $frontendPath
        
        if (-not (Test-Path "node_modules")) {
            Write-Host "Instalando dependências do Frontend..." -ForegroundColor Yellow
            npm install
        }
        
        npm start
    }
    "2" {
        Write-Host "Iniciando Submission App..." -ForegroundColor Green
        Write-Host "URL: http://localhost:5174" -ForegroundColor Yellow
        $submissionPath = Join-Path $scriptPath "submission-app"
        Set-Location $submissionPath
        
        if (-not (Test-Path "node_modules")) {
            Write-Host "Instalando dependências do Submission App..." -ForegroundColor Yellow
            npm install
        }
        
        npm run dev
    }
    "3" {
        Write-Host "Iniciando Dashboard App..." -ForegroundColor Green
        Write-Host "URL: http://localhost:5173" -ForegroundColor Yellow
        $dashboardPath = Join-Path $scriptPath "dashboard-app"
        Set-Location $dashboardPath
        
        if (-not (Test-Path "node_modules")) {
            Write-Host "Instalando dependências do Dashboard App..." -ForegroundColor Yellow
            npm install
        }
        
        npm run dev
    }
    "4" {
        Write-Host "Iniciando todos os apps..." -ForegroundColor Green
        Write-Host "Abrindo 3 terminais separados..." -ForegroundColor Yellow
        Write-Host ""
        
        $frontendPath = Join-Path $scriptPath "sistema_admin"
        $submissionPath = Join-Path $scriptPath "submission-app"
        $dashboardPath = Join-Path $scriptPath "dashboard-app"
        
        Start-Process powershell -ArgumentList "-Command", "cd '$frontendPath'; npm start"
        Start-Sleep -Seconds 2
        
        Start-Process powershell -ArgumentList "-Command", "cd '$submissionPath'; npm run dev"
        Start-Sleep -Seconds 2
        
        Start-Process powershell -ArgumentList "-Command", "cd '$dashboardPath'; npm run dev"
        
        Write-Host "Todos os apps iniciados!" -ForegroundColor Green
        Write-Host ""
        Write-Host "URLs de Acesso:" -ForegroundColor Cyan
        Write-Host "   Frontend Principal: http://localhost:3000" -ForegroundColor White
        Write-Host "   Submission App: http://localhost:5174" -ForegroundColor White
        Write-Host "   Dashboard App: http://localhost:5173" -ForegroundColor White
        Write-Host "   Backend API: http://localhost:3001" -ForegroundColor White
    }
    "5" {
        Write-Host "Executando apenas testes..." -ForegroundColor Green
        Write-Host "Testando conexão com backend..." -ForegroundColor Yellow
        
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:3001/api/health" -Method GET -TimeoutSec 5
            Write-Host "Backend respondendo: $($response.StatusCode)" -ForegroundColor Green
            Write-Host "Conteúdo: $($response.Content)" -ForegroundColor Gray
        } catch {
            Write-Host "Backend não está respondendo" -ForegroundColor Red
        }
    }
    default {
        Write-Host "Opção inválida!" -ForegroundColor Red
        Write-Host "Execute o script novamente e escolha uma opção válida (1-5)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Para parar todos os apps, execute: .\stop-all.ps1" -ForegroundColor Yellow
Write-Host "Para mais informações, consulte: ROADMAP_DESENVOLVIMENTO_JAPHUB.md" -ForegroundColor Yellow

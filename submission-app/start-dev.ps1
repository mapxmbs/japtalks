Write-Host "Iniciando Submission App (App de Submissao)..." -ForegroundColor Green
Write-Host "URL: http://localhost:5174" -ForegroundColor Yellow

Set-Location "C:\Users\Japura\Documents\JapHub 2\submission-app"

# Verificar se as dependencias estao instaladas
if (-not (Test-Path "node_modules")) {
    Write-Host "Instalando dependencias..." -ForegroundColor Yellow
    npm install
}

Write-Host "Iniciando servidor de desenvolvimento..." -ForegroundColor Cyan
npm run dev
Write-Host "Iniciando Backend JAPHub em modo desenvolvimento..." -ForegroundColor Green
Write-Host "Porta: 3001" -ForegroundColor Yellow
Write-Host "Modo: Backend com Prisma (banco de dados real)" -ForegroundColor Yellow
Write-Host ""

Set-Location "C:\Users\Japura\Documents\JapHub 2\backend"

# Verificar se as dependencias estao instaladas
if (-not (Test-Path "node_modules")) {
    Write-Host "Instalando dependencias do Backend..." -ForegroundColor Yellow
    npm install
}

Write-Host "Iniciando servidor backend..." -ForegroundColor Cyan
npx ts-node src/index.ts
# Script para Rebuild Completo do Frontend
# Resolve problemas de cache do webpack e shared package

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "Rebuild Completo do Frontend JAPHub" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host ""

# 1. Parar processos node
Write-Host "[1/6] Parando processos node..." -ForegroundColor Yellow
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Write-Host "   Processos parados" -ForegroundColor Green

# 2. Limpar dist do shared
Write-Host "[2/6] Limpando dist do shared..." -ForegroundColor Yellow
Remove-Item -Recurse -Force shared/dist -ErrorAction SilentlyContinue
Write-Host "   Dist limpo" -ForegroundColor Green

# 3. Rebuild shared
Write-Host "[3/6] Compilando shared package..." -ForegroundColor Yellow
cd shared
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "   Erro ao compilar shared!" -ForegroundColor Red
    exit 1
}
cd ..
Write-Host "   Shared compilado com sucesso" -ForegroundColor Green

# 4. Limpar symlink antigo
Write-Host "[4/6] Limpando symlink antigo..." -ForegroundColor Yellow
Remove-Item -Recurse -Force node_modules/@japhub -ErrorAction SilentlyContinue
Write-Host "   Symlink removido" -ForegroundColor Green

# 5. Reinstalar workspace
Write-Host "[5/6] Reinstalando workspace..." -ForegroundColor Yellow
npm install
Write-Host "   Workspace reinstalado" -ForegroundColor Green

# 6. Limpar cache do frontend
Write-Host "[6/6] Limpando cache do frontend..." -ForegroundColor Yellow
cd frontend
Remove-Item -Recurse -Force node_modules/.cache,build,.cache -ErrorAction SilentlyContinue
Remove-Item -Force tsconfig.tsbuildinfo -ErrorAction SilentlyContinue
Write-Host "   Cache limpo" -ForegroundColor Green

Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "Rebuild concluído com sucesso!" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Agora execute:" -ForegroundColor White
Write-Host "   cd frontend" -ForegroundColor Yellow
Write-Host "   npm start" -ForegroundColor Yellow
Write-Host ""
Write-Host "Ou use o script de inicialização completo:" -ForegroundColor White
Write-Host "   .\start-all-with-auth.ps1" -ForegroundColor Yellow
Write-Host ""


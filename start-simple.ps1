# Script SIMPLES para iniciar JAPHub manualmente
# Use este se o start-all-with-auth.ps1 não funcionar

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "GUIA DE INICIALIZACAO - JAPHub" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Abra 5 terminais separados e execute:" -ForegroundColor Yellow
Write-Host ""

Write-Host "TERMINAL 1 - Backend:" -ForegroundColor Cyan
Write-Host "  cd backend" -ForegroundColor White
Write-Host "  npx ts-node src/index-simple.ts" -ForegroundColor White
Write-Host ""

Write-Host "TERMINAL 2 - Auth App:" -ForegroundColor Magenta
Write-Host "  cd auth-app" -ForegroundColor White
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""

Write-Host "TERMINAL 3 - Frontend Admin:" -ForegroundColor Blue
Write-Host "  cd sistema_admin" -ForegroundColor White
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""

Write-Host "TERMINAL 4 - Dashboard:" -ForegroundColor Yellow
Write-Host "  cd dashboard-app" -ForegroundColor White
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""

Write-Host "TERMINAL 5 - Submission App:" -ForegroundColor Green
Write-Host "  cd submission-app" -ForegroundColor White
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "URLs:" -ForegroundColor White
Write-Host "  http://localhost:5175 - Login (COMECE AQUI)" -ForegroundColor Magenta
Write-Host "  http://localhost:3000 - Frontend Admin" -ForegroundColor Blue
Write-Host "  http://localhost:5173 - Dashboard" -ForegroundColor Yellow
Write-Host "  http://localhost:5174 - Submissions" -ForegroundColor Green
Write-Host "  http://localhost:3001 - Backend API" -ForegroundColor Cyan
Write-Host ""

Write-Host "Credenciais:" -ForegroundColor White
Write-Host "  Admin: admin@japura.com.br / admin123" -ForegroundColor Gray
Write-Host "  Teste: teste@japura.com.br / teste123" -ForegroundColor Gray
Write-Host ""

Read-Host "Pressione Enter para fechar"


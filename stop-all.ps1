Write-Host "Parando todos os processos JAPHub..." -ForegroundColor Red
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "Todos os processos parados com sucesso!" -ForegroundColor Green
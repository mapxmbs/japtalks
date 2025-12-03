Write-Host "Parando Backend JAPHub..." -ForegroundColor Red
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "Backend parado com sucesso!" -ForegroundColor Green
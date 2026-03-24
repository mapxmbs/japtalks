# Mata processos que usam as portas do JAPHub
$ports = @(3001, 3000, 5173, 5174, 5175, 5176, 5177, 5178, 5179)
foreach ($port in $ports) {
    $conn = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($conn) {
        $pids = $conn.OwningProcess | Sort-Object -Unique
        foreach ($p in $pids) {
            Write-Host "Encerrando PID $p na porta $port" -ForegroundColor Yellow
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        }
    }
}
Write-Host "Portas liberadas." -ForegroundColor Green

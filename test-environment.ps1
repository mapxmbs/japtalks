Write-Host "Testando Ambiente JAPHub..." -ForegroundColor Cyan

# Lista de endpoints para testar
$endpoints = @(
    "/api/health",
    "/api/forms", 
    "/api/public/forms",
    "/api/submissions",
    "/api/dashboard/stats"
)

$baseUrl = "http://localhost:3001"

foreach ($endpoint in $endpoints) {
    $url = $baseUrl + $endpoint
    Write-Host "Testando: $url" -ForegroundColor Yellow
    
    try {
        $response = Invoke-WebRequest -Uri $url -Method GET -TimeoutSec 5
        if ($response.StatusCode -eq 200) {
            Write-Host "  OK - Status: $($response.StatusCode)" -ForegroundColor Green
        } else {
            Write-Host "  ERRO - Status: $($response.StatusCode)" -ForegroundColor Red
        }
    }
    catch {
        Write-Host "  ERRO - $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "Teste concluido!" -ForegroundColor Cyan
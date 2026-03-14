# Script para INSTALAR e BUILDAR todos os apps do JAPHub na ordem correta
# Usa npm install para maior flexibilidade em desenvolvimento
#
# Ordem de execução (respeitando dependências):
#   1. shared       - Biblioteca compartilhada (dependência de todos os apps)
#   2. backend      - API do sistema
#   3. sistema_admin - Frontend administrativo (CRA)
#   4. dashboard-app - Dashboard (Vite)
#   5. submission-app - Submissões (Vite)
#   6. auth-app     - Login único (Vite)
#   7. japfinance-app - Módulo financeiro (Vite)

param(
    [switch]$SkipInstall,  # Pular npm install (só buildar)
    [switch]$SkipBuild,    # Pular npm run build (só instalar)
    [switch]$Verbose       # Mostrar saída completa dos comandos
)

$ErrorActionPreference = "Stop"

# Cores para output
function Write-Step { param($step, $total, $msg) Write-Host "[$step/$total] $msg" -ForegroundColor Cyan }
function Write-Success { param($msg) Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warning { param($msg) Write-Host "  [!] $msg" -ForegroundColor Yellow }
function Write-Fail { param($msg) Write-Host "  [X] $msg" -ForegroundColor Red }

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " JAPHub - Instalação e Build Completo" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Verificar Node.js
try {
    $nodeVersion = node --version
    Write-Host "Node.js: $nodeVersion" -ForegroundColor Gray
} catch {
    Write-Fail "Node.js não encontrado! Instale Node.js primeiro."
    exit 1
}

# Verificar npm
try {
    $npmVersion = npm --version
    Write-Host "npm: $npmVersion" -ForegroundColor Gray
} catch {
    Write-Fail "npm não encontrado!"
    exit 1
}

Write-Host ""

# Caminho base do script
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# Lista de módulos na ordem correta de build
$modules = @(
    @{ Name = "shared";         Path = "shared";         HasBuild = $true  },
    @{ Name = "backend";        Path = "backend";        HasBuild = $true  },
    @{ Name = "sistema_admin";  Path = "sistema_admin";  HasBuild = $true  },
    @{ Name = "dashboard-app";  Path = "dashboard-app";  HasBuild = $true  },
    @{ Name = "submission-app"; Path = "submission-app"; HasBuild = $true  },
    @{ Name = "auth-app";       Path = "auth-app";       HasBuild = $true  },
    @{ Name = "japfinance-app"; Path = "japfinance-app"; HasBuild = $true  }
)

$totalModules = $modules.Count
$currentStep = 0
$failedModules = @()

# Primeiro: instalar dependências da raiz (se não pular install)
if (-not $SkipInstall) {
    Write-Host "Instalando dependências da raiz..." -ForegroundColor Yellow
    Push-Location $scriptPath
    try {
        if ($Verbose) {
            npm install
        } else {
            npm install 2>&1 | Out-Null
        }
        Write-Success "Raiz instalada"
    } catch {
        Write-Fail "Erro ao instalar raiz: $_"
        $failedModules += "root"
    }
    Pop-Location
    Write-Host ""
}

# Processar cada módulo
foreach ($module in $modules) {
    $currentStep++
    $modulePath = Join-Path $scriptPath $module.Path
    
    if (-not (Test-Path $modulePath)) {
        Write-Step $currentStep $totalModules "$($module.Name)"
        Write-Warning "Pasta não encontrada: $($module.Path) - pulando"
        continue
    }
    
    Write-Step $currentStep $totalModules "$($module.Name)"
    
    Push-Location $modulePath
    
    # npm install
    if (-not $SkipInstall) {
        try {
            Write-Host "    Instalando dependências..." -ForegroundColor Gray -NoNewline
            if ($Verbose) {
                npm install
            } else {
                npm install 2>&1 | Out-Null
            }
            Write-Host " OK" -ForegroundColor Green
        } catch {
            Write-Fail "Erro no npm install: $_"
            $failedModules += $module.Name
            Pop-Location
            continue
        }
    }
    
    # npm run build
    if (-not $SkipBuild -and $module.HasBuild) {
        try {
            Write-Host "    Buildando..." -ForegroundColor Gray -NoNewline
            if ($Verbose) {
                npm run build
            } else {
                npm run build 2>&1 | Out-Null
            }
            Write-Host " OK" -ForegroundColor Green
        } catch {
            Write-Fail "Erro no npm run build: $_"
            $failedModules += $module.Name
            Pop-Location
            continue
        }
    }
    
    Write-Success "$($module.Name) concluído"
    Pop-Location
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan

if ($failedModules.Count -eq 0) {
    Write-Host " Todos os módulos processados com sucesso!" -ForegroundColor Green
} else {
    Write-Host " Concluído com erros em: $($failedModules -join ', ')" -ForegroundColor Yellow
}

Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Resumo
Write-Host "Próximos passos:" -ForegroundColor White
Write-Host "  1. Para subir todos os apps: npm run dev:all" -ForegroundColor Gray
Write-Host '  2. Para subir apenas backend + admin: npm run dev' -ForegroundColor Gray
Write-Host ""

if ($failedModules.Count -gt 0) {
    exit 1
}

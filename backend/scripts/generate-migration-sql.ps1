# Script para gerar SQL de migração baseado no schema Prisma
# Útil quando direct connection está bloqueado pelo firewall e você precisa aplicar migrations manualmente no Supabase SQL Editor
#
# FONTES DE VERDADE:
#   1. Schema estrutural: backend/prisma/schema.prisma
#   2. Índices de performance: backend/apply-indexes*.sql
#
# USO:
#   .\scripts\generate-migration-sql.ps1                    # Gera SQL do schema completo (from-empty)
#   .\scripts\generate-migration-sql.ps1 -FromMigrations    # Gera diff baseado nas migrations já aplicadas
#   .\scripts\generate-migration-sql.ps1 -MigrationName "add_nova_tabela"  # Gera com nome específico
#
# FLUXO RECOMENDADO:
#   1. Atualize o schema.prisma com as mudanças desejadas
#   2. Rode este script para gerar o SQL
#   3. Copie o SQL gerado para o Supabase SQL Editor
#   4. Execute no banco de desenvolvimento/produção
#   5. Aplique os índices (se necessário): backend/apply-indexes.sql

param(
    [switch]$FromMigrations,   # Se true, gera diff baseado nas migrations existentes (requer conexão)
    [switch]$FromEmpty,        # Se true, gera o schema completo do zero (default)
    [string]$MigrationName,    # Nome da migration (para o arquivo de saída)
    [switch]$Help
)

$ErrorActionPreference = "Stop"

# Cores
function Write-Info { param($msg) Write-Host $msg -ForegroundColor Cyan }
function Write-Success { param($msg) Write-Host $msg -ForegroundColor Green }
function Write-Warn { param($msg) Write-Host $msg -ForegroundColor Yellow }
function Write-Err { param($msg) Write-Host $msg -ForegroundColor Red }

if ($Help) {
    Write-Host ""
    Write-Info "Gerador de SQL de Migração baseado no Schema Prisma"
    Write-Host ""
    Write-Host "Uso:"
    Write-Host "  .\generate-migration-sql.ps1                      # SQL do schema completo"
    Write-Host "  .\generate-migration-sql.ps1 -FromMigrations      # Diff das migrations (requer conexão)"
    Write-Host "  .\generate-migration-sql.ps1 -MigrationName 'xyz' # Com nome customizado"
    Write-Host ""
    exit 0
}

# Navegar para o diretório do backend
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Split-Path -Parent $scriptDir
Push-Location $backendDir

Write-Host ""
Write-Info "============================================"
Write-Info " Gerador de SQL de Migração (Prisma → SQL)"
Write-Info "============================================"
Write-Host ""

# Verificar se Prisma está disponível
try {
    npx prisma version | Out-Null
    Write-Success "Prisma CLI disponível"
} catch {
    Write-Err "Prisma não encontrado! Execute 'npm install' primeiro."
    Pop-Location
    exit 1
}

# Definir nome da migration
if (-not $MigrationName) {
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $MigrationName = "migration_$timestamp"
}

# Diretório de saída
$outputDir = Join-Path $backendDir "prisma\sql"
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}

$outputFile = Join-Path $outputDir "$MigrationName.sql"

Write-Info "Gerando SQL de migração..."
Write-Host "  Nome: $MigrationName" -ForegroundColor Gray
Write-Host "  Saída: $outputFile" -ForegroundColor Gray
Write-Host ""

try {
    if ($FromMigrations) {
        # Gerar diff baseado nas migrations já aplicadas
        # NOTA: Este modo requer que DATABASE_URL esteja configurado (mesmo que não conecte diretamente)
        Write-Warn "Modo -FromMigrations requer conexão com banco (pode não funcionar com firewall bloqueando)."
        Write-Info "Usando: prisma migrate diff --from-migrations --to-schema-datamodel"
        
        $sql = npx prisma migrate diff `
            --from-migrations ./prisma/migrations `
            --to-schema-datamodel ./prisma/schema.prisma `
            --script 2>&1
    } else {
        # Gerar schema completo (from-empty) - NÃO requer conexão
        Write-Info "Gerando SQL do schema completo (modo padrão, sem conexão)..."
        Write-Info "Usando: prisma migrate diff --from-empty --to-schema-datamodel"
        
        $sql = npx prisma migrate diff `
            --from-empty `
            --to-schema-datamodel ./prisma/schema.prisma `
            --script 2>&1
    }

    if ($LASTEXITCODE -ne 0) {
        Write-Err "Erro ao gerar SQL:"
        Write-Host $sql -ForegroundColor Red
        Pop-Location
        exit 1
    }

    # Adicionar cabeçalho ao SQL gerado
    $header = @"
-- ============================================================
-- SQL de Migração gerado automaticamente pelo Prisma
-- ============================================================
-- Data: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
-- Nome: $MigrationName
-- Fonte: backend/prisma/schema.prisma
--
-- INSTRUÇÕES:
--   1. Copie este SQL e cole no Supabase SQL Editor
--   2. Execute o SQL no banco desejado (dev/staging/prod)
--   3. Se necessário, aplique também os índices:
--      - backend/apply-indexes.sql (dev)
--      - backend/apply-indexes-concurrent.sql (prod - um por vez)
--
-- ATENÇÃO:
--   - Este SQL foi gerado a partir do schema.prisma
--   - Índices de performance estão em arquivos separados
--   - Revise o SQL antes de aplicar em produção!
-- ============================================================

"@

    $fullSql = $header + $sql
    $fullSql | Out-File -FilePath $outputFile -Encoding utf8

    Write-Host ""
    Write-Success "SQL gerado com sucesso!"
    Write-Host ""
    Write-Host "Arquivo: $outputFile" -ForegroundColor White
    Write-Host ""
    Write-Info "Próximos passos:"
    Write-Host "  1. Abra o arquivo: $outputFile" -ForegroundColor Gray
    Write-Host "  2. Copie o conteúdo" -ForegroundColor Gray
    Write-Host "  3. Cole no Supabase SQL Editor" -ForegroundColor Gray
    Write-Host "  4. Execute no banco de dados" -ForegroundColor Gray
    Write-Host "  5. Se necessário, aplique índices: backend\apply-indexes.sql" -ForegroundColor Gray
    Write-Host ""

} catch {
    Write-Err "Erro: $_"
    Pop-Location
    exit 1
}

Pop-Location

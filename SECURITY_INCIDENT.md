# 🚨 INCIDENTE DE SEGURANÇA - Arquivos .env Commitados

## Data: $(Get-Date -Format "yyyy-MM-dd")

## Resumo
Arquivos `.env.production` foram commitados e enviados ao GitHub na branch `feature/japfinance-payment-requests-table` (commit `d8c96d84`). A branch foi deletada, mas os arquivos ainda existem no histórico do Git remoto.

## Arquivos Expostos

### 1. `backend/.env.production` ⚠️ **CRÍTICO**
**Conteúdo sensível exposto:**
- `DATABASE_URL` com senha do banco de dados
- `SUPABASE_SERVICE_ROLE_KEY` - **CHAVE CRÍTICA DE SEGURANÇA**
- `JWT_SECRET` - Secret para geração de tokens JWT
- `JWT_REFRESH_SECRET` - Secret para refresh tokens
- URLs de produção

### 2. `japfinance-app/.env.production` ✅ **SEGURO**
- Apenas placeholders, sem informações sensíveis

## Ações Imediatas Necessárias

### ⚠️ URGENTE: Rotacionar Credenciais

#### 1. Supabase
- [ ] Gerar nova **SERVICE_ROLE_KEY** no Supabase Dashboard
- [ ] Atualizar `SUPABASE_SERVICE_ROLE_KEY` em todos os ambientes
- [ ] Considerar regenerar a ANON_KEY também

#### 2. JWT Secrets
- [ ] Regenerar `JWT_SECRET` usando: `node scripts/generate-secrets.js`
- [ ] Regenerar `JWT_REFRESH_SECRET`
- [ ] Atualizar em todos os ambientes de produção
- [ ] **Nota**: Usuários logados serão deslogados após a rotação

#### 3. Database Password
- [ ] Alterar senha do banco de dados no Supabase
- [ ] Atualizar `DATABASE_URL` em todos os ambientes
- [ ] Verificar conexões após alteração

### 2. Remover do Histórico do Git

Como a branch foi deletada, os commits ainda existem no repositório remoto. É necessário usar `git filter-repo` ou `git filter-branch` para remover os arquivos do histórico.

**⚠️ ATENÇÃO**: Isso requer `force push` e pode afetar outros desenvolvedores. Coordene antes de executar.

#### Opção 1: Usar git-filter-repo (Recomendado)
```bash
# Instalar git-filter-repo primeiro
pip install git-filter-repo

# Remover arquivos do histórico
git filter-repo --path backend/.env.production --path japfinance-app/.env.production --invert-paths

# Force push (CUIDADO!)
git push origin --force --all
git push origin --force --tags
```

#### Opção 2: Usar BFG Repo-Cleaner
```bash
# Baixar BFG: https://rtyley.github.io/bfg-repo-cleaner/
java -jar bfg.jar --delete-files .env.production

# Limpar referências
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push origin --force --all
```

### 3. Correções Implementadas

- [x] Atualizado `.gitignore` para ignorar `.env.production`, `.env.development` e `.env.test`
- [x] Documentado o incidente neste arquivo

## Checklist de Recuperação

- [ ] Rotacionar SUPABASE_SERVICE_ROLE_KEY
- [ ] Rotacionar SUPABASE_ANON_KEY (opcional, mas recomendado)
- [ ] Regenerar JWT_SECRET
- [ ] Regenerar JWT_REFRESH_SECRET
- [ ] Alterar senha do banco de dados
- [ ] Remover arquivos do histórico do Git
- [ ] Verificar se outros arquivos .env foram commitados
- [ ] Notificar equipe sobre a rotação de credenciais
- [ ] Monitorar logs por acesso não autorizado

## Prevenção Futura

1. ✅ `.gitignore` atualizado para ignorar todos os arquivos .env
2. ⬜ Configurar pre-commit hook para verificar arquivos .env
3. ⬜ Revisar outros commits recentes por arquivos sensíveis
4. ⬜ Usar variáveis de ambiente seguras (ex: Vercel Environment Variables, Railway Secrets)

## Referências

- Commit problemático: `d8c96d84`
- Branch deletada: `feature/japfinance-payment-requests-table`
- Arquivos afetados:
  - `backend/.env.production`
  - `japfinance-app/.env.production`


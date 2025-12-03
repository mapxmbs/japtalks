# Instruções para Remover Arquivos .env do Histórico do Git

## ⚠️ AVISO IMPORTANTE

Este processo irá reescrever o histórico do Git e requer `force push`. 
**Coordenar com a equipe antes de executar**, pois afetará todos os desenvolvedores.

## Pré-requisitos

1. **Backup completo do repositório**
2. **Coordenar com todos os desenvolvedores** - eles precisarão re-clonar o repositório após o force push
3. **Garantir que todas as mudanças importantes estão no GitHub**

## Método 1: Usando git-filter-repo (Recomendado)

### Passo 1: Instalar git-filter-repo

**Windows (PowerShell como Admin):**
```powershell
# Instalar Python se não tiver
# Baixar de: https://www.python.org/downloads/

# Instalar git-filter-repo
pip install git-filter-repo
```

**Linux/Mac:**
```bash
pip install git-filter-repo
# ou
brew install git-filter-repo
```

### Passo 2: Remover arquivos do histórico

```powershell
# Fazer backup primeiro
git clone --mirror https://github.com/marcosviniciusbrasil12/JAPHub.git backup-repo.git

# Remover arquivos específicos do histórico
git filter-repo --path backend/.env.production --path japfinance-app/.env.production --invert-paths

# Verificar o que foi feito
git log --all --oneline --name-only | Select-String "\.env\.production"
```

### Passo 3: Force push (ATENÇÃO!)

```powershell
# Verificar quais branches serão afetadas
git branch -a

# Force push para todas as branches
git push origin --force --all

# Force push para todas as tags (se houver)
git push origin --force --tags
```

## Método 2: Usando BFG Repo-Cleaner (Alternativa)

### Passo 1: Baixar BFG

1. Baixar de: https://rtyley.github.io/bfg-repo-cleaner/
2. Salvar como `bfg.jar` no diretório do projeto

### Passo 2: Limpar histórico

```powershell
# Clonar repositório limpo (necessário para BFG)
cd ..
git clone --mirror https://github.com/marcosviniciusbrasil12/JAPHub.git JAPHub-clean.git
cd JAPHub-clean.git

# Executar BFG
java -jar bfg.jar --delete-files .env.production

# Limpar referências
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push origin --force --all
```

## Método 3: Remover commit específico (Mais simples, mas menos eficaz)

Se você souber exatamente qual commit tem os arquivos:

```powershell
# Ver commits
git log --all --oneline

# Remover arquivo do commit específico
git filter-branch --force --index-filter "git rm --cached --ignore-unmatch backend/.env.production japfinance-app/.env.production" --prune-empty --tag-name-filter cat -- --all

# Limpar
git for-each-ref --format="delete %(refname)" refs/original | git update-ref --stdin
git reflog expire --expire=now --all
git gc --prune=now

# Force push
git push origin --force --all
```

## Após o Force Push

### Todos os desenvolvedores precisam:

1. **Fazer backup de mudanças locais**
2. **Deletar o repositório local**
3. **Re-clonar o repositório:**
   ```powershell
   cd ..
   Remove-Item -Recurse -Force "JapHub 2"
   git clone https://github.com/marcosviniciusbrasil12/JAPHub.git "JapHub 2"
   ```

## Verificação

Após remover, verificar que os arquivos não existem mais no histórico:

```powershell
git log --all --full-history --oneline -- "backend/.env.production"
git log --all --full-history --oneline -- "japfinance-app/.env.production"
```

Se não retornar nada, os arquivos foram removidos com sucesso.

## Alternativa: Invalidar Credenciais

Se remover do histórico for muito complexo ou arriscado, a alternativa é:

1. **Rotacionar TODAS as credenciais expostas** (mais seguro de qualquer forma)
2. **Aceitar que o histórico antigo contém as credenciais antigas** (não utilizáveis)
3. **Garantir que novos commits nunca incluam .env**

## Referências

- git-filter-repo: https://github.com/newren/git-filter-repo
- BFG Repo-Cleaner: https://rtyley.github.io/bfg-repo-cleaner/
- GitHub Docs: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository


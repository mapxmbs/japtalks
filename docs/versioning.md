# 📦 Guia de Versionamento - JAPHub

Este documento descreve as práticas de versionamento usadas no projeto JAPHub.

## 🎯 Semantic Versioning (SemVer)

O projeto segue o padrão **Semantic Versioning** (SemVer): `MAJOR.MINOR.PATCH` (ex: `1.1.0`)

### Regras de Incremento

- **MAJOR** (1.0.0 → 2.0.0): Mudanças incompatíveis com versões anteriores
  - Ex: Remover endpoints da API, mudanças que quebram compatibilidade
  - Commit: `feat!: remove API antiga`

- **MINOR** (1.0.0 → 1.1.0): Novas funcionalidades retrocompatíveis
  - Ex: Adicionar novos endpoints, novas funcionalidades
  - Commit: `feat: adiciona upload de planilha`

- **PATCH** (1.0.0 → 1.0.1): Correções de bugs retrocompatíveis
  - Ex: Correções de bugs, ajustes pequenos
  - Commit: `fix: corrige validação de campos`

## 📝 Conventional Commits

Seguimos o padrão **Conventional Commits**:

```bash
<type>[optional scope]: <description>

[optional body]

[optional footer]
```

### Tipos de Commit

- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `docs`: Documentação
- `style`: Formatação (sem mudança de código)
- `refactor`: Refatoração
- `test`: Testes
- `chore`: Configuração, dependências
- `perf`: Melhorias de performance
- `ci`: Mudanças em CI/CD

### Exemplos

```bash
# ✅ Bons commits
feat(japfinance): adiciona gestão de unidades de despesa
fix(auth): corrige validação de token expirado
docs(api): atualiza documentação de endpoints
refactor(components): extrai lógica comum de botões
chore: atualiza dependências

# ❌ Maus commits
fix bug
update code
changes
wip
```

## 🔄 Processo de Versionamento

### 1. Durante Desenvolvimento

```bash
# Trabalhar na feature branch
git checkout -b feature/nome-da-feature
# ... fazer alterações ...
git add .
git commit -m "feat(scope): descrição da funcionalidade"
```

### 2. Antes de Merge na Main

```bash
# 1. Atualizar versão nos package.json
# Para MINOR (nova funcionalidade):
npm version minor --no-git-tag-version

# Para PATCH (bug fix):
npm version patch --no-git-tag-version

# Para MAJOR (breaking change):
npm version major --no-git-tag-version

# 2. Atualizar CHANGELOG.md
# Adicionar entrada na seção [Unreleased] ou criar nova versão

# 3. Commit das mudanças de versão
git add package.json backend/package.json sistema_admin/package.json CHANGELOG.md
git commit -m "chore: incrementa versão para X.Y.Z"
```

### 3. Após Merge na Main

```bash
# 1. Fazer merge na main
git checkout main
git merge --no-ff feature/nome-da-feature

# 2. Criar tag de versão
git tag -a v1.1.0 -m "Release v1.1.0: Gestão de unidades de despesa"

# 3. Push com tags
git push origin main --tags
```

## 📋 CHANGELOG.md

O arquivo `CHANGELOG.md` segue o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/).

### Formato

```markdown
## [1.1.0] - 2025-01-30

### Added
- Nova funcionalidade X
- Nova funcionalidade Y

### Changed
- Melhoria em funcionalidade Z

### Fixed
- Correção de bug A

### Removed
- Funcionalidade obsoleta B
```

## 🏷️ Tags

Criar tags para cada release:

```bash
# Tag anotada (recomendado)
git tag -a v1.1.0 -m "Release v1.1.0: Gestão de unidades de despesa"

# Push da tag
git push origin v1.1.0

# Ver todas as tags
git tag -l

# Ver informações de uma tag
git show v1.1.0
```

## 🔍 Verificação de Versão

```bash
# Ver versão atual
git describe --tags

# Ver diferenças entre versões
git log v1.0.0..v1.1.0 --oneline

# Ver arquivos alterados entre versões
git diff v1.0.0..v1.1.0 --stat
```

## 📦 Versionamento Sincronizado

Para manter consistência no monorepo:

```json
// package.json (raiz)
{
  "version": "1.1.0"
}

// backend/package.json
{
  "version": "1.1.0"
}

// sistema_admin/package.json
{
  "version": "1.1.0"
}
```

**Estratégia:** Manter a mesma versão em todos os packages principais para facilitar rastreamento e deploy.

## ✅ Checklist de Release

Antes de fazer release:

- [ ] Código revisado e testado
- [ ] Testes passando
- [ ] Documentação atualizada
- [ ] Versão atualizada nos `package.json`
- [ ] `CHANGELOG.md` atualizado
- [ ] Commits seguindo Conventional Commits
- [ ] Branch atualizada com `main` (sem conflitos)
- [ ] Tag criada e push realizada

## 🚀 Comandos Úteis

```bash
# Atualizar versão em todos os package.json
npm version minor --no-git-tag-version

# Criar tag e release
git tag -a v1.1.0 -m "Release v1.1.0"
git push origin v1.1.0

# Ver histórico de versões
git log --oneline --decorate --tags

# Criar branch de release
git checkout -b release/v1.1.0 main
# ... fazer ajustes finais ...
git checkout main
git merge --no-ff release/v1.1.0
git tag -a v1.1.0 -m "Release v1.1.0"
```

## 📚 Referências

- [Semantic Versioning](https://semver.org/lang/pt-BR/)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/)


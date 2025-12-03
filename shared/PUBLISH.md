# Guia de Publicação - @japhub/shared

Este documento explica como publicar o pacote `@japhub/shared` no npm.

## 📋 Pré-requisitos

1. Conta no npm (https://www.npmjs.com/signup)
2. Login no npm: `npm login`

## 🚀 Publicar pela primeira vez

```bash
cd shared
npm run build          # Garantir que está buildado
npm publish --access public
```

## 📦 Atualizar versão e republicar

Quando fizer mudanças no shared:

```bash
cd shared

# 1. Fazer suas alterações no código
# 2. Buildar
npm run build

# 3. Atualizar versão (escolha uma opção):
npm version patch      # 1.0.0 -> 1.0.1 (pequenas correções/bugfixes)
npm version minor      # 1.0.0 -> 1.1.0 (novas features, sem breaking changes)
npm version major      # 1.0.0 -> 2.0.0 (breaking changes)

# 4. Publicar
npm publish --access public

# 5. Nos apps, atualizar para a nova versão:
cd ../auth-app && npm install @japhub/shared@latest && cd ..
cd ../japfinance-app && npm install @japhub/shared@latest && cd ..
cd ../dashboard-app && npm install @japhub/shared@latest && cd ..
cd ../submission-app && npm install @japhub/shared@latest && cd ..
cd ../sistema_admin && npm install @japhub/shared@latest && cd ..
```

## 🔍 Verificar publicação

Acesse: https://www.npmjs.com/package/@japhub/shared

## 📝 Notas

- O script `prepublishOnly` garante que o build seja feito antes de publicar
- O campo `files` no `package.json` define o que será incluído no pacote (apenas `dist` e `README.md`)
- Use `--access public` porque `@japhub/shared` é um scoped package

## 🔄 Workflow recomendado

1. Fazer alterações no código
2. Testar localmente
3. Buildar: `npm run build`
4. Atualizar versão: `npm version patch|minor|major`
5. Publicar: `npm publish --access public`
6. Atualizar apps: `npm install @japhub/shared@latest` em cada app
7. Testar nos apps
8. Commit e push


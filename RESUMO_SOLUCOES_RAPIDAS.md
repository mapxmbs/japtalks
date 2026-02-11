# 🚀 Resumo Rápido - Soluções de Problemas

## ❌ Erro: Coluna `is_already_paid` não existe

### Solução Rápida:
```powershell
# 1. Executar migration
cd JAPHub\backend
node scripts/add-is-already-paid.js

# 2. Parar backend (encontrar PID na porta 3001)
netstat -ano | findstr ":3001" | findstr "LISTENING"
Stop-Process -Id <PID> -Force

# 3. Regenerar Prisma Client
npx prisma generate

# 4. Reiniciar backend
npm run dev
```

---

## ❌ Erro: Módulo `shared` com componentes faltando

### Solução Rápida:
```powershell
cd JAPHub\shared
npm run build
```

---

## ❌ Erro: `vite` não reconhecido no japfinance-app

### Solução Rápida:
```powershell
cd JAPHub\japfinance-app
npm install
```

---

## 🔄 Reiniciar Backend Após Migration

```powershell
# 1. Encontrar e parar processo
netstat -ano | findstr ":3001" | findstr "LISTENING"
Stop-Process -Id <PID> -Force

# 2. Regenerar Prisma
cd JAPHub\backend
npx prisma generate

# 3. Reiniciar
npm run dev
```

---

## 📦 Instalar Todas as Dependências

```powershell
cd JAPHub
npm run install:all
cd shared
npm run build
```

---

## ✅ Verificar se Coluna Existe

```powershell
cd JAPHub\backend
node scripts/verify-is-already-paid.js
```

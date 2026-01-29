# 🚀 Deploy Completo - Fix "N/A" em Categorias

## ✅ Status do Código

Verificado que as mudanças estão corretas no Git:

### Backend (commit `ec7680d9`)
- ✅ `itemCategory` está no select do `costCenterAnalyticsService.ts`
- ✅ Fallback SQL implementado no Top 10

### Frontend
- ✅ Fallback implementado: `request.expenseItem?.category || request.itemCategory || 'Sem categoria'`

## 🔧 Checklist de Deploy

### 1️⃣ Backend (obrigatório)

```bash
# Parar o backend (se estiver rodando)
pm2 stop backend
# ou Ctrl+C se estiver em npm run dev

# Garantir código atualizado
git pull origin main

# Rebuild
cd backend
npm install
npm run build

# Reiniciar
pm2 restart backend
# ou npm run dev
```

**Verificar logs:**
```bash
pm2 logs backend --lines 50
```

### 2️⃣ Frontend (obrigatório)

```bash
# Garantir código atualizado
git pull origin main

# Rebuild do Japfinance app
cd japfinance-app
npm install
npm run build

# Se estiver usando PM2:
pm2 restart japfinance-app

# Se estiver usando Vercel/Netlify:
# O push para main já triggou o deploy automático
```

### 3️⃣ Limpar Cache do Navegador

Depois do deploy completo:

1. Pressione **Ctrl+Shift+R** (hard reload)
2. Ou abra DevTools (F12) → aba Network → marque "Disable cache"
3. Ou navegação anônima (Ctrl+Shift+N)

### 4️⃣ Verificar Response da API

Com DevTools aberto (F12):
1. Vá em **Network**
2. Acesse Centros de Custo → Gastos
3. Encontre a request para `/api/cost-centers/cost-centers/.../requests`
4. Clique nela → aba **Response**
5. Verifique se `itemCategory` está presente nos dados:

```json
{
  "data": [
    {
      "id": "...",
      "item": "DESPESAS INDEDUTIVEIS JAPURÁ",
      "itemCategory": "Despesas Indedutiveis",  // ← Deve aparecer aqui
      "expenseItem": null
    }
  ]
}
```

**Se `itemCategory` não estiver na resposta:**
- ❌ Backend não foi reiniciado corretamente
- ❌ Build não foi executado

**Se `itemCategory` estiver na resposta mas ainda mostra N/A:**
- ❌ Frontend não foi rebuildo
- ❌ Cache do navegador

## 🎯 Diagnóstico Rápido

### Teste 1: Backend está atualizado?

```bash
# Verificar última alteração do arquivo compilado
ls -la backend/dist/services/japfinance/costCenterAnalyticsService.js
# A data deve ser recente (hoje)
```

### Teste 2: Frontend está atualizado?

```bash
# Verificar build do frontend
ls -la japfinance-app/dist/assets/*.js
# A data deve ser recente
```

### Teste 3: API está respondendo correto?

Use o navegador ou curl:

```bash
# Obter um token de autenticação (do DevTools > Application > localStorage)
curl -H "Authorization: Bearer SEU_TOKEN" \
  "https://seu-dominio/api/cost-centers/cost-centers/0f6544a3-b543-4f71-9ea3-629a81e4235d/requests?year=2026&page=1&limit=5"
```

Verifique se `itemCategory` está na resposta JSON.

## 🔄 Alternativa: Deploy Forçado

Se nada funcionar, force rebuild completo:

```bash
# Backend
cd backend
rm -rf dist node_modules
npm install
npm run build
pm2 restart backend --update-env

# Frontend  
cd ../japfinance-app
rm -rf dist node_modules .vite
npm install
npm run build
pm2 restart japfinance-app
```

## 📊 Resultado Esperado

Após deploy completo:
- ✅ "DESPESAS INDEDUTIVEIS JAPURÁ" → **Despesas Indedutiveis**
- ✅ "ENERGIA DJALMA" → **Energia eletrica**
- ✅ "RAMPAP" → **Serviço de Licença de Uso Não Ativavel**

Se ainda mostrar N/A após tudo isso, execute a query SQL que te passei antes para verificar se `item_category` está realmente preenchido no banco.

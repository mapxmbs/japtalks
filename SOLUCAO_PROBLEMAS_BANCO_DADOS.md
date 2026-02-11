# 🔧 Guia de Solução de Problemas - Banco de Dados

Este documento contém soluções para problemas comuns relacionados ao banco de dados do JAPHub.

---

## 📋 Problema 1: Coluna `is_already_paid` não existe no banco de dados

### Erro Apresentado
```
Invalid `prisma.paymentRequest.create()` invocation:
The column `is_already_paid` does not exist in the current database.
```

### Causa
A coluna `is_already_paid` está definida no schema do Prisma, mas a migration não foi executada no banco de dados.

### Solução Passo a Passo

#### 1. Verificar se a coluna existe no banco
```powershell
cd JAPHub\backend
node scripts/verify-is-already-paid.js
```

#### 2. Se a coluna não existir, executar a migration
```powershell
cd JAPHub\backend
node scripts/add-is-already-paid.js
```

#### 3. Verificar novamente se a coluna foi criada
```powershell
node scripts/verify-is-already-paid.js
```

Você deve ver:
```
✅ Coluna encontrada:
   - Nome: is_already_paid
   - Tipo: boolean
   - Nullable: NO
   - Default: false
```

#### 4. Parar o backend (se estiver rodando)
```powershell
# Encontrar o processo na porta 3001
netstat -ano | findstr ":3001" | findstr "LISTENING"

# Parar o processo (substitua PID pelo número encontrado)
Stop-Process -Id <PID> -Force
```

#### 5. Regenerar o Prisma Client
```powershell
cd JAPHub\backend
npx prisma generate
```

#### 6. Reiniciar o backend
```powershell
npm run dev
```

### Scripts de Migration

Os scripts estão localizados em:
- `backend/scripts/add-is-already-paid.js` - Adiciona a coluna
- `backend/scripts/verify-is-already-paid.js` - Verifica se a coluna existe

---

## 📋 Problema 2: Módulo `shared` com erros de compilação

### Erro Apresentado
```
Module not found: Error: Can't resolve './components/table/AdvancedDataTable'
Module not found: Error: Can't resolve './components/inbox/InboxItem'
Module not found: Error: Can't resolve './utils/tokenValidation'
```

### Causa
O módulo `shared` não foi compilado corretamente ou está desatualizado.

### Solução Passo a Passo

#### 1. Reconstruir o módulo shared
```powershell
cd JAPHub\shared
npm run build
```

#### 2. Verificar se os arquivos foram gerados
```powershell
# Verificar componentes de tabela
dir dist\components\table

# Verificar componentes de inbox
dir dist\components\inbox

# Verificar utilitários
dir dist\utils
```

#### 3. Se algum arquivo estiver faltando, verificar o código fonte
```powershell
# Verificar se os arquivos fonte existem
dir components\table
dir components\inbox
dir utils
```

#### 4. Recompilar se necessário
```powershell
npm run build
```

---

## 📋 Problema 3: Dependências faltando no `japfinance-app`

### Erro Apresentado
```
'vite' não é reconhecido como um comando interno ou externo
```

### Causa
As dependências do `japfinance-app` não foram instaladas.

### Solução Passo a Passo

#### 1. Instalar dependências
```powershell
cd JAPHub\japfinance-app
npm install
```

#### 2. Verificar se o vite foi instalado
```powershell
npx vite --version
```

#### 3. Se ainda não funcionar, limpar cache e reinstalar
```powershell
# Limpar cache do npm
npm cache clean --force

# Remover node_modules
Remove-Item -Recurse -Force node_modules

# Remover package-lock.json (se existir)
Remove-Item package-lock.json -ErrorAction SilentlyContinue

# Reinstalar
npm install
```

---

## 📋 Problema 4: Reiniciar o backend após migration

### Quando usar
Após executar qualquer migration no banco de dados, é necessário reiniciar o backend para que o Prisma Client seja atualizado.

### Solução Passo a Passo

#### 1. Encontrar o processo do backend
```powershell
netstat -ano | findstr ":3001" | findstr "LISTENING"
```

Isso retornará algo como:
```
TCP    0.0.0.0:3001   0.0.0.0:0   LISTENING   64240
```
O último número (64240) é o PID do processo.

#### 2. Parar o processo
```powershell
Stop-Process -Id <PID> -Force
```

#### 3. Regenerar o Prisma Client
```powershell
cd JAPHub\backend
npx prisma generate
```

#### 4. Reiniciar o backend
```powershell
npm run dev
```

#### 5. Verificar se está rodando
```powershell
netstat -ano | findstr ":3001" | findstr "LISTENING"
```

Você deve ver uma nova linha com um novo PID.

---

## 📋 Problema 5: Instalar todas as dependências do projeto

### Quando usar
Ao clonar o projeto pela primeira vez ou após atualizações.

### Solução Passo a Passo

#### 1. Instalar dependências de todos os módulos
```powershell
cd JAPHub
npm run install:all
```

Este comando instala dependências em:
- JAPHub (raiz)
- sistema_admin
- backend
- dashboard-app
- submission-app
- auth-app

#### 2. Compilar o módulo shared
```powershell
cd shared
npm run build
```

#### 3. Regenerar Prisma Client
```powershell
cd ..\backend
npx prisma generate
```

---

## 📋 Problema 6: Executar migration SQL manualmente

### Quando usar
Quando `prisma db push` não funciona ou quando você precisa executar SQL específico.

### Solução Passo a Passo

#### Opção A: Via Script Node.js (Recomendado)

1. Criar um script de migration em `backend/scripts/`:
```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runMigration() {
  try {
    // Verificar se já existe
    const exists = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'payment_requests' 
      AND column_name = 'nome_da_coluna'
    `;
    
    if (exists.length > 0) {
      console.log('✅ Coluna já existe');
      return;
    }
    
    // Executar migration
    await prisma.$executeRaw`
      ALTER TABLE "payment_requests"
      ADD COLUMN "nome_da_coluna" TIPO DEFAULT valor
    `;
    
    console.log('✅ Migration executada com sucesso!');
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
```

2. Executar o script:
```powershell
cd JAPHub\backend
node scripts/nome-do-script.js
```

#### Opção B: Via Supabase SQL Editor

1. Acesse: https://app.supabase.com
2. Selecione seu projeto
3. No menu lateral, clique em **SQL Editor**
4. Cole o SQL da migration
5. Clique em **Run** (ou pressione `Ctrl+Enter`)

---

## 🔍 Verificações Úteis

### Verificar colunas de uma tabela
```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'payment_requests'
ORDER BY ordinal_position;
```

### Verificar se uma coluna específica existe
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'payment_requests' 
AND column_name = 'nome_da_coluna';
```

### Verificar conexão com o banco
```powershell
cd JAPHub\backend
npx prisma studio
```

Isso abrirá uma interface visual do banco de dados.

---

## 📝 Checklist de Troubleshooting

Quando encontrar um erro relacionado ao banco de dados:

- [ ] Verificar se a coluna existe no banco de dados
- [ ] Verificar se o schema do Prisma está atualizado
- [ ] Executar a migration necessária
- [ ] Regenerar o Prisma Client (`npx prisma generate`)
- [ ] Reiniciar o backend
- [ ] Verificar os logs do backend para erros adicionais

---

## 🆘 Comandos Rápidos de Referência

```powershell
# Parar todos os processos Node
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force

# Verificar processos na porta 3001
netstat -ano | findstr ":3001"

# Regenerar Prisma Client
cd JAPHub\backend
npx prisma generate

# Reconstruir módulo shared
cd JAPHub\shared
npm run build

# Instalar todas as dependências
cd JAPHub
npm run install:all

# Reiniciar todos os serviços
cd JAPHub
npm run dev:all
```

---

## 📚 Arquivos de Referência

- Schema do Prisma: `backend/prisma/schema.prisma`
- Scripts de migration: `backend/scripts/`
- SQL de migrations: `backend/prisma/migration_*.sql`
- Documentação do backend: `backend/README.md`
- Guia de desenvolvimento: `docs/01-getting-started.md`

---

**Última atualização:** 21 de Janeiro de 2025

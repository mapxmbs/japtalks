# 🗄️ Guia: Executar SQL no Supabase SQL Editor

Como a conexão direta não está funcionando, vamos executar o SQL diretamente no Supabase SQL Editor.

## 📋 Passo a Passo

### 1. Acessar o Supabase SQL Editor

1. Acesse: https://app.supabase.com
2. Selecione seu projeto
3. No menu lateral, clique em **SQL Editor**

### 2. Executar o SQL de Migração

1. Abra o arquivo `backend/prisma/migration.sql` no seu editor
2. Copie TODO o conteúdo do arquivo
3. Cole no SQL Editor do Supabase
4. Clique em **Run** (ou pressione `Ctrl+Enter`)

### 3. Verificar se as Tabelas Foram Criadas

1. No Supabase Dashboard, vá em **Table Editor**
2. Você deve ver todas as tabelas criadas:
   - users
   - forms
   - form_submissions
   - payment_requests
   - cost_centers
   - departments
   - E todas as outras...

### 4. Após Executar o SQL

Depois que as tabelas forem criadas, você pode executar o seed:

```powershell
cd backend
npm run db:seed
```

## ⚠️ Importante

- O SQL já está pronto em `backend/prisma/migration.sql`
- Execute o SQL completo de uma vez
- Se houver erro, verifique se alguma tabela já existe e ajuste o SQL

## 🔄 Alternativa: Usar Prisma Studio

Depois de criar as tabelas, você pode verificar usando:

```powershell
npm run db:studio
```

Isso abrirá o Prisma Studio onde você pode visualizar todas as tabelas e dados.











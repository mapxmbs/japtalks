# Como Aplicar a Migração de Integrações Manualmente

Como o firewall da empresa bloqueia o Prisma Migrate, você pode aplicar a migração manualmente de duas formas:

## Opção 1: Via Supabase Dashboard (Recomendado)

1. Acesse o Supabase Dashboard: https://supabase.com/dashboard
2. Selecione seu projeto
3. Vá em **SQL Editor**
4. Copie e cole o conteúdo do arquivo `backend/prisma/migrations/manual_add_form_integrations.sql`
5. Clique em **Run** para executar

## Opção 2: Via Cliente SQL (pgAdmin, DBeaver, etc.)

1. Conecte-se ao banco de dados usando as credenciais do `.env`
2. Abra o arquivo `backend/prisma/migrations/manual_add_form_integrations.sql`
3. Execute o script SQL

## Opção 3: Via psql (linha de comando)

Se você tiver acesso ao `psql`:

```bash
psql "postgresql://postgres.tnssxlgwebhppkujqnwb:MOwrFC8c1Iyxq3j3@aws-1-sa-east-1.pooler.supabase.com:5432/postgres" -f backend/prisma/migrations/manual_add_form_integrations.sql
```

## Verificar se a migração foi aplicada

Execute este SQL para verificar:

```sql
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'form_integrations'
ORDER BY ordinal_position;
```

Você deve ver as colunas:
- id
- form_id
- type
- config
- is_active
- created_at
- updated_at

## Após aplicar a migração

1. Execute `npx prisma generate` para atualizar o Prisma Client
2. Reinicie o servidor backend
3. As integrações devem funcionar normalmente

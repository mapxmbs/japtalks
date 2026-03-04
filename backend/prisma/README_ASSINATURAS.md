# Migração: Assinaturas (Gestão de Assinaturas)

Se aparecerem erros como:
- **`The column module_permissions.can_access_subscriptions does not exist`**
- **`The table public.cards does not exist`** / **`The table public.subscriptions does not exist`**
- **500** em `/api/subscriptions` ou `/api/subscriptions/cards`

é porque a migration de assinaturas ainda não foi aplicada no banco (Supabase).

## Produção Supabase – use apenas este arquivo

**Para ambiente de produção, execute somente:**

- **`GESTAO_ASSINATURAS_PRODUCAO_SUPABASE.sql`**

Esse script é **idempotente** e contém tudo da Gestão de Assinaturas (tabelas, colunas, FKs, `module_permissions`, `files`). Não é necessário rodar outros arquivos de migration de assinaturas para evitar confusão ou duplicidade.

### Passos

1. Acesse o projeto no **Supabase** (produção) → **SQL Editor**.
2. Abra **`backend/prisma/GESTAO_ASSINATURAS_PRODUCAO_SUPABASE.sql`**.
3. Copie todo o conteúdo e cole no editor SQL.
4. Clique em **Run**.
5. Reinicie o backend e teste a página de Assinaturas no JAPPay.

## Outros arquivos (referência)

Os arquivos `MIGRATION_COMPLETA_ASSINATURAS.sql`, `MIGRATION_ASSINATURAS_*.sql`, `MIGRATION_ASSINATURA_*.sql` etc. são migrações parciais ou antigas. Para produção use **apenas** `GESTAO_ASSINATURAS_PRODUCAO_SUPABASE.sql`.

## Como conferir no Supabase

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('cards', 'subscriptions', 'subscription_renewals', 'exchange_rate_history');
```

Deve retornar as 4 tabelas.

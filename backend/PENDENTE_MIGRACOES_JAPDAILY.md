# JapDaily — pendências de banco (executar quando der para migrar)

Use este arquivo como **gatilho único**: quando a conexão ao Postgres estiver estável (URL **direta** `db.<ref>.supabase.co:5432` ou SQL Editor), aplique tudo na ordem e marque os itens abaixo.

O passo a passo detalhado (produção, variáveis, alternativas) continua em **`JAPDAILY_PRODUCAO.md`**.

---

## 1. Por que aparecem erros antes de migrar

O código na branch `japdaily` e o **Prisma Client** esperam colunas/tabelas que só existem depois das migrações versionadas. Se o banco apontado por `DATABASE_URL` **não** tiver essas alterações, o app mostra erros do tipo *column X does not exist* ou *relation Y does not exist*.

---

## 2. Sintoma → causa provável → migração

| Erro ou sintoma (trecho típico) | O que falta no banco | Ordem | Arquivo no repositório |
|----------------------------------|----------------------|-------|-------------------------|
| `meeting_link` não existe em `daily_meetings` / `dailyMeeting.create` | Link, anexos e JSON de calendário em reuniões | **4** | `prisma/migrations/20260408120000_daily_meeting_link_attachments_calendar/migration.sql` |
| `calendar_event_id_creator` ou `calendar_event_id_assignee` não existe em `daily_tasks` | Campos de sync de calendário nas tarefas JapDaily | **2** | `prisma/migrations/20260406120000_japdaily_task_calendar_events/migration.sql` |
| Tabela `organizer_recurring_checklist_templates` não existe / falhas em tarefas recorrentes | Templates de checklist recorrente nos quadros | **3** | `prisma/migrations/20260407120000_organizer_recurring_checklist_templates/migration.sql` **ou** `prisma/sql/japdaily_recurring_checklist_templates_safe.sql` (idempotente) |
| Tabela `organizer_checklist_item_assignments` não existe / delegação de itens | Atribuições e extensões de checklist no Organizer | **1** | `prisma/migrations/20260403140000_organizer_checklist_item_assignments/migration.sql` |

Se vários sintomas aparecerem, o banco está **várias migrações atrás**: aplique a sequência **1 → 2 → 3 → 4** (ou `npx prisma migrate deploy` uma vez contra o banco certo).

---

## 3. Ordem obrigatória dos SQLs (alternativa ao `migrate deploy`)

Executar **nesta ordem** no SQL Editor do Supabase **do projeto correto** (produção ou o ambiente que você está alinhando):

1. `prisma/migrations/20260403140000_organizer_checklist_item_assignments/migration.sql`
2. `prisma/migrations/20260406120000_japdaily_task_calendar_events/migration.sql`
3. `prisma/migrations/20260407120000_organizer_recurring_checklist_templates/migration.sql` **ou** `prisma/sql/japdaily_recurring_checklist_templates_safe.sql`
4. `prisma/migrations/20260408120000_daily_meeting_link_attachments_calendar/migration.sql`

---

## 4. Execução recomendada (CLI)

Na pasta `backend`, com `DATABASE_URL` apontando para o **mesmo** banco e preferindo **host direto** (não pooler de sessão), conforme `JAPDAILY_PRODUCAO.md`:

```bash
cd backend
npx prisma migrate deploy
npx prisma migrate status
npx prisma validate
```

**Pooler / `MaxClientsInSessionMode`:** use URL direta `db.<ref>.supabase.co:5432` ou o SQL Editor; detalhes em `JAPDAILY_PRODUCAO.md` §2–3.

---

## 5. Checklist pós-execução

- [ ] `migrate status` indica schema alinhado (sem pendentes inesperados).
- [ ] Backend reiniciado após deploy (Prisma Client alinhado ao schema).
- [ ] **Reuniões:** criar reunião de teste (sem erro de `meeting_link`).
- [ ] **Tarefas JapDaily:** fluxo que usa calendário, se aplicável.
- [ ] **Tarefas recorrentes / quadros:** carregar painel sem erro de tabela inexistente.

---

## 6. Referência cruzada

| Documento | Conteúdo |
|-----------|------------|
| `JAPDAILY_PRODUCAO.md` | Produção, conexão direta, tabela de ordem, o que não misturar entre ambientes |
| `prisma/migrations/README.md` | Boas práticas Prisma, `migrate resolve`, drift |

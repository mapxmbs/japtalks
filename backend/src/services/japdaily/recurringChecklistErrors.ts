/**
 * Tabela `organizer_recurring_checklist_templates` ausente ou migração não aplicada.
 */
export function isMissingRecurringChecklistTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  return (
    lower.includes('organizer_recurring_checklist_templates') ||
    lower.includes('recurring_checklist') ||
    msg.includes('42P01') ||
    msg.includes('P2021') ||
    msg.includes('P2010') ||
    (lower.includes('relation') && lower.includes('does not exist'))
  );
}

export const RECURRING_CHECKLIST_MIGRATION_HINT =
  '1) No projeto: cd backend && npx prisma migrate deploy (quando o pool do Supabase liberar). ' +
  '2) Se falhar por pool: Supabase Dashboard → SQL Editor → colar e executar o arquivo backend/prisma/sql/japdaily_recurring_checklist_templates_safe.sql (idempotente). ' +
  '3) Alternativa CLI: npm run db:japdaily-recurring-templates-safe (mesmo SQL). ' +
  'Depois reinicie o backend e abra de novo Tarefas recorrentes.';

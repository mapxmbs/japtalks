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
  'Execute: npx prisma migrate deploy. Se o pool Supabase estiver cheio, rode o SQL idempotente em prisma/sql/japdaily_recurring_checklist_templates_safe.sql no SQL Editor do Supabase (ou npm run db:japdaily-recurring-templates quando o pool liberar).';

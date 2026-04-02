-- Anexos de tarefa JapStation: opcional vincular jap_files à tarefa
ALTER TABLE "jap_files" ADD COLUMN IF NOT EXISTS "task_id" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'jap_files_task_id_fkey'
  ) THEN
    ALTER TABLE "jap_files"
      ADD CONSTRAINT "jap_files_task_id_fkey"
      FOREIGN KEY ("task_id") REFERENCES "jap_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "jap_files_task_id_idx" ON "jap_files"("task_id");
CREATE INDEX IF NOT EXISTS "jap_files_projeto_id_task_id_idx" ON "jap_files"("projeto_id", "task_id");

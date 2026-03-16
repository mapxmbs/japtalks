-- Criar tabela FormTableAccess (ACL)
CREATE TABLE IF NOT EXISTS "form_table_access" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "form_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "created_by" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_table_access_pkey" PRIMARY KEY ("id")
);

-- Criar tabela FormTableShareLink
CREATE TABLE IF NOT EXISTS "form_table_share_links" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "form_id" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "token_hash" TEXT NOT NULL,
  "created_by" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3),
  "revoked_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_table_share_links_pkey" PRIMARY KEY ("id")
);

-- Índices
CREATE UNIQUE INDEX IF NOT EXISTS "form_table_access_form_id_user_id_key" ON "form_table_access"("form_id", "user_id");
CREATE INDEX IF NOT EXISTS "form_table_access_form_id_idx" ON "form_table_access"("form_id");
CREATE INDEX IF NOT EXISTS "form_table_access_user_id_idx" ON "form_table_access"("user_id");
CREATE INDEX IF NOT EXISTS "form_table_share_links_form_id_idx" ON "form_table_share_links"("form_id");
CREATE INDEX IF NOT EXISTS "form_table_share_links_token_hash_idx" ON "form_table_share_links"("token_hash");

-- Foreign Keys (usar DO para ignorar se já existem)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_access_form_id_fkey') THEN
    ALTER TABLE "form_table_access" ADD CONSTRAINT "form_table_access_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_access_user_id_fkey') THEN
    ALTER TABLE "form_table_access" ADD CONSTRAINT "form_table_access_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_access_created_by_fkey') THEN
    ALTER TABLE "form_table_access" ADD CONSTRAINT "form_table_access_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_share_links_form_id_fkey') THEN
    ALTER TABLE "form_table_share_links" ADD CONSTRAINT "form_table_share_links_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_share_links_created_by_fkey') THEN
    ALTER TABLE "form_table_share_links" ADD CONSTRAINT "form_table_share_links_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

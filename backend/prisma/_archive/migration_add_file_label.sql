-- Legenda para fotos de inspeção (identificação do item/ângulo)
ALTER TABLE "files" ADD COLUMN IF NOT EXISTS "label" TEXT;

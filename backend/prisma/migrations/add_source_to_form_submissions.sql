-- Migration: add_source_to_form_submissions
-- Adiciona coluna source para distinguir submissões via formulário vs inserção direta na tabela
-- Aplicada em produção via Supabase MCP em 2026-03-18

ALTER TABLE "form_submissions"
  ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'form';

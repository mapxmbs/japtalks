-- Aplicar no Postgres/Supabase (SQL Editor ou psql) se a API retornar 42P01 em jap_receive_goto_call_events.
-- Usado por gotoDbService.listGoToCallsFromDb.

CREATE TABLE IF NOT EXISTS "public"."jap_receive_goto_call_events" (
    "event_id" TEXT NOT NULL,
    "account_key" TEXT,
    "chamada_criada" TIMESTAMPTZ(6),
    "chamada_atendida" TIMESTAMPTZ(6),
    "chamada_encerrada" TIMESTAMPTZ(6),
    "iniciador_chamada" TEXT,
    "tipo_saida" TEXT,
    "nome_usuario" TEXT,
    "ramal" TEXT,
    "line_id" TEXT,
    "resultado_chamada" TEXT,
    "nome_cliente" TEXT,
    "numero_cliente" TEXT,
    "id_num_cli" TEXT,
    "synced_at" TIMESTAMPTZ(6),
    CONSTRAINT "jap_receive_goto_call_events_pkey" PRIMARY KEY ("event_id")
);

CREATE INDEX IF NOT EXISTS "jap_receive_goto_call_events_line_id_idx" ON "public"."jap_receive_goto_call_events" ("line_id");
CREATE INDEX IF NOT EXISTS "jap_receive_goto_call_events_chamada_criada_idx" ON "public"."jap_receive_goto_call_events" ("chamada_criada");

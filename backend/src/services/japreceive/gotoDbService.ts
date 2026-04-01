import { prisma } from '../../lib/prisma';
import { digitsOnly, normalizeDialNumber } from './gotoService';
import type { GoToCallHistoryItem } from './gotoService';

function isUndefinedTableError(e: unknown): boolean {
  const msg = e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : String(e);
  return msg.includes('42P01') || msg.includes('does not exist') || msg.includes('não existe');
}

type GotoDbRow = {
  event_id: string;
  account_key: string | null;

  chamada_criada: Date | string | null;
  chamada_atendida: Date | string | null;
  chamada_encerrada: Date | string | null;

  iniciador_chamada: string | null;
  tipo_saida: string | null;

  nome_usuario: string | null;
  ramal: string | null;
  line_id: string | null;

  resultado_chamada: string | null;
  nome_cliente: string | null;
  numero_cliente: string | null;
  id_num_cli: string | null;

  synced_at: Date | string | null;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(s: unknown): s is string {
  return typeof s === 'string' && UUID_RE.test(s);
}

function toIsoMaybe(v: Date | string | null | undefined): string | undefined {
  if (!v) return undefined;
  const d = typeof v === 'string' ? new Date(v) : v;
  if (!Number.isFinite(d.getTime())) return undefined;
  return d.toISOString();
}

function calcDurationSeconds(startIso?: string, endIso?: string): number | undefined {
  if (!startIso || !endIso) return undefined;
  const a = Date.parse(startIso);
  const b = Date.parse(endIso);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return undefined;
  return Math.round((b - a) / 1000);
}

function formatDurationHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(
    2,
    '0'
  )}`;
}

function mapDirectionLabelPt(tipoSaida: string | null | undefined): string | undefined {
  const d = (tipoSaida ?? '').toUpperCase();
  if (d.includes('OUT')) return 'Saída';
  if (d.includes('IN')) return 'Entrada';
  return undefined;
}

function mapPeerLabel(tipoSaida: string | null | undefined, numeroCliente: string | null | undefined) {
  if (!numeroCliente) return undefined;
  const d = (tipoSaida ?? '').toUpperCase();
  const formatted = normalizeDialNumber(numeroCliente);
  if (d.includes('OUT')) return `Para: ${formatted}`;
  if (d.includes('IN')) return `De: ${formatted}`;
  return undefined;
}

export async function listGoToCallsFromDb(opts: { lineId?: string; limit: number }): Promise<GoToCallHistoryItem[]> {
  const limit = Math.max(1, Math.min(2000, Math.floor(opts.limit)));

  const rawLineId = opts.lineId?.trim() ?? '';
  const useLineFilter = rawLineId !== '' && isUuid(rawLineId);

  const selectCols = `
      event_id,
      account_key,
      chamada_criada,
      chamada_atendida,
      chamada_encerrada,
      iniciador_chamada,
      tipo_saida,
      nome_usuario,
      ramal,
      line_id,
      resultado_chamada,
      nome_cliente,
      numero_cliente,
      id_num_cli,
      synced_at`;
  const orderLimit = `ORDER BY COALESCE(chamada_criada, chamada_encerrada, synced_at) DESC`;

  let rows: GotoDbRow[];
  try {
    rows = useLineFilter
      ? await prisma.$queryRawUnsafe<GotoDbRow[]>(
          `SELECT ${selectCols} FROM public.jap_receive_goto_call_events WHERE lower(line_id) = lower($1) ${orderLimit} LIMIT $2`,
          rawLineId,
          limit
        )
      : await prisma.$queryRawUnsafe<GotoDbRow[]>(
          `SELECT ${selectCols} FROM public.jap_receive_goto_call_events ${orderLimit} LIMIT $1`,
          limit
        );
  } catch (e) {
    if (isUndefinedTableError(e)) {
      console.warn(
        '[gotoDbService] Tabela public.jap_receive_goto_call_events ausente — execute a migration Prisma (jap_receive_goto_call_events). Retornando lista vazia.'
      );
      return [];
    }
    throw e;
  }

  return rows.map((row) => {
    const startedAt = toIsoMaybe(row.chamada_criada) ?? toIsoMaybe(row.chamada_atendida);
    const endedAt = toIsoMaybe(row.chamada_encerrada) ?? toIsoMaybe(row.chamada_atendida);

    const durationSeconds = calcDurationSeconds(startedAt, endedAt);
    const durationHms = typeof durationSeconds === 'number' ? formatDurationHms(durationSeconds) : undefined;

    const direction = row.tipo_saida ?? undefined;
    const directionLabel = mapDirectionLabelPt(row.tipo_saida);

    const remoteDigits = row.numero_cliente ? digitsOnly(row.numero_cliente) : undefined;
    const peerLabel = mapPeerLabel(row.tipo_saida, row.numero_cliente);

    const agentName =
      row.nome_usuario != null && String(row.nome_usuario).trim() !== ''
        ? String(row.nome_usuario).trim()
        : undefined;

    const out: GoToCallHistoryItem = {
      callId: row.event_id,
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(endedAt !== undefined ? { endedAt } : {}),
      ...(typeof durationSeconds === 'number' ? { durationSeconds } : {}),
      ...(direction !== undefined ? { direction } : {}),
      ...(row.resultado_chamada !== null ? { status: row.resultado_chamada } : {}),
      ...(peerLabel !== undefined ? { peerLabel } : {}),
      ...(remoteDigits && remoteDigits !== '' ? { remoteDigits } : {}),
      ...(row.ramal !== null ? { extensionNumber: row.ramal } : {}),
      ...(row.line_id !== null ? { lineId: row.line_id } : {}),
      ...(directionLabel !== undefined ? { directionLabel } : {}),
      ...(durationHms !== undefined ? { durationHms } : {}),
      ...(agentName !== undefined ? { userName: agentName } : {}),
    };

    return out;
  });
}


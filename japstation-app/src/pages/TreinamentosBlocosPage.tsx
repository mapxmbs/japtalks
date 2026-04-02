import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  UserX,
  UserCheck,
  UserCircle,
  Percent,
  Calendar,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  Link2,
  X,
  CheckCircle2,
  CircleDashed,
  Store,
  UsersRound,
  Trophy,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { TreinamentosSecaoTabs } from '@/components/treinamentos/TreinamentosSecaoTabs';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { JapTreinamentoBloco, TreinamentoParticipante, TreinamentoStatus } from '@/types/treinamentos';
import { SUGESTAO_GRUPOS } from '@/data/mockTreinamentos';
import { trainingsService, type JapUser, type EngajamentoData } from '@/services/trainings.service';

const MOCK_LOJAS_TREINAMENTO = [
  'Loja Centro',
  'Loja Norte',
  'Loja Sul',
  'CD Matriz',
  'E-commerce',
  'Filial Leste',
] as const;

/** ISO → YYYY-MM-DD para `input type="date"` (calendário local). */
function isoToDateInputValue(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** YYYY-MM-DD do formulário → ISO (meio-dia local evita virada de dia ao gravar). */
function dateInputValueToIso(ymd: string): string {
  const parts = ymd.trim().split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date(ymd).toISOString();
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d, 12, 0, 0, 0).toISOString();
}

function formatTreinamentoData(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Perfis JapStation: Visualizador não cria nem edita treinamentos */
function canManageTreinamentos(user: { role?: string | null } | null): boolean {
  if (!user) return true;
  const r = (user.role || '').toUpperCase();
  return r !== 'VISUALIZADOR';
}

function statusLabel(s: TreinamentoStatus) {
  if (s === 'AGENDADO') return 'Agendado';
  if (s === 'REALIZADO') return 'Realizado';
  return 'Cancelado';
}

function statusVariant(s: TreinamentoStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  if (s === 'REALIZADO') return 'success';
  if (s === 'AGENDADO') return 'warning';
  if (s === 'CANCELADO') return 'danger';
  return 'neutral';
}

function ministranteRotulo(status: TreinamentoStatus): string {
  if (status === 'REALIZADO') return 'Ministrou';
  if (status === 'CANCELADO') return 'Ministrante previsto';
  return 'Ministrará';
}

function isBlocoProximo(b: JapTreinamentoBloco, now: number) {
  return b.status === 'AGENDADO' || new Date(b.dataInicio).getTime() >= now;
}

function isBlocoHistorico(b: JapTreinamentoBloco, now: number) {
  return (
    b.status === 'REALIZADO' || b.status === 'CANCELADO' || new Date(b.dataInicio).getTime() < now
  );
}

function sortBlocosDataAsc(a: JapTreinamentoBloco, b: JapTreinamentoBloco) {
  return new Date(a.dataInicio).getTime() - new Date(b.dataInicio).getTime();
}

function sortBlocosDataDesc(a: JapTreinamentoBloco, b: JapTreinamentoBloco) {
  return new Date(b.dataInicio).getTime() - new Date(a.dataInicio).getTime();
}

function BlocoSidebarButton({
  b,
  ativo,
  onSelect,
}: {
  b: JapTreinamentoBloco;
  ativo: boolean;
  onSelect: () => void;
}) {
  const marcados = b.participantes.filter((p) => p.presente !== null);
  const presentes = marcados.filter((p) => p.presente).length;
  const taxa = marcados.length > 0 ? Math.round((presentes / marcados.length) * 100) : null;
  const ministrante = (b.ministranteNome ?? '').trim();
  const rotuloMin = ministranteRotulo(b.status);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={clsx(
        'w-full rounded-xl border-0 p-4 text-left outline-none transition-all focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2',
        DesignTokens.animation.transition,
        ativo
          ? clsx(
              DesignTokens.bg.dark,
              'text-white shadow-lg shadow-zinc-900/30',
            )
          : clsx(
              DesignTokens.bg.primary,
              'shadow-card ring-1 ring-zinc-200/90 hover:bg-zinc-50 hover:shadow-card-hover hover:ring-zinc-300',
            ),
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {ativo ? (
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-sm font-semibold text-white">
            {statusLabel(b.status)}
          </span>
        ) : (
          <Badge variant={statusVariant(b.status)}>{statusLabel(b.status)}</Badge>
        )}
        {taxa != null && b.status === 'REALIZADO' && (
          <span
            className={
              ativo ? 'text-sm font-medium text-zinc-100' : clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)
            }
          >
            Presença {taxa}%
          </span>
        )}
      </div>
      <p
        className={
          ativo
            ? 'text-base font-semibold leading-snug text-white'
            : clsx(DesignTokens.typography.body, 'font-semibold leading-snug', DesignTokens.text.primary)
        }
      >
        {b.titulo}
      </p>
      <p
        className={
          ativo ? 'mt-1 text-sm text-zinc-200' : clsx(DesignTokens.typography.bodySmall, 'mt-1', DesignTokens.text.secondary)
        }
      >
        {formatTreinamentoData(b.dataInicio)}
      </p>
      <p
        className={clsx(
          'mt-2 flex items-start gap-2 text-sm',
          ativo ? 'text-zinc-100' : DesignTokens.text.secondary,
        )}
      >
        <UserCircle className="mt-0.5 h-4 w-4 shrink-0 opacity-80" aria-hidden />
        <span>
          <span className="font-medium">{rotuloMin}:</span>{' '}
          {ministrante ? <span className={ativo ? 'text-white' : DesignTokens.text.primary}>{ministrante}</span> : 'A definir'}
        </span>
      </p>
    </button>
  );
}

type RankingRow = { id: string; name: string; presencas: number; convites: number };
type LojaRow = { name: string; presencas: number; convites: number };
type GrupoRow = { name: string; presencas: number; convites: number };

function computeStats(blocos: JapTreinamentoBloco[]) {
  const realizados = blocos.filter((b) => b.status === 'REALIZADO');
  const treinadosUnicos = new Set<string>();

  const porUsuario: Record<string, { name: string; presencas: number; faltas: number; convites: number }> = {};
  const porLoja: Record<string, { presencas: number; convites: number }> = {};
  const porGrupo: Record<string, { presencas: number; convites: number }> = {};

  for (const b of realizados) {
    for (const p of b.participantes) {
      if (!porUsuario[p.userId]) {
        porUsuario[p.userId] = { name: p.name, presencas: 0, faltas: 0, convites: 0 };
      }
      porUsuario[p.userId].convites += 1;
      if (p.presente === true) {
        porUsuario[p.userId].presencas += 1;
        treinadosUnicos.add(p.userId);
      } else if (p.presente === false) {
        porUsuario[p.userId].faltas += 1;
      }
    }

    const presentes = b.participantes.filter((p) => p.presente === true).length;
    const convites = b.participantes.length;

    for (const loja of b.lojas) {
      if (!porLoja[loja]) porLoja[loja] = { presencas: 0, convites: 0 };
      porLoja[loja].presencas += presentes;
      porLoja[loja].convites += convites;
    }

    for (const grupo of b.gruposConvidados) {
      if (!porGrupo[grupo]) porGrupo[grupo] = { presencas: 0, convites: 0 };
      porGrupo[grupo].presencas += presentes;
      porGrupo[grupo].convites += convites;
    }
  }

  let somaTaxa = 0;
  let nTaxa = 0;
  for (const b of realizados) {
    const marcados = b.participantes.filter((p) => p.presente !== null);
    if (marcados.length === 0) continue;
    somaTaxa += marcados.filter((p) => p.presente).length / marcados.length;
    nTaxa += 1;
  }
  const taxaMediaPresenca = nTaxa ? Math.round((somaTaxa / nTaxa) * 100) : 0;

  const topFaltosos = Object.entries(porUsuario)
    .filter(([, v]) => v.faltas > 0)
    .map(([id, v]) => ({ userId: id, name: v.name, faltas: v.faltas, convites: v.convites }))
    .sort((a, b) => b.faltas - a.faltas)
    .slice(0, 10);

  const topParticipantes: RankingRow[] = Object.entries(porUsuario)
    .filter(([, v]) => v.presencas > 0)
    .map(([id, v]) => ({ id, name: v.name, presencas: v.presencas, convites: v.convites }))
    .sort((a, b) => b.presencas - a.presencas)
    .slice(0, 10);

  const topLojas: LojaRow[] = Object.entries(porLoja)
    .map(([name, v]) => ({ name, presencas: v.presencas, convites: v.convites }))
    .sort((a, b) => b.presencas - a.presencas);

  const topGrupos: GrupoRow[] = Object.entries(porGrupo)
    .map(([name, v]) => ({ name, presencas: v.presencas, convites: v.convites }))
    .sort((a, b) => b.presencas - a.presencas);

  return {
    totalBlocosAtivos: blocos.filter((b) => b.status === 'AGENDADO').length,
    totalRealizados: realizados.length,
    usuariosTreinados: treinadosUnicos.size,
    taxaMediaPresenca,
    topFaltosos,
    topParticipantes,
    topLojas,
    topGrupos,
  };
}

const FILTER_TABS = [
  { id: 'todos', label: 'Todos' },
  { id: 'proximos', label: 'Próximos' },
  { id: 'historico', label: 'Histórico' },
] as const;

type FilterId = (typeof FILTER_TABS)[number]['id'];

const emptyForm = (): Partial<JapTreinamentoBloco> & { participanteIds: string[] } => ({
  titulo: '',
  descricao: '',
  ministranteNome: '',
  dataInicio: '',
  dataFim: '',
  linkGravacao: '',
  gruposConvidados: [],
  lojas: [],
  participanteIds: [],
  status: 'AGENDADO',
});

function EngajamentoCard({
  id,
  titulo,
  icon,
  badge,
  aberto,
  toggle,
  colunaValor,
  linhas,
}: {
  id: string;
  titulo: string;
  icon: React.ReactNode;
  badge: string;
  aberto: boolean;
  toggle: () => void;
  colunaValor: string;
  linhas: { key: string; nome: string; valor: string; pct: number }[];
}) {
  return (
    <div
      className={clsx(
        DesignTokens.card.base,
        'overflow-hidden',
        DesignTokens.animation.transition,
        'ring-1 ring-zinc-200/80',
      )}
    >
      <button
        type="button"
        onClick={toggle}
        className={clsx(
          'flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left sm:px-4',
          DesignTokens.bg.tertiary,
          DesignTokens.animation.transition,
          'hover:bg-zinc-200/50',
        )}
        aria-expanded={aberto}
        id={`${id}-toggle`}
      >
        <span className="flex items-center gap-2">
          {icon}
          <span className={clsx(DesignTokens.typography.pageSubtitle, '!text-zinc-900')}>
            {titulo}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
            {badge}
          </span>
          <ChevronDown
            className={clsx(
              'h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200',
              aberto && 'rotate-180',
            )}
            aria-hidden
          />
        </span>
      </button>
      {aberto && (
        <div className="overflow-x-auto border-t border-zinc-200/90" role="region" aria-labelledby={`${id}-toggle`}>
          <table className="w-full">
            <thead>
              <tr className={clsx(DesignTokens.bg.secondary, 'border-b border-zinc-200/90')}>
                <th
                  scope="col"
                  className={clsx('py-2 pl-3 text-left sm:pl-4', DesignTokens.typography.label, DesignTokens.text.secondary)}
                >
                  Nome
                </th>
                <th
                  scope="col"
                  className={clsx('py-2 text-right', DesignTokens.typography.label, DesignTokens.text.secondary)}
                >
                  {colunaValor}
                </th>
                <th
                  scope="col"
                  className={clsx('py-2 pr-3 text-right sm:pr-4', DesignTokens.typography.label, DesignTokens.text.secondary)}
                >
                  %
                </th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((row, i) => (
                <tr
                  key={row.key}
                  className={clsx(
                    'border-t border-zinc-100',
                    DesignTokens.animation.transition,
                    'hover:bg-zinc-50/90',
                  )}
                >
                  <td className={clsx('py-2 pl-3 sm:pl-4', DesignTokens.typography.bodySmall, 'font-medium text-zinc-900')}>
                    <span className="flex items-center gap-2">
                      {i < 3 && (
                        <span className={clsx(
                          'flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold',
                          i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-zinc-200 text-zinc-600' : 'bg-orange-100 text-orange-600',
                        )}>
                          {i + 1}
                        </span>
                      )}
                      {row.nome}
                    </span>
                  </td>
                  <td
                    className={clsx(
                      'py-2 text-right tabular-nums',
                      DesignTokens.typography.bodySmall,
                      DesignTokens.text.secondary,
                    )}
                  >
                    {row.valor}
                  </td>
                  <td className="py-2 pr-3 sm:pr-4">
                    <div className="flex items-center justify-end gap-2">
                      <div className="hidden h-2 w-16 overflow-hidden rounded-full bg-zinc-200 sm:block">
                        <div
                          className="h-full rounded-full bg-zinc-500 transition-all"
                          style={{ width: `${Math.min(row.pct, 100)}%` }}
                        />
                      </div>
                      <span className={clsx('tabular-nums', DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                        {row.pct}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function TreinamentosBlocosPage() {
  const { user } = useAuthGuard();
  const podeEditar = canManageTreinamentos(user);
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view');
  const activeFilter: FilterId =
    view === 'proximos' ? 'proximos' : view === 'historico' ? 'historico' : 'todos';

  const [blocos, setBlocos] = useState<JapTreinamentoBloco[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JapTreinamentoBloco | null>(null);
  const [form, setForm] = useState(() => emptyForm());
  const [grupoDraft, setGrupoDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<JapTreinamentoBloco | null>(null);
  const [rankingFaltasAberto, setRankingFaltasAberto] = useState(false);
  const [rankingParticipantesAberto, setRankingParticipantesAberto] = useState(false);
  const [rankingLojasAberto, setRankingLojasAberto] = useState(false);
  const [rankingGruposAberto, setRankingGruposAberto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [allUsers, setAllUsers] = useState<JapUser[]>([]);
  const [engajamento, setEngajamento] = useState<EngajamentoData | null>(null);

  const fetchBlocos = useCallback(() => {
    setLoading(true);
    trainingsService
      .listar()
      .then((res) => setBlocos(res.data?.data ?? []))
      .catch(() => toast.error('Erro ao carregar treinamentos'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchBlocos();
    trainingsService.listarUsuarios().then((res) => setAllUsers(res.data?.data ?? [])).catch(() => {});
    trainingsService.engajamento().then((res) => setEngajamento(res.data?.data ?? null)).catch(() => {});
  }, [fetchBlocos]);

  const stats = useMemo(() => {
    if (engajamento) {
      return {
        totalBlocosAtivos: engajamento.kpis.totalBlocosAtivos,
        totalRealizados: engajamento.kpis.totalRealizados,
        usuariosTreinados: engajamento.kpis.usuariosTreinados,
        taxaMediaPresenca: engajamento.kpis.taxaMediaPresenca,
        topFaltosos: engajamento.topFaltosos,
        topParticipantes: engajamento.topParticipantes.map((p) => ({ id: p.userId, name: p.name, presencas: p.presencas, convites: p.convites })),
        topLojas: engajamento.topLojas,
        topGrupos: engajamento.topGrupos,
      };
    }
    return computeStats(blocos);
  }, [blocos, engajamento]);

  const selected = useMemo(
    () => (selectedId ? blocos.find((b) => b.id === selectedId) ?? null : null),
    [blocos, selectedId]
  );

  const buscaLista = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [...blocos];
    if (q) {
      list = list.filter(
        (b) =>
          b.titulo.toLowerCase().includes(q) ||
          b.descricao.toLowerCase().includes(q) ||
          (b.ministranteNome ?? '').toLowerCase().includes(q) ||
          b.gruposConvidados.some((g) => g.toLowerCase().includes(q)) ||
          b.lojas.some((l) => l.toLowerCase().includes(q))
      );
    }
    return list;
  }, [blocos, search]);

  const listaDuplaTodos = useMemo(() => {
    if (activeFilter !== 'todos') return null;
    const now = Date.now();
    const proximos = buscaLista.filter((b) => isBlocoProximo(b, now)).sort(sortBlocosDataAsc);
    const historico = buscaLista
      .filter((b) => isBlocoHistorico(b, now) && !isBlocoProximo(b, now))
      .sort(sortBlocosDataDesc);
    return { proximos, historico };
  }, [buscaLista, activeFilter]);

  const filtrados = useMemo(() => {
    const now = Date.now();
    let list = [...buscaLista];
    if (activeFilter === 'proximos') {
      list = list.filter((b) => isBlocoProximo(b, now));
      list.sort(sortBlocosDataAsc);
    } else if (activeFilter === 'historico') {
      list = list.filter((b) => isBlocoHistorico(b, now));
      list.sort(sortBlocosDataDesc);
    } else {
      list.sort(sortBlocosDataDesc);
    }
    return list;
  }, [buscaLista, activeFilter]);

  const setFilter = (id: FilterId) => {
    const next = new URLSearchParams(searchParams);
    if (id === 'todos') next.delete('view');
    else next.set('view', id);
    setSearchParams(next, { replace: true });
  };

  const openCreate = () => {
    if (!podeEditar) return;
    setEditing(null);
    setForm(emptyForm());
    setGrupoDraft('');
    setModalOpen(true);
  };

  const openEdit = (b: JapTreinamentoBloco) => {
    if (!podeEditar) return;
    setEditing(b);
    setForm({
      titulo: b.titulo,
      descricao: b.descricao,
      ministranteNome: b.ministranteNome ?? '',
      dataInicio: isoToDateInputValue(b.dataInicio),
      dataFim: b.dataFim ? isoToDateInputValue(b.dataFim) : '',
      linkGravacao: b.linkGravacao,
      gruposConvidados: [...b.gruposConvidados],
      lojas: [...b.lojas],
      participanteIds: b.participantes.map((p) => p.userId),
      status: b.status,
    });
    setGrupoDraft('');
    setModalOpen(true);
  };

  const handleSaveModal = async () => {
    if (!podeEditar || saving) return;
    const titulo = (form.titulo ?? '').trim();
    if (!titulo) {
      toast.error('Informe o título do treinamento.');
      return;
    }
    if (!(form.dataInicio ?? '').trim()) {
      toast.error('Informe a data de início.');
      return;
    }
    const dataInicio = dateInputValueToIso(form.dataInicio as string);
    const dataFim =
      (form.dataFim ?? '').trim() !== '' ? dateInputValueToIso(form.dataFim as string) : null;
    const ids = form.participanteIds ?? [];

    setSaving(true);
    try {
      if (editing) {
        const existingIds = editing.participantes.map((p) => p.userId);
        const addParticipantUserIds = ids.filter((id) => !existingIds.includes(id));
        const removeParticipantUserIds = existingIds.filter((id) => !ids.includes(id));
        const res = await trainingsService.atualizar(editing.id, {
          titulo,
          descricao: (form.descricao ?? '').trim(),
          ministranteNome: (form.ministranteNome ?? '').trim(),
          dataInicio,
          dataFim,
          linkGravacao: (form.linkGravacao ?? '').trim(),
          gruposConvidados: form.gruposConvidados ?? [],
          lojas: form.lojas ?? [],
          status: (form.status as TreinamentoStatus) ?? editing.status,
          addParticipantUserIds: addParticipantUserIds.length ? addParticipantUserIds : undefined,
          removeParticipantUserIds: removeParticipantUserIds.length ? removeParticipantUserIds : undefined,
        });
        if (res.data?.data) {
          setBlocos((prev) => prev.map((b) => (b.id === editing.id ? res.data.data : b)));
        }
        toast.success('Bloco de treinamento atualizado.');
      } else {
        const res = await trainingsService.criar({
          titulo,
          descricao: (form.descricao ?? '').trim(),
          ministranteNome: (form.ministranteNome ?? '').trim(),
          dataInicio,
          dataFim,
          linkGravacao: (form.linkGravacao ?? '').trim(),
          gruposConvidados: form.gruposConvidados ?? [],
          lojas: form.lojas ?? [],
          status: (form.status as TreinamentoStatus) ?? 'AGENDADO',
          participantUserIds: ids,
        });
        if (res.data?.data) {
          setBlocos((prev) => [res.data.data, ...prev]);
          setSelectedId(res.data.data.id);
        }
        toast.success('Bloco de treinamento criado.');
      }
      setModalOpen(false);
      trainingsService.engajamento().then((r) => setEngajamento(r.data?.data ?? null)).catch(() => {});
    } catch {
      toast.error('Erro ao salvar treinamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !podeEditar) return;
    const id = deleteTarget.id;
    try {
      await trainingsService.excluir(id);
      setBlocos((prev) => prev.filter((b) => b.id !== id));
      if (selectedId === id) setSelectedId(null);
      toast.success('Treinamento removido.');
      trainingsService.engajamento().then((r) => setEngajamento(r.data?.data ?? null)).catch(() => {});
    } catch {
      toast.error('Erro ao excluir treinamento.');
    }
    setDeleteTarget(null);
  };

  const togglePresenca = useCallback(
    (blocoId: string, userId: string, presente: boolean) => {
      if (!podeEditar) return;
      setBlocos((prev) =>
        prev.map((b) => {
          if (b.id !== blocoId) return b;
          return {
            ...b,
            participantes: b.participantes.map((p) =>
              p.userId === userId ? { ...p, presente } : p
            ),
          };
        })
      );
      trainingsService.marcarPresenca(blocoId, userId, presente).catch(() => {
        toast.error('Erro ao salvar presença');
        fetchBlocos();
      });
    },
    [podeEditar, fetchBlocos]
  );

  const addGrupo = () => {
    const g = grupoDraft.trim();
    if (!g) return;
    setForm((f) => ({
      ...f,
      gruposConvidados: [...(f.gruposConvidados ?? []), g],
    }));
    setGrupoDraft('');
  };

  const removeGrupo = (g: string) => {
    setForm((f) => ({
      ...f,
      gruposConvidados: (f.gruposConvidados ?? []).filter((x) => x !== g),
    }));
  };

  const toggleLoja = (loja: string) => {
    setForm((f) => {
      const cur = f.lojas ?? [];
      const has = cur.includes(loja);
      return { ...f, lojas: has ? cur.filter((l) => l !== loja) : [...cur, loja] };
    });
  };

  const toggleParticipante = (id: string) => {
    setForm((f) => {
      const cur = f.participanteIds ?? [];
      const has = cur.includes(id);
      return { ...f, participanteIds: has ? cur.filter((x) => x !== id) : [...cur, id] };
    });
  };

  const filterOptions = FILTER_TABS.map((t) => ({ id: t.id, label: t.label }));

  return (
    <div className={clsx(DesignTokens.spacing.section)}>
      <PageToolbar
        leadingSlot={<TreinamentosSecaoTabs />}
        filters={filterOptions}
        activeFilter={activeFilter}
        onFilterChange={(id) => setFilter(id as FilterId)}
        searchPlaceholder="Buscar por título, grupo ou loja..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={podeEditar}
        primaryActionLabel="Novo bloco de treinamento"
        onPrimaryAction={openCreate}
        primaryActionIcon={Plus}
      />

      <div
        className={clsx(
          DesignTokens.card.container,
          DesignTokens.animation.transition,
          'ring-1 ring-zinc-200/90',
        )}
      >
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-600" />
            <span className={clsx(DesignTokens.typography.bodySecondary, 'ml-3')}>Carregando treinamentos…</span>
          </div>
        )}
        {!podeEditar && !loading && (
          <p className={clsx(DesignTokens.typography.bodySecondary, 'mb-6')}>
            Seu perfil é somente leitura — você visualiza os blocos, mas não cria nem edita.
          </p>
        )}

        <div className={clsx('mb-8', DesignTokens.projectOverview.statGrid)}>
          <div className={DesignTokens.projectOverview.statCardStart}>
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'shrink-0 bg-emerald-100')}>
              <Users className={clsx('h-5 w-5', DesignTokens.text.success)} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Usuários treinados</p>
              <p className={clsx(DesignTokens.typography.value, 'mt-1 tabular-nums leading-tight')}>
                {stats.usuariosTreinados}
              </p>
              <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-1.5')}>
                Com presença confirmada em sessões realizadas
              </p>
            </div>
          </div>

          <div className={DesignTokens.projectOverview.statCardStart}>
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'shrink-0 bg-zinc-100')}>
              <Percent className={clsx('h-5 w-5', DesignTokens.text.secondary)} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Taxa média de presença</p>
              <p className={clsx(DesignTokens.typography.value, 'mt-1 tabular-nums leading-tight')}>
                {stats.taxaMediaPresenca}%
              </p>
              <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-1.5')}>
                Sessões realizadas com lista marcada
              </p>
            </div>
          </div>

          <div className={DesignTokens.projectOverview.statCardStart}>
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'shrink-0 bg-amber-100')}>
              <Calendar className={clsx('h-5 w-5', DesignTokens.text.warning)} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Blocos agendados</p>
              <p className={clsx(DesignTokens.typography.value, 'mt-1 tabular-nums leading-tight')}>
                {stats.totalBlocosAtivos}
              </p>
              <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-1.5')}>
                {stats.totalRealizados} realizados no histórico
              </p>
            </div>
          </div>

          <div className={DesignTokens.projectOverview.statCardStart}>
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'shrink-0 bg-blue-100')}>
              <Trophy className="h-5 w-5 text-blue-600" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Mais engajado</p>
              <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1 truncate leading-tight')}>
                {stats.topParticipantes[0]?.name ?? '—'}
              </p>
              <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-1.5 line-clamp-2')}>
                {stats.topParticipantes[0]
                  ? `${stats.topParticipantes[0].presencas} presenças em ${stats.topParticipantes[0].convites} sessões`
                  : 'Ranking após sessões realizadas'}
              </p>
            </div>
          </div>
        </div>

        {(stats.topParticipantes.length > 0 || stats.topFaltosos.length > 0 || stats.topLojas.length > 0 || stats.topGrupos.length > 0) && (
          <div className="mb-8 space-y-3">
            <h3 className={clsx(DesignTokens.typography.sectionTitle, 'flex items-center gap-2')}>
              <GraduationCap className="h-5 w-5 text-zinc-500" aria-hidden />
              Relatório de engajamento
            </h3>

            <div className="grid items-start gap-3 md:grid-cols-2">
              {stats.topParticipantes.length > 0 && (
                <EngajamentoCard
                  id="ranking-participantes"
                  titulo="Quem mais participa"
                  icon={<UserCheck className="h-4 w-4 text-emerald-600" />}
                  badge={`${stats.topParticipantes.length} ${stats.topParticipantes.length === 1 ? 'pessoa' : 'pessoas'}`}
                  aberto={rankingParticipantesAberto}
                  toggle={() => setRankingParticipantesAberto((o) => !o)}
                  colunaValor="Presenças / sessões"
                  linhas={stats.topParticipantes.map((r) => ({
                    key: r.id,
                    nome: r.name,
                    valor: `${r.presencas} / ${r.convites}`,
                    pct: Math.round((r.presencas / r.convites) * 100),
                  }))}
                />
              )}

              {stats.topFaltosos.length > 0 && (
                <EngajamentoCard
                  id="ranking-faltas"
                  titulo="Ranking de faltas"
                  icon={<UserX className="h-4 w-4 text-red-500" />}
                  badge={`${stats.topFaltosos.length} ${stats.topFaltosos.length === 1 ? 'pessoa' : 'pessoas'}`}
                  aberto={rankingFaltasAberto}
                  toggle={() => setRankingFaltasAberto((o) => !o)}
                  colunaValor="Faltas / convites"
                  linhas={stats.topFaltosos.map((r) => ({
                    key: r.userId,
                    nome: r.name,
                    valor: `${r.faltas} / ${r.convites}`,
                    pct: Math.round((r.faltas / r.convites) * 100),
                  }))}
                />
              )}

              {stats.topLojas.length > 0 && (
                <EngajamentoCard
                  id="ranking-lojas"
                  titulo="Lojas que mais participam"
                  icon={<Store className="h-4 w-4 text-amber-600" />}
                  badge={`${stats.topLojas.length} ${stats.topLojas.length === 1 ? 'loja' : 'lojas'}`}
                  aberto={rankingLojasAberto}
                  toggle={() => setRankingLojasAberto((o) => !o)}
                  colunaValor="Presenças / convites"
                  linhas={stats.topLojas.map((r) => ({
                    key: r.name,
                    nome: r.name,
                    valor: `${r.presencas} / ${r.convites}`,
                    pct: r.convites > 0 ? Math.round((r.presencas / r.convites) * 100) : 0,
                  }))}
                />
              )}

              {stats.topGrupos.length > 0 && (
                <EngajamentoCard
                  id="ranking-grupos"
                  titulo="Setores que mais participam"
                  icon={<UsersRound className="h-4 w-4 text-violet-600" />}
                  badge={`${stats.topGrupos.length} ${stats.topGrupos.length === 1 ? 'setor' : 'setores'}`}
                  aberto={rankingGruposAberto}
                  toggle={() => setRankingGruposAberto((o) => !o)}
                  colunaValor="Presenças / convites"
                  linhas={stats.topGrupos.map((r) => ({
                    key: r.name,
                    nome: r.name,
                    valor: `${r.presencas} / ${r.convites}`,
                    pct: r.convites > 0 ? Math.round((r.presencas / r.convites) * 100) : 0,
                  }))}
                />
              )}
            </div>
          </div>
        )}

        <div className={clsx('grid gap-6 lg:grid-cols-12', DesignTokens.spacing.gap)}>
          <div
            className={clsx(
              'min-w-0 space-y-3 rounded-xl p-4 lg:col-span-5 xl:col-span-4',
              DesignTokens.bg.tertiary,
              'ring-1 ring-zinc-300/80 shadow-inner shadow-zinc-950/5',
            )}
          >
            <h3 className={clsx(DesignTokens.typography.sectionTitle)}>Blocos</h3>
            {listaDuplaTodos ? (
              listaDuplaTodos.proximos.length === 0 && listaDuplaTodos.historico.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySecondary)}>Nenhum bloco corresponde à busca.</p>
              ) : (
                <div className={clsx('space-y-8', DesignTokens.spacing.gap)}>
                  <div>
                    <p
                      className={clsx(
                        DesignTokens.typography.sectionSubtitle,
                        'mb-1 border-b border-zinc-200/90 pb-2',
                      )}
                    >
                      Próximos na agenda
                    </p>
                    <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mb-3')}>
                      Agendados ou com data ainda por vir — ordenados do mais próximo ao mais distante.
                    </p>
                    {listaDuplaTodos.proximos.length === 0 ? (
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                        Nenhum treinamento futuro ou agendado.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {listaDuplaTodos.proximos.map((b) => (
                          <BlocoSidebarButton
                            key={b.id}
                            b={b}
                            ativo={selectedId === b.id}
                            onSelect={() => setSelectedId(b.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <p
                      className={clsx(
                        DesignTokens.typography.sectionSubtitle,
                        'mb-1 border-b border-zinc-200/90 pb-2',
                      )}
                    >
                      Realizados e passados
                    </p>
                    <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mb-3')}>
                      Já concluídos, cancelados ou com data anterior a hoje — mais recentes primeiro.
                    </p>
                    {listaDuplaTodos.historico.length === 0 ? (
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                        Nenhum registro no histórico.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {listaDuplaTodos.historico.map((b) => (
                          <BlocoSidebarButton
                            key={b.id}
                            b={b}
                            ativo={selectedId === b.id}
                            onSelect={() => setSelectedId(b.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            ) : filtrados.length === 0 ? (
              <p className={clsx(DesignTokens.typography.bodySecondary)}>Nenhum bloco neste filtro.</p>
            ) : (
              <div className="space-y-3">
                {filtrados.map((b) => (
                  <BlocoSidebarButton
                    key={b.id}
                    b={b}
                    ativo={selectedId === b.id}
                    onSelect={() => setSelectedId(b.id)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 lg:col-span-7 xl:col-span-8">
            {!selected ? (
              <div
                className={clsx(
                  DesignTokens.border.radiusLarge,
                  DesignTokens.bg.secondary,
                  'flex min-h-[280px] flex-col items-center justify-center border border-dashed border-zinc-300 px-8 py-10 text-center shadow-inner shadow-zinc-950/5',
                )}
              >
                <GraduationCap className={clsx('mb-3 h-12 w-12', DesignTokens.text.muted)} strokeWidth={1.25} aria-hidden />
                <p className={clsx(DesignTokens.typography.bodySecondary, 'max-w-md')}>
                  Selecione um bloco à esquerda para ver descrição, convidados, lojas, grupos, link da gravação e
                  presença.
                </p>
              </div>
            ) : (
              <div
                className={clsx(
                  DesignTokens.card.container,
                  'ring-1 ring-zinc-200/90',
                )}
              >
                {/* ── Header ── */}
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <Badge variant={statusVariant(selected.status)}>{statusLabel(selected.status)}</Badge>
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>
                        Criado por {selected.criadoPorNome} · {new Date(selected.criadoEm).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <h3 className={clsx(DesignTokens.typography.cardTitle)}>{selected.titulo}</h3>
                  </div>
                  {podeEditar && (
                    <div className="flex flex-shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(selected)}
                        className={clsx(DesignTokens.button.secondary, 'gap-1.5 !py-2 !text-sm')}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(selected)}
                        className={clsx(DesignTokens.button.danger, 'gap-1.5 !py-2 !text-sm')}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>

                {selected.descricao && (
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mb-5 whitespace-pre-wrap leading-relaxed')}>
                    {selected.descricao}
                  </p>
                )}

                {/* ── Infos compactas ── */}
                <div className="mb-5 divide-y divide-zinc-100 rounded-xl bg-zinc-50 ring-1 ring-zinc-200/70">
                  <div className="flex items-center gap-3 px-4 py-2.5">
                    <Calendar className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                    <span className={clsx(DesignTokens.typography.label, 'w-24 shrink-0 !text-zinc-500')}>Quando</span>
                    <span className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>
                      {formatTreinamentoData(selected.dataInicio)}
                      {selected.dataFim && ` — ${formatTreinamentoData(selected.dataFim)}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-2.5">
                    <UserCircle className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                    <span className={clsx(DesignTokens.typography.label, 'w-24 shrink-0 !text-zinc-500')}>
                      {ministranteRotulo(selected.status)}
                    </span>
                    <span className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>
                      {(selected.ministranteNome ?? '').trim() || 'A definir'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-2.5">
                    <Link2 className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                    <span className={clsx(DesignTokens.typography.label, 'w-24 shrink-0 !text-zinc-500')}>Gravação</span>
                    {selected.linkGravacao ? (
                      <a
                        href={selected.linkGravacao}
                        target="_blank"
                        rel="noreferrer"
                        className={clsx(
                          DesignTokens.typography.label,
                          '!text-zinc-900 underline decoration-zinc-300 underline-offset-2 hover:decoration-zinc-500',
                        )}
                      >
                        Abrir link
                      </a>
                    ) : (
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>Não disponível</span>
                    )}
                  </div>
                </div>

                {/* ── Grupos + Lojas ── */}
                <div className="mb-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-2')}>Grupos convidados</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.gruposConvidados.length ? (
                        selected.gruposConvidados.map((g) => (
                          <span
                            key={g}
                            className={clsx(
                              'rounded-lg bg-zinc-100 px-2.5 py-1 ring-1 ring-zinc-200/80',
                              DesignTokens.typography.bodySmall,
                              '!text-zinc-700 font-medium',
                            )}
                          >
                            {g}
                          </span>
                        ))
                      ) : (
                        <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>—</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-2')}>Lojas</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.lojas.length ? (
                        selected.lojas.map((loja) => (
                          <span
                            key={loja}
                            className={clsx(
                              'rounded-lg bg-zinc-100 px-2.5 py-1 ring-1 ring-zinc-200/80',
                              DesignTokens.typography.bodySmall,
                              '!text-zinc-700 font-medium',
                            )}
                          >
                            {loja}
                          </span>
                        ))
                      ) : (
                        <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>—</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Participantes ── */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Participantes e presença</p>
                    <div className="flex items-center gap-2">
                      {selected.participantes.length > 0 && (
                        <span className={clsx(
                          'rounded-full bg-zinc-100 px-2.5 py-0.5 tabular-nums ring-1 ring-zinc-200/80',
                          DesignTokens.typography.bodySmall,
                          '!text-zinc-600 font-medium',
                        )}>
                          {selected.participantes.filter((p) => p.presente === true).length}/{selected.participantes.length} presentes
                        </span>
                      )}
                      {!podeEditar && (
                        <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>Somente leitura</span>
                      )}
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-xl bg-zinc-50 ring-1 ring-zinc-200/70">
                    <ul className="divide-y divide-zinc-200/60">
                      {selected.participantes.length === 0 ? (
                        <li className={clsx('px-4 py-4 text-center', DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>
                          Nenhum participante vinculado.
                        </li>
                      ) : (
                        selected.participantes.map((p) => (
                          <li
                            key={p.userId}
                            className={clsx(
                              'flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between',
                              DesignTokens.animation.transition,
                              'hover:bg-zinc-100/60',
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar
                                size="sm"
                                className={clsx(
                                  'shrink-0 text-xs font-bold ring-2 ring-offset-0 ring-offset-zinc-50',
                                  p.presente === true ? 'ring-emerald-300 bg-emerald-100 text-emerald-700'
                                    : p.presente === false ? 'ring-red-300 bg-red-100 text-red-600'
                                    : 'ring-zinc-200 bg-zinc-200 text-zinc-500',
                                )}
                                src={(p as TreinamentoParticipante & { user?: { picture?: string | null } }).user?.picture}
                                initials={p.name.slice(0, 2).toUpperCase()}
                                alt={p.name}
                              />
                              <div className="min-w-0">
                                <p className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>{p.name}</p>
                                {p.email && (
                                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-400 truncate')}>
                                    {p.email}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-shrink-0 items-center gap-2">
                              {p.presente === true && (
                                <Badge variant="success">
                                  <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                                  Presente
                                </Badge>
                              )}
                              {p.presente === false && (
                                <Badge variant="danger">
                                  <UserX className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                                  Faltou
                                </Badge>
                              )}
                              {p.presente === null && (
                                <Badge variant="neutral">
                                  <CircleDashed className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                                  Não marcado
                                </Badge>
                              )}
                              {podeEditar && (
                                <span className="flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => togglePresenca(selected.id, p.userId, true)}
                                    className={clsx(
                                      'rounded-lg bg-emerald-50 px-2.5 py-1 font-medium ring-1 ring-emerald-200',
                                      DesignTokens.typography.bodySmall,
                                      DesignTokens.animation.transition,
                                      '!text-emerald-700 hover:bg-emerald-100',
                                    )}
                                  >
                                    Presente
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => togglePresenca(selected.id, p.userId, false)}
                                    className={clsx(
                                      'rounded-lg bg-red-50 px-2.5 py-1 font-medium ring-1 ring-red-200',
                                      DesignTokens.typography.bodySmall,
                                      DesignTokens.animation.transition,
                                      '!text-red-600 hover:bg-red-100',
                                    )}
                                  >
                                    Falta
                                  </button>
                                </span>
                              )}
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar bloco de treinamento' : 'Novo bloco de treinamento'}
        className="w-full max-w-2xl"
      >
        <div className="box-border min-w-0 w-full max-w-full -mx-1 px-1">
          <div className="min-w-0 space-y-4">
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>Título</label>
              <input
                type="text"
                value={form.titulo ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
                placeholder='Ex.: Treinamento de Claude'
                className={clsx('mt-1 max-w-full min-w-0', DesignTokens.form.control)}
              />
            </div>
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>Do que se trata (descrição)</label>
              <textarea
                value={form.descricao ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                rows={4}
                className={clsx('mt-1 max-w-full min-w-0 resize-y', DesignTokens.form.control)}
              />
            </div>
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>
                Quem ministra ou ministrou
                <span className={clsx('ml-1 font-normal', DesignTokens.text.tertiary)}>(nome do facilitador)</span>
              </label>
              <input
                type="text"
                value={form.ministranteNome ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, ministranteNome: e.target.value }))}
                placeholder="Ex.: Ana Costa, Time de Inovação…"
                className={clsx('mt-1 max-w-full min-w-0', DesignTokens.form.control)}
              />
            </div>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className={clsx(DesignTokens.typography.label)}>Data de início</label>
                <input
                  type="date"
                  value={form.dataInicio ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, dataInicio: e.target.value }))}
                  className={clsx('mt-1 max-w-full min-w-0', DesignTokens.form.control)}
                />
              </div>
              <div className="min-w-0">
                <label className={clsx(DesignTokens.typography.label)}>Data de fim (opcional)</label>
                <input
                  type="date"
                  value={form.dataFim ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, dataFim: e.target.value }))}
                  className={clsx('mt-1 max-w-full min-w-0', DesignTokens.form.control)}
                />
              </div>
            </div>
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>Link da gravação</label>
              <input
                type="url"
                value={form.linkGravacao ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, linkGravacao: e.target.value }))}
                placeholder="https://..."
                className={clsx('mt-1 max-w-full min-w-0', DesignTokens.form.control)}
              />
            </div>
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>Grupos de participantes</label>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <input
                  type="text"
                  value={grupoDraft}
                  onChange={(e) => setGrupoDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addGrupo())}
                  placeholder="Digite e Enter ou botão"
                  className={clsx('min-w-0 flex-1', DesignTokens.form.control)}
                />
                <button type="button" onClick={addGrupo} className={clsx(DesignTokens.button.secondary, 'px-3')}>
                  Adicionar
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUGESTAO_GRUPOS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setForm((f) =>
                        (f.gruposConvidados ?? []).includes(s)
                          ? f
                          : { ...f, gruposConvidados: [...(f.gruposConvidados ?? []), s] }
                      )
                    }
                    className={clsx(
                      DesignTokens.typography.bodySmall,
                      DesignTokens.text.secondary,
                      DesignTokens.border.radiusSmall,
                      'border border-dashed border-zinc-300 px-2 py-1.5 hover:bg-zinc-100',
                    )}
                  >
                    + {s}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(form.gruposConvidados ?? []).map((g) => (
                  <span
                    key={g}
                    className={clsx(
                      DesignTokens.typography.bodySmall,
                      DesignTokens.bg.tertiary,
                      'inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium',
                      DesignTokens.text.primary,
                    )}
                  >
                    {g}
                    <button
                      type="button"
                      onClick={() => removeGrupo(g)}
                      className={clsx(DesignTokens.button.icon, 'p-0.5')}
                      aria-label={`Remover ${g}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label)}>Lojas envolvidas</label>
              <div className={clsx('mt-2 flex flex-wrap gap-2', DesignTokens.spacing.gapSmall)}>
                {MOCK_LOJAS_TREINAMENTO.map((loja) => {
                  const on = (form.lojas ?? []).includes(loja);
                  return (
                    <button
                      key={loja}
                      type="button"
                      onClick={() => toggleLoja(loja)}
                      className={clsx(
                        'border-0 px-3 py-1.5 text-sm font-medium shadow-sm rounded-lg',
                        DesignTokens.animation.transition,
                        on
                          ? DesignTokens.button.active
                          : clsx(DesignTokens.bg.secondary, DesignTokens.text.primary, 'hover:bg-zinc-200/80'),
                      )}
                    >
                      {loja}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>Usuários</label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mb-2', DesignTokens.text.secondary)}>
                Selecione quem foi convidado; a presença é lançada depois no painel do bloco.
              </p>
              <ul
                className={clsx(
                  'max-h-44 min-w-0 max-w-full overflow-y-auto overflow-x-hidden rounded-xl',
                  DesignTokens.card.base,
                  DesignTokens.spacing.pySmall,
                )}
              >
                {allUsers.map((m) => {
                  const on = (form.participanteIds ?? []).includes(m.id);
                  return (
                    <li key={m.id}>
                      <label
                        className={clsx(
                          'flex cursor-pointer items-center gap-3 px-3 py-2',
                          DesignTokens.typography.bodySmall,
                          DesignTokens.animation.transition,
                          'hover:bg-zinc-50',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleParticipante(m.id)}
                          className="h-4 w-4 rounded border-zinc-400 text-zinc-900"
                        />
                        <span className={clsx('font-medium', DesignTokens.text.primary)}>{m.name ?? 'Sem nome'}</span>
                        <span className={clsx('truncate', DesignTokens.text.secondary)}>{m.email}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="min-w-0">
              <label className={clsx(DesignTokens.typography.label)}>Status</label>
              <select
                value={form.status ?? 'AGENDADO'}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TreinamentoStatus }))}
                className={clsx('mt-1 max-w-full min-w-0 sm:max-w-xs', DesignTokens.form.control)}
              >
                <option value="AGENDADO">Agendado</option>
                <option value="REALIZADO">Realizado</option>
                <option value="CANCELADO">Cancelado</option>
              </select>
            </div>
          </div>
        </div>
        <div
          className={clsx(
            'mt-8 flex min-w-0 flex-shrink-0 justify-end gap-3 border-t border-zinc-200/90 pt-4',
          )}
        >
          <button type="button" onClick={() => setModalOpen(false)} className={clsx(DesignTokens.button.secondary)}>
            Cancelar
          </button>
          <button type="button" onClick={handleSaveModal} disabled={saving} className={clsx(DesignTokens.button.primary, saving && 'opacity-60')}>
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Excluir treinamento?"
        message={
          deleteTarget
            ? `O bloco “${deleteTarget.titulo}” será removido. Esta ação não pode ser desfeita (permanentemente).`
            : ''
        }
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={handleDelete}
      />
    </div>
  );
}

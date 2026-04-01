import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart3, FolderKanban, Users, Link2, Copy, Check, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { reportsService } from '@/services/reports.service';
import type { ExecutiveData, ExecutiveProject, ProjectReportData, TeamPerfItem } from '@/services/reports.service';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { LoadingView } from '@/components/ui/LoadingView';
import { projetosService } from '@/services/projetos.service';
import { DesignTokens } from '@/constants/designTokens';
import { formatDateBR } from '@/utils/formatDate';
import { PageToolbar } from '@/components/layout/PageToolbar';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const TABS = [
  { id: 'executivo', label: 'Dashboard Executivo', icon: BarChart3 },
  { id: 'projeto', label: 'Por projeto', icon: FolderKanban },
  { id: 'desempenho', label: 'Desempenho do time', icon: Users },
] as const;

const SAUDE_COLOR: Record<string, string> = {
  NO_TRILHO: '#22c55e',
  ATENCAO: '#eab308',
  EM_RISCO: '#ef4444',
};

const STATUS_LABEL: Record<string, string> = {
  BACKLOG_IDEIAS: 'Backlog de Ideias',
  ANALISE_MAPEAMENTO_DOR: 'Análise/Mapeamento da Dor',
  ARQUITETURA_SOLUCAO: 'Arquitetura da Solução',
  DESIGN_UX_PROTOTIPACAO: 'Design/UX/Prototipação',
  PLANEJAMENTO_TECNICO: 'Planejamento Técnico',
  DESENVOLVIMENTO: 'Desenvolvimento',
  AUTOMACOES_INTEGRACOES: 'Automações/Integrações',
  CODE_REVIEW: 'Code Review',
  TESTES: 'Testes',
  DEPLOY: 'Deploy',
  MONITORAMENTO_MELHORIAS: 'Monitoramento/Melhorias',
  CONCLUIDO: 'Concluído',
  PAUSADO: 'Pausado',
  CANCELADO: 'Cancelado',
};

export const RelatoriosPage = () => {
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view');
  const [tab, setTab] = useState<'executivo' | 'projeto' | 'desempenho'>(
    view === 'projeto' ? 'projeto' : view === 'desempenho' ? 'desempenho' : 'executivo'
  );
  const [execData, setExecData] = useState<ExecutiveData | null>(null);
  const [projectReport, setProjectReport] = useState<ProjectReportData | null>(null);
  const [projectId, setProjectId] = useState<string>('');
  const [projectOptions, setProjectOptions] = useState<{ id: string; nome: string }[]>([]);
  const [teamData, setTeamData] = useState<TeamPerfItem[]>([]);
  const [teamPeriod, setTeamPeriod] = useState<'week' | 'month' | '3months'>('month');
  const [loading, setLoading] = useState(true);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  const loadExecutive = useCallback(() => {
    setLoading(true);
    reportsService.executive().then((res) => {
      const d = (res.data as { data?: ExecutiveData })?.data;
      setExecData(d ?? null);
    }).catch(() => setExecData(null)).finally(() => setLoading(false));
  }, []);

  const loadProjects = useCallback(() => {
    projetosService.listar().then((res) => {
      const list = (res.data as { data?: { id: string; nome: string }[] })?.data ?? [];
      setProjectOptions(list.map((p) => ({ id: p.id, nome: p.nome })));
      if (list.length && !projectId) setProjectId(list[0].id);
    }).catch(() => {
      setProjectOptions([]);
    });
  }, [projectId]);

  const loadProjectReport = useCallback(() => {
    if (!projectId) {
      setProjectReport(null);
      return;
    }
    setLoading(true);
    reportsService.project(projectId).then((res) => {
      const d = (res.data as { data?: ProjectReportData })?.data;
      setProjectReport(d ?? null);
    }).catch(() => setProjectReport(null)).finally(() => setLoading(false));
  }, [projectId]);

  const loadTeam = useCallback(() => {
    setLoading(true);
    reportsService.team(teamPeriod).then((res) => {
      const d = (res.data as { data?: TeamPerfItem[] })?.data ?? [];
      setTeamData(d ?? []);
    }).catch(() => setTeamData([])).finally(() => setLoading(false));
  }, [teamPeriod]);

  useEffect(() => {
    if (tab === 'executivo') loadExecutive();
    else if (tab === 'projeto') {
      loadProjects();
    } else loadTeam();
  }, [tab, loadExecutive, loadTeam, loadProjects]);

  useEffect(() => {
    if (tab === 'projeto' && projectId) loadProjectReport();
  }, [tab, projectId, loadProjectReport]);

  const handleShareLink = () => {
    reportsService.shareLink('executive', undefined, 7).then((res) => {
      const d = (res.data as { data?: { token?: string; url?: string } })?.data;
      const base = window.location.origin;
      const path = d?.url ?? (d?.token ? `/api/japstation/reports/share/${d.token}` : '');
      const full = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? '' : '/'}${path}`;
      setShareUrl(full);
      setShareModalOpen(true);
    }).catch(() => {});
  };

  const copyShareUrl = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  };

  const barData = execData?.projects
    ? {
        labels: execData.projects.slice(0, 10).map((p) => p.nome),
        datasets: [
          {
            label: 'Progresso %',
            data: execData.projects.slice(0, 10).map((p) => p.progress ?? 0),
            backgroundColor: execData.projects.slice(0, 10).map((p) => SAUDE_COLOR[p.saude] ?? '#94a3b8'),
          },
        ],
      }
    : null;

  const pieData = projectReport?.tarefas
    ? (() => {
        const byStatus = projectReport.tarefas.reduce<Record<string, number>>((acc, t) => {
          acc[t.status] = (acc[t.status] || 0) + 1;
          return acc;
        }, {});
        return {
          labels: Object.keys(byStatus).map((s) => STATUS_LABEL[s] ?? s),
          datasets: [
            {
              data: Object.values(byStatus),
              backgroundColor: ['#22c55e', '#eab308', '#3b82f6', '#94a3b8', '#ef4444'],
            },
          ],
        };
      })()
    : null;

  const topMembers = projectReport?.tarefas
    ? (() => {
        const concluidasByUser = projectReport.tarefas
          .filter((t) => t.status === 'CONCLUIDA' && t.responsavel?.name)
          .reduce<Record<string, number>>((acc, t) => {
            const n = t.responsavel!.name!;
            acc[n] = (acc[n] || 0) + 1;
            return acc;
          }, {});
        return Object.entries(concluidasByUser)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10);
      })()
    : [];

  const filterOptions = TABS.map(t => ({ 
    id: t.id, 
    label: t.label,
    icon: t.icon
  }));

  const [search, setSearch] = useState('');

  type ExecSortKey = 'nome' | 'pm' | 'status' | 'saude' | 'progress' | 'prazo' | 'diasRestantes';
  const [execSortBy, setExecSortBy] = useState<ExecSortKey>('nome');
  const [execSortDir, setExecSortDir] = useState<'asc' | 'desc'>('asc');

  type TeamSortKey = 'name' | 'concluidas' | 'noPrazo' | 'comAtraso' | 'pontualidade' | 'horasEst' | 'horasReais';
  const [teamSortBy, setTeamSortBy] = useState<TeamSortKey>('concluidas');
  const [teamSortDir, setTeamSortDir] = useState<'asc' | 'desc'>('desc');

  const toggleExecSort = (key: ExecSortKey) => {
    if (execSortBy === key) setExecSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setExecSortBy(key); setExecSortDir('asc'); }
  };
  const toggleTeamSort = (key: TeamSortKey) => {
    if (teamSortBy === key) setTeamSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setTeamSortBy(key); setTeamSortDir('desc'); }
  };

  const SortIcon = ({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) =>
    active ? (dir === 'asc' ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />) : <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />;

  const sortedProjects = useMemo(() => {
    if (!execData?.projects) return [];
    const list = [...execData.projects];
    const dir = execSortDir === 'asc' ? 1 : -1;
    list.sort((a: any, b: any) => {
      switch (execSortBy) {
        case 'nome': return dir * (a.nome ?? '').localeCompare(b.nome ?? '');
        case 'pm': return dir * ((a.pm?.name ?? '').localeCompare(b.pm?.name ?? ''));
        case 'status': return dir * ((STATUS_LABEL[a.status] ?? a.status).localeCompare(STATUS_LABEL[b.status] ?? b.status));
        case 'saude': return dir * ((a.saude ?? '').localeCompare(b.saude ?? ''));
        case 'progress': return dir * ((a.progress ?? 0) - (b.progress ?? 0));
        case 'prazo': return dir * ((a.dataTerminoPlanejada ?? '9999').toString().localeCompare((b.dataTerminoPlanejada ?? '9999').toString()));
        case 'diasRestantes': return dir * ((a.diasRestantes ?? 9999) - (b.diasRestantes ?? 9999));
        default: return 0;
      }
    });
    return search
      ? list.filter((p: any) =>
          (p.nome ?? '').toLowerCase().includes(search.toLowerCase()) ||
          (p.pm?.name ?? '').toLowerCase().includes(search.toLowerCase())
        )
      : list;
  }, [execData?.projects, execSortBy, execSortDir, search]);

  const sortedTeam = useMemo(() => {
    const list = [...teamData];
    const dir = teamSortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      switch (teamSortBy) {
        case 'name': return dir * (a.name ?? '').localeCompare(b.name ?? '');
        case 'concluidas': return dir * (a.concluidas - b.concluidas);
        case 'noPrazo': return dir * (a.noPrazo - b.noPrazo);
        case 'comAtraso': return dir * (a.comAtraso - b.comAtraso);
        case 'pontualidade': return dir * (a.pontualidade - b.pontualidade);
        case 'horasEst': return dir * (a.horasEst - b.horasEst);
        case 'horasReais': return dir * (a.horasReais - b.horasReais);
        default: return 0;
      }
    });
    return search
      ? list.filter((r) => (r.name ?? '').toLowerCase().includes(search.toLowerCase()))
      : list;
  }, [teamData, teamSortBy, teamSortDir, search]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={filterOptions}
        activeFilter={tab}
        onFilterChange={(id) => setTab(id as 'executivo' | 'projeto' | 'desempenho')}
        searchPlaceholder="Buscar projetos ou membros..."
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, DesignTokens.animation.transition)}>
        {tab === 'executivo' && (
          <>
            {loading ? (
              <LoadingView variant="embedded" message="Carregando relatório executivo…" className="min-h-[280px]" />
            ) : execData ? (
              <>
                <div className={clsx('grid grid-cols-2 md:grid-cols-4', DesignTokens.spacing.gap, 'mb-8')}>
                  <div className={clsx(DesignTokens.card.base, DesignTokens.card.paddingSmall)}>
                    <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Projetos ativos</p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1')}>{execData.projetosAtivos}</p>
                  </div>
                  <div className={clsx(DesignTokens.card.base, DesignTokens.card.paddingSmall)}>
                    <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>% médio de progresso</p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1')}>{execData.progressPercent}%</p>
                  </div>
                  <div className={clsx(DesignTokens.border.radius, 'border-0', DesignTokens.card.paddingSmall, DesignTokens.bg.primary, 'shadow-card flex items-center', DesignTokens.spacing.gapSmall)}>
                    <span className={clsx(DesignTokens.text.success, 'font-semibold')}>{execData.projetosNoPrazo} no prazo</span>
                    <span className={DesignTokens.text.muted}>/</span>
                    <span className={clsx(DesignTokens.text.error, 'font-semibold')}>{execData.projetosAtrasados} atrasados</span>
                  </div>
                  <div className={clsx(DesignTokens.card.base, DesignTokens.card.paddingSmall)}>
                    <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Tarefas entregues no mês</p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1')}>{execData.tarefasEntreguesNoMes}</p>
                  </div>
                </div>

                {barData && (
                  <div className="mb-8">
                    <h3 className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, 'mb-4')}>Progresso por projeto (%)</h3>
                    <div className="h-80">
                      <Bar
                        data={barData}
                        options={{
                          indexAxis: 'y',
                          responsive: true,
                          maintainAspectRatio: false,
                          scales: {
                            x: { max: 100 },
                          },
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className={clsx('mb-6 flex justify-end')}>
                  <button
                    type="button"
                    onClick={handleShareLink}
                    className={clsx(DesignTokens.button.primary, DesignTokens.spacing.gapSmall)}
                  >
                    <Link2 className="w-5 h-5" />
                    Gerar link somente leitura
                  </button>
                </div>

                <div className={clsx('overflow-x-auto', DesignTokens.border.radiusSmall, 'border-0 bg-white shadow-sm')}>
                  <table className={clsx('w-full', DesignTokens.typography.label)}>
                    <thead>
                      <tr className={clsx(DesignTokens.bg.secondary, 'border-0')}>
                        {([
                          { key: 'nome' as ExecSortKey, label: 'Nome', align: 'text-left' },
                          { key: 'pm' as ExecSortKey, label: 'PM', align: 'text-left' },
                          { key: 'status' as ExecSortKey, label: 'Status', align: 'text-left' },
                          { key: 'saude' as ExecSortKey, label: 'Saúde', align: 'text-left' },
                          { key: 'progress' as ExecSortKey, label: 'Progresso', align: 'text-left' },
                          { key: 'prazo' as ExecSortKey, label: 'Prazo', align: 'text-left' },
                          { key: 'diasRestantes' as ExecSortKey, label: 'Dias restantes', align: 'text-right' },
                        ]).map((col) => (
                          <th
                            key={col.key}
                            onClick={() => toggleExecSort(col.key)}
                            className={clsx(col.align, 'py-3 px-4 font-semibold cursor-pointer select-none hover:bg-zinc-200/60', DesignTokens.text.secondary, DesignTokens.animation.transition)}
                          >
                            <span className="inline-flex items-center gap-1">
                              {col.label}
                              <SortIcon active={execSortBy === col.key} dir={execSortDir} />
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedProjects.map((p: ExecutiveProject) => (
                        <tr key={p.id} className={clsx('border-0 hover:bg-zinc-50/50')}>
                          <td className={clsx('py-3 px-4 font-medium', DesignTokens.text.primary)}>{p.nome}</td>
                          <td className={clsx('py-3 px-4', DesignTokens.text.secondary)}>{p.pm?.name ?? '—'}</td>
                          <td className="py-3 px-4">
                            <Badge variant="neutral">{STATUS_LABEL[p.status] ?? p.status}</Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={p.saude === 'EM_RISCO' ? 'danger' : p.saude === 'ATENCAO' ? 'warning' : 'success'}>
                              {p.saude === 'NO_TRILHO' ? 'No trilho' : p.saude === 'ATENCAO' ? 'Atenção' : 'Em risco'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <div className="w-24">
                              <ProgressBar value={p.progress ?? 0} max={100} showLabel={false} />
                            </div>
                          </td>
                          <td className={clsx('py-3 px-4', DesignTokens.text.secondary)}>
                            {formatDateBR(p.dataTerminoPlanejada)}
                          </td>
                          <td className={clsx('py-3 px-4 text-right font-medium', (p.diasRestantes ?? 0) < 0 ? DesignTokens.text.error : DesignTokens.text.secondary)}>
                            {p.diasRestantes != null ? p.diasRestantes : '—'}
                          </td>
                        </tr>
                      ))}
                      {sortedProjects.length === 0 && (
                        <tr>
                          <td colSpan={7} className={clsx('py-6 text-center', DesignTokens.text.tertiary)}>Nenhum projeto encontrado</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Não foi possível carregar os dados.</p>
            )}
          </>
        )}

        {tab === 'projeto' && (
          <>
            <div className="mb-6">
              <label className={clsx('block', DesignTokens.typography.label, DesignTokens.text.secondary, 'mb-2')}>Projeto</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className={clsx('w-full max-w-xs', DesignTokens.border.radiusSmall, 'border border-zinc-300', DesignTokens.card.paddingSmall, DesignTokens.typography.label, DesignTokens.text.primary, 'focus:ring-2 focus:ring-zinc-800 focus:border-transparent')}
              >
                <option value="">Selecione</option>
                {projectOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <LoadingView variant="embedded" message="Carregando relatório do projeto…" className="min-h-[280px]" />
            ) : projectReport ? (
              <>
                {pieData && (
                  <div className="mb-8 max-w-sm">
                    <h3 className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, 'mb-4')}>Tarefas por status</h3>
                    <div className="h-64">
                      <Doughnut
                        data={pieData}
                        options={{ responsive: true, maintainAspectRatio: false }}
                      />
                    </div>
                  </div>
                )}

                <div className="mb-8">
                  <h3 className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, 'mb-4')}>Marcos</h3>
                  <ul className={DesignTokens.spacing.section}>
                    {projectReport.milestones.map((m) => {
                      const total = m.tarefas?.length ?? 0;
                      const done = m.tarefas?.filter((t) => t.status === 'CONCLUIDA').length ?? 0;
                      const pct = total ? Math.round((done / total) * 100) : 0;
                      return (
                        <li key={m.id} className={clsx('flex items-center', DesignTokens.spacing.gap, DesignTokens.border.radiusSmall, 'border-0 bg-zinc-50/80 shadow-sm', DesignTokens.card.paddingSmall)}>
                          <div className="flex-1 min-w-0">
                            <p className={clsx('font-medium', DesignTokens.text.primary)}>{m.nome}</p>
                            <div className="w-full max-w-xs mt-1">
                              <ProgressBar value={pct} max={100} showLabel={false} />
                            </div>
                          </div>
                          <Badge variant="neutral">{STATUS_LABEL[m.status] ?? m.status}</Badge>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <h3 className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, 'mb-4')}>Membros mais ativos (tarefas concluídas)</h3>
                  <div className={clsx('overflow-x-auto', DesignTokens.border.radiusSmall, 'border-0 bg-white shadow-sm')}>
                    <table className={clsx('w-full', DesignTokens.typography.label)}>
                      <thead>
                        <tr className={clsx(DesignTokens.bg.secondary, 'border-0')}>
                          <th className={clsx('text-left py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Membro</th>
                          <th className={clsx('text-right py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Tarefas concluídas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topMembers.map(({ name, count }) => (
                          <tr key={name} className={clsx('border-0')}>
                            <td className={clsx('py-3 px-4 font-medium', DesignTokens.text.primary)}>{name}</td>
                            <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{count}</td>
                          </tr>
                        ))}
                        {topMembers.length === 0 && (
                          <tr>
                            <td colSpan={2} className={clsx('py-6 text-center', DesignTokens.text.tertiary)}>Nenhum dado</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : projectId ? (
              <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Não foi possível carregar o relatório do projeto.</p>
            ) : (
              <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Selecione um projeto.</p>
            )}
          </>
        )}

        {tab === 'desempenho' && (
          <>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-6')}>
              {(['week', 'month', '3months'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={(e) => { e.preventDefault(); setTeamPeriod(p); }}
                  className={clsx(
                    'inline-flex items-center justify-center min-w-[4rem] px-4 py-2 text-sm font-medium',
                    DesignTokens.border.radius,
                    DesignTokens.animation.transition,
                    'border shadow-sm',
                    teamPeriod === p
                      ? clsx(DesignTokens.button.active, 'border-zinc-900 shadow-md')
                      : clsx(DesignTokens.bg.tertiary, DesignTokens.text.primary, 'border-zinc-300 hover:bg-zinc-300')
                  )}
                >
                  <span>{p === 'week' ? 'Semana' : p === 'month' ? 'Mês' : '3 meses'}</span>
                </button>
              ))}
            </div>

            {loading ? (
              <LoadingView variant="embedded" message="Carregando desempenho do time…" className="min-h-[280px]" />
            ) : (
              <div className={clsx('overflow-x-auto', DesignTokens.border.radiusSmall, 'border-0 bg-white shadow-sm')}>
                <table className={clsx('w-full', DesignTokens.typography.label)}>
                  <thead>
                    <tr className={clsx(DesignTokens.bg.secondary, 'border-0')}>
                      {([
                        { key: 'name' as TeamSortKey, label: 'Membro', align: 'text-left' },
                        { key: 'concluidas' as TeamSortKey, label: 'Concluídas', align: 'text-right' },
                        { key: 'noPrazo' as TeamSortKey, label: 'No prazo', align: 'text-right' },
                        { key: 'comAtraso' as TeamSortKey, label: 'Com atraso', align: 'text-right' },
                        { key: 'pontualidade' as TeamSortKey, label: '% pontualidade', align: 'text-right' },
                        { key: 'horasEst' as TeamSortKey, label: 'Horas est.', align: 'text-right' },
                        { key: 'horasReais' as TeamSortKey, label: 'Horas reais', align: 'text-right' },
                      ]).map((col) => (
                        <th
                          key={col.key}
                          onClick={() => toggleTeamSort(col.key)}
                          className={clsx(col.align, 'py-3 px-4 font-semibold cursor-pointer select-none hover:bg-zinc-200/60', DesignTokens.text.secondary, DesignTokens.animation.transition)}
                        >
                          <span className={clsx('inline-flex items-center gap-1', col.align === 'text-right' && 'justify-end')}>
                            {col.label}
                            <SortIcon active={teamSortBy === col.key} dir={teamSortDir} />
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTeam.map((r) => (
                      <tr
                        key={r.userId}
                        className={clsx(
                          'border-0 hover:bg-zinc-50/50',
                          r.pontualidade < 70 && r.concluidas > 0 && 'bg-red-50'
                        )}
                      >
                        <td className={clsx('py-3 px-4 font-medium', DesignTokens.text.primary)}>{r.name}</td>
                        <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{r.concluidas}</td>
                        <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{r.noPrazo}</td>
                        <td className={clsx('py-3 px-4 text-right font-medium', r.comAtraso > 0 ? 'text-red-500' : DesignTokens.text.secondary)}>{r.comAtraso}</td>
                        <td className={clsx('py-3 px-4 text-right font-medium', r.pontualidade < 70 && r.concluidas > 0 ? 'text-red-500' : r.pontualidade >= 90 ? 'text-emerald-600' : DesignTokens.text.secondary)}>{r.pontualidade}%</td>
                        <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{r.horasEst}</td>
                        <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{r.horasReais}</td>
                      </tr>
                    ))}
                    {sortedTeam.length === 0 && (
                      <tr>
                        <td colSpan={7} className={clsx('py-6 text-center', DesignTokens.text.tertiary)}>Nenhum dado no período</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal link somente leitura */}
      {shareModalOpen && (
        <>
          <div className={DesignTokens.modal.overlay} aria-hidden onClick={() => setShareModalOpen(false)} />
          <div className={clsx(DesignTokens.modal.container, 'w-full max-w-md')}>
            <h3 className={clsx(DesignTokens.typography.pageTitle, 'mb-2')}>Link somente leitura</h3>
            <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary, 'mb-4')}>Válido por 7 dias.</p>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input
                type="text"
                readOnly
                value={shareUrl}
                className={clsx('flex-1', DesignTokens.border.radiusSmall, 'border border-zinc-300', DesignTokens.card.paddingSmall, DesignTokens.typography.label, DesignTokens.text.secondary, DesignTokens.bg.secondary)}
              />
              <button
                type="button"
                onClick={copyShareUrl}
                className={clsx(DesignTokens.button.primary, DesignTokens.spacing.gapSmall)}
              >
                {shareCopied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                {shareCopied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              className={clsx('mt-4 w-full py-2', DesignTokens.border.radiusSmall, 'border-0 bg-zinc-100', DesignTokens.typography.label, DesignTokens.text.secondary, 'hover:bg-zinc-200/80 shadow-sm')}
            >
              Fechar
            </button>
          </div>
        </>
      )}
    </div>
  );
};

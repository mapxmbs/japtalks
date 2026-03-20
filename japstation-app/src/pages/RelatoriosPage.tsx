import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart3, FolderKanban, Users, Link2, Copy, Check } from 'lucide-react';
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
import { reportsService, getMockExecutiveData, getMockTeamPerfData, getMockProjectReport } from '@/services/reports.service';
import type { ExecutiveData, ExecutiveProject, ProjectReportData, TeamPerfItem } from '@/services/reports.service';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { projetosService } from '@/services/projetos.service';
import { buildMockProjects } from '@/data/mockProjetos';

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
    }).catch(() => setExecData(getMockExecutiveData())).finally(() => setLoading(false));
  }, []);

  const loadProjects = useCallback(() => {
    projetosService.listar().then((res) => {
      const list = (res.data as { data?: { id: string; nome: string }[] })?.data ?? [];
      setProjectOptions(list.map((p) => ({ id: p.id, nome: p.nome })));
      if (list.length && !projectId) setProjectId(list[0].id);
    }).catch(() => {
      const mock = buildMockProjects();
      setProjectOptions(mock.map((p) => ({ id: p.id, nome: p.nome })));
      if (mock.length && !projectId) setProjectId(mock[0].id);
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
    }).catch(() => setProjectReport(getMockProjectReport(projectId))).finally(() => setLoading(false));
  }, [projectId]);

  const loadTeam = useCallback(() => {
    setLoading(true);
    reportsService.team(teamPeriod).then((res) => {
      const d = (res.data as { data?: TeamPerfItem[] })?.data ?? [];
      setTeamData(d ?? []);
    }).catch(() => setTeamData(getMockTeamPerfData())).finally(() => setLoading(false));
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
      const base = typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
        : window.location.origin;
      const path = d?.url ?? (d?.token ? `/api/jap/reports/share/${d.token}` : '');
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

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white rounded-2xl shadow-card-strong border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-japhub-text mb-1">Relatórios</h2>
        <p className="text-sm text-japhub-section-label mb-6">
          Dashboard Executivo acessível via link somente leitura (sem login). Exportação: PDF formatado, CSV/Excel e link compartilhável.
        </p>

        <div className="flex flex-wrap gap-2 border-b border-zinc-300 pb-4 mb-6">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={(e) => { e.preventDefault(); setTab(t.id); }}
                className={clsx(
                  'inline-flex items-center gap-2 min-w-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border shadow-sm',
                  tab === t.id
                    ? 'bg-japhub-text text-white border-zinc-700 shadow-md'
                    : 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'executivo' && (
          <>
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
            ) : execData ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                  <div className="rounded-xl border border-zinc-200 p-4 bg-white shadow-card">
                    <p className="text-sm text-zinc-500">Projetos ativos</p>
                    <p className="text-2xl font-bold text-zinc-900 mt-1">{execData.projetosAtivos}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 p-4 bg-white shadow-card">
                    <p className="text-sm text-zinc-500">% médio de progresso</p>
                    <p className="text-2xl font-bold text-zinc-900 mt-1">{execData.progressPercent}%</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 p-4 bg-white shadow-card flex items-center gap-2">
                    <span className="text-green-600 font-semibold">{execData.projetosNoPrazo} no prazo</span>
                    <span className="text-zinc-400">/</span>
                    <span className="text-red-600 font-semibold">{execData.projetosAtrasados} atrasados</span>
                  </div>
                  <div className="rounded-xl border border-zinc-200 p-4 bg-white shadow-card">
                    <p className="text-sm text-zinc-500">Tarefas entregues no mês</p>
                    <p className="text-2xl font-bold text-zinc-900 mt-1">{execData.tarefasEntreguesNoMes}</p>
                  </div>
                </div>

                {barData && (
                  <div className="mb-8">
                    <h3 className="text-sm font-semibold text-zinc-700 mb-4">Progresso por projeto (%)</h3>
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

                <div className="mb-6 flex justify-end">
                  <button
                    type="button"
                    onClick={handleShareLink}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-japhub-text text-white text-sm font-medium hover:opacity-90 border border-zinc-700 shadow-sm"
                  >
                    <Link2 className="w-4 h-4" />
                    Gerar link somente leitura
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-zinc-200">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200">
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Nome</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">PM</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Status</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Saúde</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Progresso</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Prazo</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Dias restantes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {execData.projects.map((p: ExecutiveProject) => (
                        <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                          <td className="py-3 px-4 font-medium text-zinc-900">{p.nome}</td>
                          <td className="py-3 px-4 text-zinc-600">{p.pm?.name ?? '—'}</td>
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
                          <td className="py-3 px-4 text-zinc-600">
                            {p.dataTerminoPlanejada
                              ? new Date(p.dataTerminoPlanejada).toLocaleDateString('pt-BR')
                              : '—'}
                          </td>
                          <td className={clsx('py-3 px-4 text-right font-medium', (p.diasRestantes ?? 0) < 0 ? 'text-red-600' : 'text-zinc-600')}>
                            {p.diasRestantes != null ? p.diasRestantes : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500">Não foi possível carregar os dados.</p>
            )}
          </>
        )}

        {tab === 'projeto' && (
          <>
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-700 mb-2">Projeto</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full max-w-xs rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:ring-2 focus:ring-zinc-800 focus:border-transparent"
              >
                <option value="">Selecione</option>
                {projectOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-48 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
              </div>
            ) : projectReport ? (
              <>
                {pieData && (
                  <div className="mb-8 max-w-sm">
                    <h3 className="text-sm font-semibold text-zinc-700 mb-4">Tarefas por status</h3>
                    <div className="h-64">
                      <Doughnut
                        data={pieData}
                        options={{ responsive: true, maintainAspectRatio: false }}
                      />
                    </div>
                  </div>
                )}

                <div className="mb-8">
                  <h3 className="text-sm font-semibold text-zinc-700 mb-4">Marcos</h3>
                  <ul className="space-y-3">
                    {projectReport.milestones.map((m) => {
                      const total = m.tarefas?.length ?? 0;
                      const done = m.tarefas?.filter((t) => t.status === 'CONCLUIDA').length ?? 0;
                      const pct = total ? Math.round((done / total) * 100) : 0;
                      return (
                        <li key={m.id} className="flex items-center gap-4 rounded-lg border border-zinc-200 p-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-zinc-900">{m.nome}</p>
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
                  <h3 className="text-sm font-semibold text-zinc-700 mb-4">Membros mais ativos (tarefas concluídas)</h3>
                  <div className="overflow-x-auto rounded-lg border border-zinc-200">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-zinc-50 border-b border-zinc-200">
                          <th className="text-left py-3 px-4 font-semibold text-zinc-700">Membro</th>
                          <th className="text-right py-3 px-4 font-semibold text-zinc-700">Tarefas concluídas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topMembers.map(({ name, count }) => (
                          <tr key={name} className="border-b border-zinc-100">
                            <td className="py-3 px-4 font-medium text-zinc-900">{name}</td>
                            <td className="py-3 px-4 text-right text-zinc-600">{count}</td>
                          </tr>
                        ))}
                        {topMembers.length === 0 && (
                          <tr>
                            <td colSpan={2} className="py-6 text-center text-zinc-500">Nenhum dado</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : projectId ? (
              <p className="text-sm text-zinc-500">Não foi possível carregar o relatório do projeto.</p>
            ) : (
              <p className="text-sm text-zinc-500">Selecione um projeto.</p>
            )}
          </>
        )}

        {tab === 'desempenho' && (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {(['week', 'month', '3months'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={(e) => { e.preventDefault(); setTeamPeriod(p); }}
                  className={clsx(
                    'inline-flex items-center justify-center min-w-[4rem] px-4 py-2 rounded-xl text-sm font-medium transition-all border shadow-sm',
                    teamPeriod === p
                      ? 'bg-japhub-text text-white border-zinc-700 shadow-md'
                      : 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                  )}
                >
                  <span>{p === 'week' ? 'Semana' : p === 'month' ? 'Mês' : '3 meses'}</span>
                </button>
              ))}
            </div>

            {loading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-zinc-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200">
                      <th className="text-left py-3 px-4 font-semibold text-zinc-700">Membro</th>
                      <th className="text-right py-3 px-4 font-semibold text-zinc-700">Concluídas</th>
                      <th className="text-right py-3 px-4 font-semibold text-zinc-700">No prazo</th>
                      <th className="text-right py-3 px-4 font-semibold text-zinc-700">Com atraso</th>
                      <th className="text-right py-3 px-4 font-semibold text-zinc-700">% pontualidade</th>
                      <th className="text-right py-3 px-4 font-semibold text-zinc-700">Horas est.</th>
                      <th className="text-right py-3 px-4 font-semibold text-zinc-700">Horas reais</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamData.map((r) => (
                      <tr
                        key={r.userId}
                        className={clsx(
                          'border-b border-zinc-100 hover:bg-zinc-50/50',
                          r.pontualidade < 70 && r.concluidas > 0 && 'bg-red-50'
                        )}
                      >
                        <td className="py-3 px-4 font-medium text-zinc-900">{r.name}</td>
                        <td className="py-3 px-4 text-right text-zinc-600">{r.concluidas}</td>
                        <td className="py-3 px-4 text-right text-zinc-600">{r.noPrazo}</td>
                        <td className="py-3 px-4 text-right text-zinc-600">{r.comAtraso}</td>
                        <td className="py-3 px-4 text-right text-zinc-600">{r.pontualidade}%</td>
                        <td className="py-3 px-4 text-right text-zinc-600">{r.horasEst}</td>
                        <td className="py-3 px-4 text-right text-zinc-600">{r.horasReais}</td>
                      </tr>
                    ))}
                    {teamData.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-zinc-500">Nenhum dado no período</td>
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
          <div className="fixed inset-0 bg-black/40 z-40" aria-hidden onClick={() => setShareModalOpen(false)} />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-zinc-900 mb-2">Link somente leitura</h3>
            <p className="text-sm text-zinc-500 mb-4">Válido por 7 dias.</p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-700 bg-zinc-50"
              />
              <button
                type="button"
                onClick={copyShareUrl}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-japhub-text text-white text-sm font-medium hover:opacity-90 border border-zinc-700 shadow-sm"
              >
                {shareCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {shareCopied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              className="mt-4 w-full py-2 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Fechar
            </button>
          </div>
        </>
      )}
    </div>
  );
};

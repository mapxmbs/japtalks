import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  CheckCircle,
  CheckCircle2,
  Calendar,
  Clock,
  DollarSign,
  Download,
  Edit,
  Phone,
  PhoneIncoming,
  Save,
  StickyNote,
  Target,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { MonthlyPerformanceItem, SemanaMetaItem } from '../../../services/japreceive/types';
import type { JapReceiveNotaItem } from '../../../services/japreceive/japreceiveApi';
import { PageToolbar } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';

/** Compatível com CobradorResumoItem e CobradorDetalhe da API */
export interface CollaboratorDetailData {
  id: string;
  name: string;
  avatar: string;
  meta: number;
  collected: number;
  performance: number;
  performanceLevel: 'Ruim' | 'Bom' | 'Ótimo' | 'Excelente';
  totalCalls: number;
  successRate: number;
  pendingTitles: number;
  notes?: string;
  metaCumprida?: boolean;
}

interface CollaboratorDetailProps {
  collaborator: CollaboratorDetailData;
  onBack: () => void;
  embedded?: boolean;
}

/** Dados de uma semana para a tela de metas por semana (cobranças são semanais) */
export interface SemanaMetaData {
  semanaLabel: string;
  periodo: string;
  clientesCobrados: number;
  clientesPendentes: number;
  ligacoesReativas: number;
  metaValor: number;
  valorArrecadado: number;
  metaCumprida: boolean;
  notas: string;
}

const recentActivitiesData = [
  { date: '28/01/2026', action: 'Ligação realizada', client: 'Transportadora XYZ', result: 'Acordo fechado - R$ 5.420' },
  { date: '28/01/2026', action: 'WhatsApp enviado', client: 'Frota Rápida Ltda', result: 'Aguardando resposta' },
  { date: '27/01/2026', action: 'Promessa de pagamento', client: 'Auto Peças Brasil', result: 'Vencimento 30/01' },
  { date: '27/01/2026', action: 'Título negativado', client: 'Logistics Express', result: 'Enviado ao SPC' },
];

const DEFAULT_PERFORMANCE_RULES = { ruim: 20, bom: 60, otimo: 80, excelente: 100 };

export function CollaboratorDetail({ collaborator, onBack, embedded = false }: CollaboratorDetailProps) {
  const [isEditingRules, setIsEditingRules] = useState(false);
  const [performanceRules, setPerformanceRules] = useState(DEFAULT_PERFORMANCE_RULES);
  const [selectedMonthWeeks, setSelectedMonthWeeks] = useState<string | null>(null);
  const [monthlyPerformance, setMonthlyPerformance] = useState<MonthlyPerformanceItem[]>([]);
  const [semanalPorMes, setSemanalPorMes] = useState<Record<string, SemanaMetaItem[]>>({});
  const [loadingDetalhe, setLoadingDetalhe] = useState(true);
  const [notasEnviadas, setNotasEnviadas] = useState<JapReceiveNotaItem[]>([]);
  const [loadingNotas, setLoadingNotas] = useState(true);
  const [searchActivity, setSearchActivity] = useState('');

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradorDetalhe(collaborator.id).then((detalhe) => {
      if (cancelled || !detalhe) return;
      setMonthlyPerformance(detalhe.monthlyPerformance ?? []);
      setSemanalPorMes(detalhe.semanalPorMes ?? {});
    }).catch(() => {}).finally(() => { if (!cancelled) setLoadingDetalhe(false); });
    return () => { cancelled = true; };
  }, [collaborator.id]);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradorNotas(collaborator.id).then((list) => {
      if (!cancelled) setNotasEnviadas(list);
    }).catch(() => { if (!cancelled) setNotasEnviadas([]); }).finally(() => { if (!cancelled) setLoadingNotas(false); });
    return () => { cancelled = true; };
  }, [collaborator.id]);

  const getPerformanceLevel = (percentage: number): string => {
    if (percentage >= performanceRules.excelente) return 'Excelente';
    if (percentage >= performanceRules.otimo) return 'Ótimo';
    if (percentage >= performanceRules.bom) return 'Bom';
    return 'Ruim';
  };

  const getPerformanceColor = (level: string) => {
    switch (level) {
      case 'Excelente':
        return 'bg-success-500';
      case 'Ótimo':
        return 'bg-info-500';
      case 'Bom':
        return 'bg-warning-500';
      case 'Ruim':
        return 'bg-error-500';
      default:
        return 'bg-japhub-gray-medium';
    }
  };

  const currentLevel = getPerformanceLevel(collaborator.performance);
  const metaCumprida = collaborator.metaCumprida ?? collaborator.collected >= collaborator.meta;

  const filteredActivities = searchActivity.trim()
    ? recentActivitiesData.filter(a => {
        const term = searchActivity.toLowerCase();
        return a.action.toLowerCase().includes(term) || a.client.toLowerCase().includes(term) || a.result.toLowerCase().includes(term);
      })
    : recentActivitiesData;

  const handleExportReport = () => {
    const rows = [
      ['Campo', 'Valor'],
      ['Cobrador', collaborator.name],
      ['Performance', `${collaborator.performance}%`],
      ['Nível', currentLevel],
      ['Meta', String(collaborator.meta)],
      ['Arrecadado', String(collaborator.collected)],
      ['Total de Ligações', String(collaborator.totalCalls)],
      ['Taxa de Sucesso', `${collaborator.successRate}%`],
      ['Títulos Pendentes', String(collaborator.pendingTitles)],
      ['', ''],
      ['Atividade Recente', ''],
      ['Data', 'Ação', 'Cliente', 'Resultado'],
      ...recentActivitiesData.map(a => [a.date, a.action, a.client, a.result]),
    ];
    const csv = rows.map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-cobrador-${collaborator.name.replace(/\s/g, '_')}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveRules = () => {
    setIsEditingRules(false);
    alert('Regras salvas com sucesso!');
  };

  const progressPct = Math.min(collaborator.performance, 100);

  const pageContent = (
    <>
      {/* breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mb-3">
        <button type="button" onClick={onBack} className="hover:text-japhub-black transition-colors font-medium">Colaboradores</button>
        <span>/</span>
        <span className="text-japhub-black font-medium truncate">{collaborator.name}</span>
      </nav>

      {/* header card */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4 mb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-bold text-sm shrink-0">
            {collaborator.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-japhub-black">{collaborator.name}</h2>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${getPerformanceColor(currentLevel)} text-white`}>
                {currentLevel}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <div className="flex-1 h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                <div className={`h-full ${getPerformanceColor(currentLevel)} rounded-full transition-all duration-500`} style={{ width: `${progressPct}%` }} />
              </div>
              <span className="text-xs font-bold text-japhub-black tabular-nums shrink-0">{collaborator.performance}%</span>
            </div>
          </div>
          <button type="button" onClick={handleExportReport} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-japhub-gray-medium/20 text-japhub-black rounded-lg hover:bg-japhub-gray-light transition-colors shrink-0">
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exportar</span>
          </button>
        </div>
      </div>

      {/* KPIs + meta banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="rounded-lg bg-japhub-gray-dark p-1.5"><DollarSign className="w-3.5 h-3.5 text-white" /></div>
            <span className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">Arrecadado</span>
          </div>
          <p className="text-base font-bold text-japhub-black tabular-nums">R$ {collaborator.collected.toLocaleString('pt-BR')}</p>
          <p className="text-[11px] text-japhub-gray-medium mt-0.5">Meta: R$ {collaborator.meta.toLocaleString('pt-BR')}</p>
        </div>
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="rounded-lg bg-japhub-gray-dark p-1.5"><Phone className="w-3.5 h-3.5 text-white" /></div>
            <span className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">Ligações</span>
          </div>
          <p className="text-base font-bold text-japhub-black tabular-nums">{collaborator.totalCalls}</p>
          <p className="text-[11px] text-japhub-gray-medium mt-0.5">Últimos 30 dias</p>
        </div>
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="rounded-lg bg-japhub-gray-dark p-1.5"><CheckCircle className="w-3.5 h-3.5 text-white" /></div>
            <span className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">Sucesso</span>
          </div>
          <p className="text-base font-bold text-japhub-black tabular-nums">{collaborator.successRate}%</p>
          <p className="text-[11px] text-japhub-gray-medium mt-0.5">Acordos fechados</p>
        </div>
        <div className={`rounded-xl border p-3 flex items-center gap-3 ${metaCumprida ? 'bg-success-50 border-success-200' : 'bg-error-50 border-error-200'}`}>
          <div className={`w-8 h-8 rounded-full ${metaCumprida ? 'bg-success-500' : 'bg-error-500'} flex items-center justify-center shrink-0`}>
            {metaCumprida ? <CheckCircle2 className="w-3.5 h-3.5 text-white" /> : <XCircle className="w-3.5 h-3.5 text-white" />}
          </div>
          <div className="min-w-0">
            <p className={`text-xs font-semibold ${metaCumprida ? 'text-success-900' : 'text-error-900'}`}>
              {metaCumprida ? 'Meta cumprida' : 'Meta não cumprida'}
            </p>
            <p className={`text-[11px] ${metaCumprida ? 'text-success-700' : 'text-error-700'}`}>
              {collaborator.performance}% da meta
            </p>
          </div>
        </div>
      </div>

      {/* Notas ao supervisor */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4 mb-4">
        <h3 className="text-xs font-semibold text-japhub-black mb-2 flex items-center gap-1.5 uppercase tracking-wider">
          <StickyNote className="w-3.5 h-3.5 text-japhub-gray-medium" />
          Notas ao supervisor
        </h3>
        {loadingNotas ? (
          <p className="text-xs text-japhub-gray-medium">Carregando...</p>
        ) : notasEnviadas.length === 0 ? (
          <p className="text-xs text-japhub-gray-medium italic">Nenhuma nota enviada ainda.</p>
        ) : (
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {notasEnviadas.map((nota) => (
              <div key={nota.id} className="rounded-lg border border-japhub-gray-medium/10 bg-japhub-gray-light/50 px-3 py-2">
                <p className="text-xs text-japhub-black whitespace-pre-wrap">{nota.descricao}</p>
                <p className="text-[11px] text-japhub-gray-medium mt-1">
                  {nota.data} {nota.horario}
                  {nota.dataEnvio && <> · Enviado em {nota.dataEnvio}</>}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Regras de desempenho */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-japhub-black uppercase tracking-wider">Regras de Desempenho</h3>
          <button
            type="button"
            onClick={() => setIsEditingRules(!isEditingRules)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-japhub-gray-medium/20 text-japhub-black rounded-lg hover:bg-japhub-gray-light transition-colors"
          >
            {isEditingRules ? <><X className="w-3 h-3" /> Cancelar</> : <><Edit className="w-3 h-3" /> Editar</>}
          </button>
        </div>

        {isEditingRules ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              <div className="bg-error-50 border border-error-200 rounded-lg p-2.5">
                <label className="block text-[11px] font-semibold text-error-900 mb-1">Ruim (≤ %)</label>
                <input type="number" min={0} max={100} value={performanceRules.ruim} onChange={(e) => setPerformanceRules((r) => ({ ...r, ruim: Number(e.target.value) || 0 }))} className="w-full px-2 py-1 text-xs border border-error-200 rounded bg-white" />
              </div>
              <div className="bg-warning-50 border border-warning-200 rounded-lg p-2.5">
                <label className="block text-[11px] font-semibold text-warning-900 mb-1">Bom (≥ %)</label>
                <input type="number" min={0} max={100} value={performanceRules.bom} onChange={(e) => setPerformanceRules((r) => ({ ...r, bom: Number(e.target.value) || 0 }))} className="w-full px-2 py-1 text-xs border border-warning-200 rounded bg-white" />
              </div>
              <div className="bg-info-50 border border-info-200 rounded-lg p-2.5">
                <label className="block text-[11px] font-semibold text-info-900 mb-1">Ótimo (≥ %)</label>
                <input type="number" min={0} max={100} value={performanceRules.otimo} onChange={(e) => setPerformanceRules((r) => ({ ...r, otimo: Number(e.target.value) || 0 }))} className="w-full px-2 py-1 text-xs border border-info-200 rounded bg-white" />
              </div>
              <div className="bg-success-50 border border-success-200 rounded-lg p-2.5">
                <label className="block text-[11px] font-semibold text-success-900 mb-1">Excelente (≥ %)</label>
                <input type="number" min={0} max={100} value={performanceRules.excelente} onChange={(e) => setPerformanceRules((r) => ({ ...r, excelente: Number(e.target.value) || 0 }))} className="w-full px-2 py-1 text-xs border border-success-200 rounded bg-white" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-japhub-gray-light">
              <button type="button" onClick={() => setIsEditingRules(false)} className="px-3 py-1 text-xs font-medium text-japhub-gray-medium border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light">Cancelar</button>
              <button type="button" onClick={handleSaveRules} className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium bg-success-600 text-white rounded-lg hover:bg-success-700"><Save className="w-3 h-3" /> Salvar</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {([
              { label: 'Ruim', value: performanceRules.ruim, prefix: '≤', bg: 'bg-error-50', border: 'border-error-200', text: 'text-error-900', Icon: AlertTriangle, iconColor: 'text-error-600' },
              { label: 'Bom', value: performanceRules.bom, prefix: '≥', bg: 'bg-warning-50', border: 'border-warning-200', text: 'text-warning-900', Icon: Target, iconColor: 'text-warning-600' },
              { label: 'Ótimo', value: performanceRules.otimo, prefix: '≥', bg: 'bg-info-50', border: 'border-info-200', text: 'text-info-900', Icon: TrendingUp, iconColor: 'text-info-600' },
              { label: 'Excelente', value: performanceRules.excelente, prefix: '≥', bg: 'bg-success-50', border: 'border-success-200', text: 'text-success-900', Icon: CheckCircle, iconColor: 'text-success-600' },
            ] as const).map((r) => (
              <div key={r.label} className={`${r.bg} border ${r.border} rounded-lg p-2.5`}>
                <div className="flex items-center justify-between mb-0.5">
                  <span className={`text-[11px] font-semibold ${r.text}`}>{r.label}</span>
                  <r.Icon className={`w-3 h-3 ${r.iconColor}`} />
                </div>
                <p className={`text-sm font-bold ${r.text} tabular-nums`}>{r.prefix} {r.value}%</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desempenho mensal + Atividades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4">
          <h3 className="text-xs font-semibold text-japhub-black mb-1 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-japhub-gray-medium" />
            Desempenho Mensal
          </h3>
          <p className="text-[11px] text-japhub-gray-medium mb-3">Clique em um mês para ver metas por semana.</p>
          <div className="space-y-2">
            {monthlyPerformance.map((month, index) => {
              const level = getPerformanceLevel(month.percentage);
              return (
                <button
                  type="button"
                  key={index}
                  onClick={() => setSelectedMonthWeeks(month.month)}
                  className="w-full text-left border border-japhub-gray-medium/10 rounded-lg px-3 py-2.5 hover:bg-japhub-gray-light/50 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-japhub-black">{month.month}</span>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${getPerformanceColor(level)} text-white`}>
                        {level} {month.percentage}%
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-japhub-gray-medium group-hover:text-japhub-black" />
                    </div>
                  </div>
                  <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPerformanceColor(level)} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.min(month.percentage, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-japhub-gray-medium mt-1">
                    <span>R$ {month.collected.toLocaleString('pt-BR')}</span>
                    <span>Meta: R$ {month.meta.toLocaleString('pt-BR')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4">
          <h3 className="text-xs font-semibold text-japhub-black mb-3 uppercase tracking-wider">Atividades Recentes</h3>
          <div className="space-y-2">
            {filteredActivities.map((activity, index) => (
              <div key={index} className="border-l-2 border-japhub-gray-medium/20 bg-japhub-gray-light/50 rounded-r-lg px-3 py-2">
                <div className="flex items-start justify-between mb-0.5">
                  <p className="text-xs font-semibold text-japhub-black">{activity.action}</p>
                  <span className="text-[11px] text-japhub-gray-medium whitespace-nowrap ml-2">{activity.date}</span>
                </div>
                <p className="text-[11px] text-japhub-gray-medium">{activity.client}</p>
                <p className="text-xs text-japhub-black font-medium mt-0.5">{activity.result}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedMonthWeeks && semanalPorMes[selectedMonthWeeks] && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-japhub-gray-light max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-japhub-gray-light px-5 py-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-japhub-black flex items-center gap-2">
                <Calendar className="w-4 h-4 text-japhub-gray-medium" />
                Metas por Semana — {selectedMonthWeeks}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedMonthWeeks(null)}
                className="p-2 rounded-lg hover:bg-japhub-gray-light text-japhub-gray-medium hover:text-japhub-black"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-japhub-gray-medium">
                Cada semana tem clientes e metas diferentes. Abaixo: cobrados, pendentes, reativas, meta e notas.
              </p>
              {semanalPorMes[selectedMonthWeeks].map((semana, idx) => (
                <div
                  key={idx}
                  className="border border-japhub-gray-light rounded-xl p-4 bg-japhub-gray-light/50"
                >
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <h3 className="font-bold text-japhub-black">{semana.semanaLabel}</h3>
                    <span className="text-sm text-japhub-gray-medium">{semana.periodo}</span>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-bold ${
                        semana.metaCumprida ? 'bg-success-100 text-success-800' : 'bg-error-100 text-error-800'
                      }`}
                    >
                      {semana.metaCumprida ? 'Meta cumprida' : 'Meta não cumprida'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <CheckCircle className="w-4 h-4 text-success-600" />
                        <span className="text-sm font-medium">Clientes cobrados</span>
                      </div>
                      <p className="text-xl font-bold text-japhub-black">{semana.clientesCobrados}</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <Clock className="w-4 h-4 text-warning-600" />
                        <span className="text-sm font-medium">Pendentes</span>
                      </div>
                      <p className="text-xl font-bold text-japhub-black">{semana.clientesPendentes}</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <PhoneIncoming className="w-4 h-4 text-info-600" />
                        <span className="text-sm font-medium">Ligações reativas</span>
                      </div>
                      <p className="text-xl font-bold text-japhub-black">{semana.ligacoesReativas}</p>
                      <p className="text-sm text-japhub-gray-medium mt-0.5">Cliente ligou precisando de apoio</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <Target className="w-4 h-4 text-japhub-gray-medium" />
                        <span className="text-sm font-medium">Meta da semana</span>
                      </div>
                      <p className="text-sm font-bold text-japhub-black">R$ {semana.valorArrecadado.toLocaleString('pt-BR')}</p>
                      <p className="text-sm text-japhub-gray-medium">Meta: R$ {semana.metaValor.toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                  {semana.notas ? (
                    <div className="flex gap-2 rounded-lg bg-warning-50 border border-warning-200 p-3">
                      <StickyNote className="w-4 h-4 text-warning-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-japhub-black whitespace-pre-wrap">{semana.notas}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-japhub-gray-medium italic">Nenhuma nota para esta semana.</p>
                  )}
                </div>
              ))}
            </div>
            <div className="sticky bottom-0 bg-japhub-gray-light border-t border-japhub-gray-light px-5 py-3 flex justify-end">
              <button type="button" onClick={() => setSelectedMonthWeeks(null)} className="px-4 py-1.5 text-sm font-medium bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black transition-colors">Fechar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) return pageContent;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar atividade..."
          searchValue={searchActivity}
          onSearchChange={setSearchActivity}
          rightActions={
            <button
              type="button"
              onClick={handleExportReport}
              className="flex h-10 items-center gap-2 px-4 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black transition-colors font-medium"
            >
              <Download className="w-4 h-4" />
              Exportar
            </button>
          }
        />
      }
    >
      {pageContent}
    </JappayPageScaffold>
  );
}

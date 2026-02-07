import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Users,
  User,
  Eye,
  ChevronDown,
  ChevronUp,
  FileText,
  Scale,
  Target,
  Phone,
  Calendar,
  AlertTriangle,
  CheckSquare,
  ArrowLeft,
  CheckCircle,
  Trash2,
  Pencil,
  Zap,
  LayoutDashboard,
} from 'lucide-react';
import { AdminDashboard } from './AdminDashboard';
import { CollaboratorsPanel } from './CollaboratorsPanel';
import { RelatorioPanel } from './RelatorioPanel';
import { NoticeBoard } from './NoticeBoard';
import { CollectionRulerPanel } from './CollectionRulerPanel';

interface CollectorData {
  id: number;
  name: string;
  avatar: string;
  meta: number;
  collected: number;
  lastUpdate: string;
  focoDia: {
    tipoCobranca: string;
    metaLigacoes: number;
    revisitasPendentes: number;
    acordosConfirmar: number;
  };
  agendaDia: Array<{ horario: string; atividade: string }>;
  pontosAtencao: string;
  acoesAmanha: string;
}

const initialCollectors: CollectorData[] = [
  {
    id: 1,
    name: 'João Silva',
    avatar: 'J',
    meta: 50000,
    collected: 38500,
    lastUpdate: '2 dias atrás',
    focoDia: { tipoCobranca: 'Proativa', metaLigacoes: 20, revisitasPendentes: 8, acordosConfirmar: 3 },
    agendaDia: [
      { horario: '08h00-08h15', atividade: 'Reunião rápida de alinhamento' },
      { horario: '08h15-10h30', atividade: 'Ligações Proativas' },
      { horario: '10h30-11h30', atividade: 'Revisitas' },
      { horario: '13h00-14h30', atividade: 'Ligações fora do foco' },
    ],
    pontosAtencao: 'Cliente XYZ atrasado há 60 dias. Necessita atenção especial.',
    acoesAmanha: 'Focar em acordos pendentes e clientes corporativos',
  },
  {
    id: 2,
    name: 'Maria Santos',
    avatar: 'M',
    meta: 35000,
    collected: 29800,
    lastUpdate: '1 dia atrás',
    focoDia: { tipoCobranca: 'Revisitas/SPC', metaLigacoes: 25, revisitasPendentes: 12, acordosConfirmar: 5 },
    agendaDia: [
      { horario: '08h00-08h15', atividade: 'Reunião rápida de alinhamento' },
      { horario: '08h15-10h30', atividade: 'Ligações Proativas' },
      { horario: '11h30-12h00', atividade: 'Atendimento WhatsApp' },
      { horario: '14h30-15h30', atividade: 'Seleção para SPC / Régua' },
    ],
    pontosAtencao: 'Alta taxa de promessas não cumpridas este mês',
    acoesAmanha: 'Priorizar confirmação de acordos e revisitas',
  },
  {
    id: 3,
    name: 'Pedro Costa',
    avatar: 'P',
    meta: 25000,
    collected: 21300,
    lastUpdate: '3 horas atrás',
    focoDia: { tipoCobranca: 'Proativa', metaLigacoes: 18, revisitasPendentes: 5, acordosConfirmar: 2 },
    agendaDia: [
      { horario: '08h00-08h15', atividade: 'Reunião rápida de alinhamento' },
      { horario: '08h15-10h30', atividade: 'Ligações Proativas' },
      { horario: '10h30-11h30', atividade: 'Revisitas' },
      { horario: '15h30-16h30', atividade: 'Acompanhamento de acordos' },
    ],
    pontosAtencao: 'Descreva situações encontradas',
    acoesAmanha: 'Planejar foco do próximo dia',
  },
  {
    id: 4,
    name: 'Ana Oliveira',
    avatar: 'A',
    meta: 45000,
    collected: 35600,
    lastUpdate: '5 horas atrás',
    focoDia: { tipoCobranca: 'Jurídico', metaLigacoes: 15, revisitasPendentes: 6, acordosConfirmar: 4 },
    agendaDia: [
      { horario: '08h00-08h15', atividade: 'Reunião rápida de alinhamento' },
      { horario: '08h15-10h30', atividade: 'Ligações Proativas' },
      { horario: '13h00-14h30', atividade: 'Ligações fora do foco' },
      { horario: '16h30-17h00', atividade: 'Fechamento diário' },
    ],
    pontosAtencao: 'Processos judiciais aguardando documentação',
    acoesAmanha: 'Concentrar em títulos negativados de alto valor',
  },
];

export function AdminCollectionPanel() {
  const navigate = useNavigate();
  const [collectors, setCollectors] = useState<CollectorData[]>(initialCollectors);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewedCollector, setViewedCollector] = useState<CollectorData | null>(null);
  const [showEPTModal, setShowEPTModal] = useState(false);
  const [showEPUModal, setShowEPUModal] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [showCollaboratorManagement, setShowCollaboratorManagement] = useState(false);
  const [showCollectionRuler, setShowCollectionRuler] = useState(false);
  const [showNoticeBoard, setShowNoticeBoard] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({});

  // EPT - formulário "Para Todos"
  const [eptTipoCobranca, setEptTipoCobranca] = useState('');
  const [eptMetaLigacoes, setEptMetaLigacoes] = useState<number>(20);
  const [eptPontosAtencao, setEptPontosAtencao] = useState('');
  const [eptAcoesAmanha, setEptAcoesAmanha] = useState('');

  // EPU - cobrador selecionado e formulário por usuário
  const [selectedCollector, setSelectedCollector] = useState<CollectorData | null>(null);
  const [epuFocoDia, setEpuFocoDia] = useState({ tipoCobranca: '', metaLigacoes: 0, revisitasPendentes: 0, acordosConfirmar: 0 });
  const [epuAgendaDia, setEpuAgendaDia] = useState<Array<{ horario: string; atividade: string }>>([]);
  const [epuPontosAtencao, setEpuPontosAtencao] = useState('');
  const [epuAcoesAmanha, setEpuAcoesAmanha] = useState('');
  const [epuMeta, setEpuMeta] = useState<number>(0);

  const applyEPT = () => {
    setCollectors((prev) =>
      prev.map((c) => ({
        ...c,
        focoDia: {
          ...c.focoDia,
          tipoCobranca: eptTipoCobranca || c.focoDia.tipoCobranca,
          metaLigacoes: eptMetaLigacoes ?? c.focoDia.metaLigacoes,
        },
        pontosAtencao: eptPontosAtencao || c.pontosAtencao,
        acoesAmanha: eptAcoesAmanha || c.acoesAmanha,
      }))
    );
    setShowEPTModal(false);
    setEptTipoCobranca('');
    setEptMetaLigacoes(20);
    setEptPontosAtencao('');
    setEptAcoesAmanha('');
  };

  const openEPUForCollector = (collector: CollectorData) => {
    setSelectedCollector(collector);
    setEpuFocoDia({ ...collector.focoDia });
    setEpuAgendaDia(collector.agendaDia.map((a) => ({ ...a })));
    setEpuPontosAtencao(collector.pontosAtencao);
    setEpuAcoesAmanha(collector.acoesAmanha);
    setEpuMeta(collector.meta);
    setShowEPUModal(true);
  };

  const saveEPU = () => {
    if (!selectedCollector) return;
    setCollectors((prev) =>
      prev.map((c) =>
        c.id === selectedCollector.id
          ? {
              ...c,
              focoDia: epuFocoDia,
              agendaDia: epuAgendaDia,
              pontosAtencao: epuPontosAtencao,
              acoesAmanha: epuAcoesAmanha,
              meta: epuMeta,
            }
          : c
      )
    );
    setShowEPUModal(false);
    setSelectedCollector(null);
  };

  const addEpuAgendaSlot = () => {
    setEpuAgendaDia((prev) => [...prev, { horario: '', atividade: '' }]);
  };

  const updateEpuAgendaSlot = (idx: number, field: 'horario' | 'atividade', value: string) => {
    setEpuAgendaDia((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const removeEpuAgendaSlot = (idx: number) => {
    setEpuAgendaDia((prev) => prev.filter((_, i) => i !== idx));
  };

  const viewCollectorDetails = (collector: CollectorData) => {
    setViewedCollector(collector);
    setShowViewModal(true);
  };

  const openEPUFromView = () => {
    if (!viewedCollector) return;
    setShowViewModal(false);
    openEPUForCollector(viewedCollector);
    setViewedCollector(null);
  };

  const toggleCardExpansion = (id: number) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (showReports) {
    return <RelatorioPanel onBack={() => setShowReports(false)} />;
  }

  if (showCollaboratorManagement) {
    return (
      <div className="p-8">
        <button
          type="button"
          onClick={() => setShowCollaboratorManagement(false)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar
        </button>
        <CollaboratorsPanel />
      </div>
    );
  }

  if (showCollectionRuler) {
    return <CollectionRulerPanel onBack={() => setShowCollectionRuler(false)} />;
  }

  if (showNoticeBoard) {
    return (
      <div className="p-8">
        <button
          type="button"
          onClick={() => setShowNoticeBoard(false)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar
        </button>
        <NoticeBoard mode="admin" />
      </div>
    );
  }

  if (showDashboard) {
    return (
      <div className="p-8">
        <button
          type="button"
          onClick={() => setShowDashboard(false)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar
        </button>
        <AdminDashboard />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-start gap-4">
          <div>
            <h2 className="text-3xl font-semibold text-gray-900">Regras de Cobrança</h2>
            <p className="text-gray-600 mt-2">Gerencie as regras para cada cobrador</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/japreceive')}
            className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-gray-200 hover:border-gray-400 hover:bg-gray-50 text-gray-600 hover:text-gray-900 transition-colors shrink-0"
            title="Voltar para seleção Cobrança (Admin / Usuário)"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setShowNoticeBoard(true)}
            className="px-4 py-2.5 bg-gray-700 text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 font-medium shadow-sm transition-colors"
          >
            <Bell className="w-5 h-5" />
            Avisos
          </button>
          <button
            type="button"
            onClick={() => setShowEPTModal(true)}
            className="px-4 py-2.5 bg-black text-white rounded-lg hover:bg-gray-900 flex items-center gap-2 font-medium shadow-sm transition-colors"
          >
            <Users className="w-5 h-5" />
            EPT - Editar Para Todos
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCollector(null);
              setShowEPUModal(true);
            }}
            className="px-4 py-2.5 bg-gray-800 text-white rounded-lg hover:bg-gray-900 flex items-center gap-2 font-medium shadow-sm transition-colors"
          >
            <User className="w-5 h-5" />
            EPU - Editar Por Usuário
          </button>
        </div>
      </div>

      {/* Grid de cobradores - 4 cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {collectors.map((collector) => {
          const percentage = (collector.collected / collector.meta) * 100;
          const isExpanded = expandedCards[collector.id];
          return (
            <div
              key={collector.id}
              className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center text-white font-semibold text-lg flex-shrink-0">
                    {collector.avatar}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{collector.name}</h3>
                    <p className="text-sm text-gray-500">Última atualização: {collector.lastUpdate}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => viewCollectorDetails(collector)}
                    className="p-2 bg-black hover:bg-gray-800 rounded-lg transition-colors text-white"
                    title="Visualizar detalhes das atividades"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEPUForCollector(collector)}
                    className="p-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors text-white"
                    title="Editar regras deste cobrador"
                  >
                    <Pencil className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">Meta de Cobrança</span>
                  <span className="text-sm font-semibold text-gray-900">{percentage.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      percentage >= 100 ? 'bg-green-500' : percentage >= 70 ? 'bg-blue-500' : 'bg-orange-500'
                    }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-gray-500">R$ {collector.collected.toLocaleString('pt-BR')}</span>
                  <span className="text-xs text-gray-500">R$ {collector.meta.toLocaleString('pt-BR')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleCardExpansion(collector.id)}
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center gap-2 text-gray-700 font-medium transition-colors"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    Ocultar Detalhes
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" />
                    Ver Mais Detalhes
                  </>
                )}
              </button>

              {isExpanded && (
                <div className="mt-4 space-y-4 pt-4 border-t border-gray-100">
                  <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                    <h4 className="font-semibold text-sm text-green-900 mb-2 flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Foco do Dia
                    </h4>
                    <div className="space-y-1 text-xs text-green-800">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="w-3 h-3" />
                        <span>Tipo de cobrança: <strong>{collector.focoDia.tipoCobranca}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3 h-3" />
                        <span>Meta de ligações: <strong>{collector.focoDia.metaLigacoes} clientes</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Revisitas pendentes: <strong>{collector.focoDia.revisitasPendentes}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Acordos a confirmar: <strong>{collector.focoDia.acordosConfirmar}</strong></span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-gray-900 mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Agenda do Dia
                    </h4>
                    <div className="text-xs text-gray-600 space-y-1">
                      {collector.agendaDia.map((item, idx) => (
                        <div key={idx} className="flex gap-2">
                          <span className="font-medium text-blue-600">{item.horario}</span>
                          <span>→ {item.atividade}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-200">
                    <h4 className="font-semibold text-sm text-yellow-900 mb-1 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Pontos de Atenção / Gargalos
                    </h4>
                    <p className="text-xs text-yellow-800">{collector.pontosAtencao}</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                    <h4 className="font-semibold text-sm text-purple-900 mb-1">Ações para Amanhã</h4>
                    <p className="text-xs text-purple-800">{collector.acoesAmanha}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Cartões: Dashboard, Relatórios, Colaboradores e Régua de Cobrança */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <button
          type="button"
          onClick={() => setShowDashboard(true)}
          className="bg-white rounded-2xl border-2 border-gray-200 p-8 text-center hover:shadow-lg transition-all cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Dashboard</h3>
          <p className="text-gray-600 text-sm">
            Visão geral do sistema de cobrança e desempenho da equipe.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setShowReports(true)}
          className="bg-white rounded-2xl border-2 border-gray-200 p-8 text-center hover:shadow-lg transition-all cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Relatórios</h3>
          <p className="text-gray-600 text-sm">
            Visualize relatórios detalhados de cobranças e desempenho da equipe.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setShowCollaboratorManagement(true)}
          className="bg-white rounded-2xl border-2 border-gray-200 p-8 text-center hover:shadow-lg transition-all cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Colaboradores</h3>
          <p className="text-gray-600 text-sm">
            Gerencie todos os colaboradores e suas permissões no sistema.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setShowCollectionRuler(true)}
          className="bg-white rounded-2xl border-2 border-gray-200 p-8 text-center hover:shadow-lg transition-all cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <Scale className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Régua de Cobrança</h3>
          <p className="text-gray-600 text-sm">
            Configure réguas de cobrança personalizadas para cada cliente.
          </p>
        </button>
      </div>

      {/* Modal Visualização Detalhada das Atividades */}
      {showViewModal && viewedCollector && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4"
          onClick={() => { setShowViewModal(false); setViewedCollector(null); }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-t-xl sticky top-0">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold text-white">
                  {viewedCollector.avatar}
                </div>
                <div>
                  <h2 className="text-2xl font-semibold">{viewedCollector.name}</h2>
                  <p className="text-blue-100">Visualização Detalhada das Atividades</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Foco do Dia */}
              <div className="bg-green-50 rounded-lg p-6 border-2 border-green-300">
                <h3 className="text-lg font-bold text-green-900 mb-4 flex items-center gap-2">
                  <Target className="w-6 h-6" />
                  Foco do Dia
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <div className="text-sm text-gray-600 mb-1">Tipo de Cobrança</div>
                    <div className="text-xl font-bold text-green-900">{viewedCollector.focoDia.tipoCobranca}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <div className="text-sm text-gray-600 mb-1">Meta de Ligações</div>
                    <div className="text-xl font-bold text-green-900">{viewedCollector.focoDia.metaLigacoes} clientes</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <div className="text-sm text-gray-600 mb-1">Revisitas Pendentes</div>
                    <div className="text-xl font-bold text-green-900">{viewedCollector.focoDia.revisitasPendentes}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <div className="text-sm text-gray-600 mb-1">Acordos a Confirmar</div>
                    <div className="text-xl font-bold text-green-900">{viewedCollector.focoDia.acordosConfirmar}</div>
                  </div>
                </div>
              </div>

              {/* Agenda do Dia */}
              <div className="bg-blue-50 rounded-lg p-6 border-2 border-blue-300">
                <h3 className="text-lg font-bold text-blue-900 mb-4 flex items-center gap-2">
                  <Calendar className="w-6 h-6" />
                  Agenda do Dia
                </h3>
                <div className="space-y-3">
                  {viewedCollector.agendaDia.map((item, idx) => (
                    <div key={idx} className="bg-white rounded-lg p-4 border border-blue-200 flex items-center gap-4">
                      <div className="bg-blue-600 text-white px-3 py-2 rounded-lg font-semibold text-sm min-w-[140px] text-center">
                        {item.horario}
                      </div>
                      <div className="text-gray-900">→ {item.atividade}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pontos de Atenção / Gargalos */}
              <div className="bg-yellow-50 rounded-lg p-6 border-2 border-yellow-300">
                <h3 className="text-lg font-bold text-yellow-900 mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6" />
                  Pontos de Atenção / Gargalos
                </h3>
                <div className="bg-white rounded-lg p-4 border border-yellow-200">
                  <p className="text-gray-800">{viewedCollector.pontosAtencao}</p>
                </div>
              </div>

              {/* Ações para Amanhã */}
              <div className="bg-purple-50 rounded-lg p-6 border-2 border-purple-300">
                <h3 className="text-lg font-bold text-purple-900 mb-3 flex items-center gap-2">
                  <Zap className="w-6 h-6" />
                  Ações para Amanhã
                </h3>
                <div className="bg-white rounded-lg p-4 border border-purple-200">
                  <p className="text-gray-800">{viewedCollector.acoesAmanha}</p>
                </div>
              </div>

              {/* Meta de Cobrança */}
              <div className="bg-gray-50 rounded-lg p-6 border-2 border-gray-300">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Meta de Cobrança</h3>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-gray-700">Progresso</span>
                  <span className="text-2xl font-bold text-gray-900">
                    {((viewedCollector.collected / viewedCollector.meta) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-4 bg-gray-200 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all"
                    style={{ width: `${Math.min((viewedCollector.collected / viewedCollector.meta) * 100, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>R$ {viewedCollector.collected.toLocaleString('pt-BR')}</span>
                  <span>R$ {viewedCollector.meta.toLocaleString('pt-BR')}</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-gray-50 rounded-b-xl flex justify-end gap-3">
              <button
                type="button"
                onClick={openEPUFromView}
                className="px-6 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium flex items-center gap-2"
              >
                <Pencil className="w-4 h-4" />
                Editar Regras
              </button>
              <button
                type="button"
                onClick={() => { setShowViewModal(false); setViewedCollector(null); }}
                className="px-6 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal EPT - Editar Para Todos */}
      {showEPTModal && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4"
          onClick={() => setShowEPTModal(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-blue-600 text-white p-6 rounded-t-xl sticky top-0">
              <h2 className="text-2xl font-semibold">EPT - Editar Para Todos</h2>
              <p className="text-blue-100 mt-1">Aplique configurações gerais para todos os cobradores</p>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-semibold text-lg text-gray-900 mb-3">Foco do Dia (Para Todos)</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Cobrança</label>
                    <input
                      type="text"
                      value={eptTipoCobranca}
                      onChange={(e) => setEptTipoCobranca(e.target.value)}
                      placeholder="Ex: Proativa"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Meta de Ligações</label>
                    <input
                      type="number"
                      value={eptMetaLigacoes}
                      onChange={(e) => setEptMetaLigacoes(Number(e.target.value) || 0)}
                      placeholder="Ex: 20"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pontos de Atenção Gerais</label>
                <textarea
                  rows={3}
                  value={eptPontosAtencao}
                  onChange={(e) => setEptPontosAtencao(e.target.value)}
                  placeholder="Descreva situações gerais que todos devem observar..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ações para Amanhã (Geral)</label>
                <textarea
                  rows={3}
                  value={eptAcoesAmanha}
                  onChange={(e) => setEptAcoesAmanha(e.target.value)}
                  placeholder="Planeje o foco geral do próximo dia..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={applyEPT}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Aplicar Para Todos
                </button>
                <button
                  type="button"
                  onClick={() => setShowEPTModal(false)}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal EPU - Editar Por Usuário */}
      {showEPUModal && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowEPUModal(false);
            setSelectedCollector(null);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-purple-600 text-white p-6 rounded-t-xl sticky top-0">
              <h2 className="text-2xl font-semibold">EPU - Editar Por Usuário</h2>
              <p className="text-purple-100 mt-1">
                {selectedCollector ? `Editando ${selectedCollector.name}` : 'Selecione um cobrador para editar'}
              </p>
            </div>
            <div className="p-6">
              {!selectedCollector ? (
                <div className="space-y-2">
                  <p className="text-gray-600 mb-4">Selecione um cobrador:</p>
                  {collectors.map((collector) => (
                    <button
                      key={collector.id}
                      type="button"
                      onClick={() => openEPUForCollector(collector)}
                      className="w-full p-4 border-2 border-gray-200 rounded-lg hover:bg-gray-50 hover:border-purple-300 flex items-center gap-3 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white font-semibold">
                        {collector.avatar}
                      </div>
                      <span className="font-medium text-gray-900">{collector.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900 mb-3">Foco do Dia</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Cobrança</label>
                        <input
                          type="text"
                          value={epuFocoDia.tipoCobranca}
                          onChange={(e) => setEpuFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Meta de Ligações</label>
                        <input
                          type="number"
                          value={epuFocoDia.metaLigacoes}
                          onChange={(e) => setEpuFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Revisitas Pendentes</label>
                        <input
                          type="number"
                          value={epuFocoDia.revisitasPendentes}
                          onChange={(e) => setEpuFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Acordos a Confirmar</label>
                        <input
                          type="number"
                          value={epuFocoDia.acordosConfirmar}
                          onChange={(e) => setEpuFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900 mb-3">Agenda do Dia</h3>
                    <div className="space-y-3">
                      {epuAgendaDia.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-[1fr_2fr_auto] gap-3 items-center">
                          <input
                            type="text"
                            value={item.horario}
                            onChange={(e) => updateEpuAgendaSlot(idx, 'horario', e.target.value)}
                            placeholder="Horário"
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          />
                          <input
                            type="text"
                            value={item.atividade}
                            onChange={(e) => updateEpuAgendaSlot(idx, 'atividade', e.target.value)}
                            placeholder="Atividade"
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => removeEpuAgendaSlot(idx)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Remover"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={addEpuAgendaSlot}
                        className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                      >
                        + Adicionar horário
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Pontos de Atenção / Gargalos</label>
                    <textarea
                      rows={3}
                      value={epuPontosAtencao}
                      onChange={(e) => setEpuPontosAtencao(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-y"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Ações para Amanhã</label>
                    <textarea
                      rows={3}
                      value={epuAcoesAmanha}
                      onChange={(e) => setEpuAcoesAmanha(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-y"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Meta Mensal (R$)</label>
                    <input
                      type="number"
                      value={epuMeta}
                      onChange={(e) => setEpuMeta(Number(e.target.value) || 0)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}
              <div className="flex gap-3 mt-6">
                {selectedCollector && (
                  <button
                    type="button"
                    onClick={saveEPU}
                    className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Salvar Alterações
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowEPUModal(false);
                    setSelectedCollector(null);
                  }}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium"
                >
                  {selectedCollector ? 'Cancelar' : 'Fechar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

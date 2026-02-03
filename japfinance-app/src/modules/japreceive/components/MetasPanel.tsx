import { ArrowLeft, Target, TrendingUp, DollarSign, Calendar, Award, AlertCircle, CheckCircle, BarChart3, Phone, Users, Clock } from 'lucide-react';

interface MetaDetalhada {
  tipo: string;
  metaValor: number;
  realizadoValor: number;
  metaQuantidade: number;
  realizadoQuantidade: number;
  cor: 'blue' | 'green' | 'purple' | 'orange';
}

interface HistoricoSemanal {
  semana: string;
  realizado: number;
  meta: number;
}

interface MetasPanelProps {
  onBack: () => void;
}

const cardCorClasses: Record<MetaDetalhada['cor'], { bg: string; text: string; border: string; progress: string }> = {
  blue: { bg: 'from-blue-50 to-white', text: 'text-blue-600', border: 'border-blue-200', progress: 'bg-blue-500' },
  green: { bg: 'from-green-50 to-white', text: 'text-green-600', border: 'border-green-200', progress: 'bg-green-500' },
  purple: { bg: 'from-purple-50 to-white', text: 'text-purple-600', border: 'border-purple-200', progress: 'bg-purple-500' },
  orange: { bg: 'from-orange-50 to-white', text: 'text-orange-600', border: 'border-orange-200', progress: 'bg-orange-500' },
};

export function MetasPanel({ onBack }: MetasPanelProps) {
  const usuario = { nome: 'João Silva', avatar: 'J', cargo: 'Cobrador', supervisor: 'Admin' };
  const metaMensal = 35000;
  const realizadoMensal = 28500;
  const percentualMensal = (realizadoMensal / metaMensal) * 100;
  const faltante = metaMensal - realizadoMensal;

  const metasDetalhadas: MetaDetalhada[] = [
    { tipo: 'Cobrança Proativa', metaValor: 15000, realizadoValor: 12500, metaQuantidade: 80, realizadoQuantidade: 65, cor: 'blue' },
    { tipo: 'Cobrança Reativa', metaValor: 10000, realizadoValor: 9000, metaQuantidade: 50, realizadoQuantidade: 45, cor: 'green' },
    { tipo: 'SPC / Régua', metaValor: 7000, realizadoValor: 5000, metaQuantidade: 30, realizadoQuantidade: 20, cor: 'purple' },
    { tipo: 'Acordos', metaValor: 3000, realizadoValor: 2000, metaQuantidade: 15, realizadoQuantidade: 12, cor: 'orange' },
  ];

  const historicoSemanal: HistoricoSemanal[] = [
    { semana: 'Semana 1', realizado: 6500, meta: 8750 },
    { semana: 'Semana 2', realizado: 7200, meta: 8750 },
    { semana: 'Semana 3', realizado: 8100, meta: 8750 },
    { semana: 'Semana 4', realizado: 6700, meta: 8750 },
  ];

  const atividadesRealizadas = {
    ligacoesRealizadas: 245,
    metaLigacoes: 320,
    clientesContatados: 180,
    metaClientes: 200,
    acordosFechados: 42,
    metaAcordos: 50,
    revisitasFeitas: 15,
    metaRevisitas: 20,
  };

  const calcularPercentual = (realizado: number, meta: number) => (meta > 0 ? (realizado / meta) * 100 : 0);

  const progressBarGeralClass =
    percentualMensal >= 100
      ? 'bg-gradient-to-r from-green-500 to-green-600'
      : percentualMensal >= 70
        ? 'bg-gradient-to-r from-blue-500 to-blue-600'
        : 'bg-gradient-to-r from-orange-500 to-orange-600';

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-gray-100">
          <ArrowLeft className="h-6 w-6 text-gray-700" />
        </button>
        <div className="flex-1">
          <h2 className="text-3xl font-semibold text-gray-900">MINHAS METAS</h2>
          <p className="mt-2 text-gray-600">Acompanhe seu desempenho e metas atribuídas • Janeiro 2026</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-4 shadow-md">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-lg font-semibold text-white">{usuario.avatar}</div>
          <div>
            <p className="font-semibold text-gray-900">{usuario.nome}</p>
            <p className="text-sm text-gray-600">{usuario.cargo}</p>
          </div>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <Target className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Meta Mensal</p>
          <p className="text-2xl font-bold text-gray-900">R$ {metaMensal.toLocaleString('pt-BR')}</p>
        </div>
        <div className="rounded-xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Realizado</p>
          <p className="text-2xl font-bold text-green-600">R$ {realizadoMensal.toLocaleString('pt-BR')}</p>
        </div>
        <div className="rounded-xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Atingido</p>
          <p className="text-2xl font-bold text-purple-600">{percentualMensal.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Faltante</p>
          <p className="text-2xl font-bold text-orange-600">R$ {faltante.toLocaleString('pt-BR')}</p>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Progresso Geral da Meta</h3>
          <span className="text-2xl font-bold text-gray-900">{percentualMensal.toFixed(1)}%</span>
        </div>
        <div className="h-6 overflow-hidden rounded-full bg-gray-200 shadow-inner">
          <div className={`h-full transition-all duration-500 ${progressBarGeralClass}`} style={{ width: `${Math.min(percentualMensal, 100)}%` }} />
        </div>
        <div className="mt-3 flex justify-between">
          <span className="text-sm font-medium text-gray-600">Realizado: R$ {realizadoMensal.toLocaleString('pt-BR')}</span>
          <span className="text-sm font-medium text-gray-600">Meta: R$ {metaMensal.toLocaleString('pt-BR')}</span>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="rounded-t-xl bg-black p-6 text-white">
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <BarChart3 className="h-6 w-6" />
            Metas Detalhadas por Tipo de Cobrança
          </h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {metasDetalhadas.map((meta, index) => {
              const classes = cardCorClasses[meta.cor];
              const percentualValor = calcularPercentual(meta.realizadoValor, meta.metaValor);
              const percentualQuantidade = calcularPercentual(meta.realizadoQuantidade, meta.metaQuantidade);
              return (
                <div key={index} className={`rounded-xl border-2 ${classes.border} bg-gradient-to-br ${classes.bg} p-6 shadow-md`}>
                  <h4 className={`mb-4 text-lg font-semibold ${classes.text}`}>{meta.tipo}</h4>
                  <div className="mb-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm text-gray-600">Meta de Valor</span>
                      <span className="text-sm font-bold text-gray-900">{percentualValor.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                      <div className={`h-full transition-all duration-500 ${classes.progress}`} style={{ width: `${Math.min(percentualValor, 100)}%` }} />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-gray-600">
                      <span>R$ {meta.realizadoValor.toLocaleString('pt-BR')}</span>
                      <span>R$ {meta.metaValor.toLocaleString('pt-BR')}</span>
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm text-gray-600">Meta de Quantidade</span>
                      <span className="text-sm font-bold text-gray-900">{percentualQuantidade.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                      <div className={`h-full transition-all duration-500 ${classes.progress}`} style={{ width: `${Math.min(percentualQuantidade, 100)}%` }} />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-gray-600">
                      <span>{meta.realizadoQuantidade} operações</span>
                      <span>{meta.metaQuantidade} operações</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="rounded-t-xl bg-black p-6 text-white">
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <Calendar className="h-6 w-6" />
            Histórico Semanal - Janeiro 2026
          </h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {historicoSemanal.map((semana, index) => {
              const percentual = calcularPercentual(semana.realizado, semana.meta);
              const atingiu = percentual >= 100;
              return (
                <div key={index} className={`rounded-lg border-2 p-4 ${atingiu ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-white'}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-900">{semana.semana}</span>
                      {atingiu && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500 px-3 py-1 text-xs font-medium text-white">
                          <CheckCircle className="h-3 w-3" />
                          Meta Atingida
                        </span>
                      )}
                    </div>
                    <span className={`text-lg font-bold ${atingiu ? 'text-green-600' : 'text-gray-900'}`}>{percentual.toFixed(1)}%</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className={`h-full transition-all duration-500 ${atingiu ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'}`}
                      style={{ width: `${Math.min(percentual, 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-600">
                      Realizado: <span className="font-semibold text-gray-900">R$ {semana.realizado.toLocaleString('pt-BR')}</span>
                    </span>
                    <span className="text-gray-600">
                      Meta: <span className="font-semibold text-gray-900">R$ {semana.meta.toLocaleString('pt-BR')}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="rounded-t-xl bg-black p-6 text-white">
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <Award className="h-6 w-6" />
            Métricas de Atividades
          </h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-lg border-2 border-blue-200 bg-blue-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black">
                  <Phone className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900">Ligações Realizadas</h4>
              </div>
              <div className="mb-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm text-gray-600">Progresso</span>
                  <span className="text-sm font-bold text-gray-900">
                    {calcularPercentual(atividadesRealizadas.ligacoesRealizadas, atividadesRealizadas.metaLigacoes).toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-blue-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(calcularPercentual(atividadesRealizadas.ligacoesRealizadas, atividadesRealizadas.metaLigacoes), 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-gray-600">
                  Realizado: <span className="font-semibold text-gray-900">{atividadesRealizadas.ligacoesRealizadas}</span>
                </span>
                <span className="text-gray-600">
                  Meta: <span className="font-semibold text-gray-900">{atividadesRealizadas.metaLigacoes}</span>
                </span>
              </div>
            </div>
            <div className="rounded-lg border-2 border-green-200 bg-green-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black">
                  <Users className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900">Clientes Contatados</h4>
              </div>
              <div className="mb-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm text-gray-600">Progresso</span>
                  <span className="text-sm font-bold text-gray-900">
                    {calcularPercentual(atividadesRealizadas.clientesContatados, atividadesRealizadas.metaClientes).toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-green-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(calcularPercentual(atividadesRealizadas.clientesContatados, atividadesRealizadas.metaClientes), 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-gray-600">
                  Realizado: <span className="font-semibold text-gray-900">{atividadesRealizadas.clientesContatados}</span>
                </span>
                <span className="text-gray-600">
                  Meta: <span className="font-semibold text-gray-900">{atividadesRealizadas.metaClientes}</span>
                </span>
              </div>
            </div>
            <div className="rounded-lg border-2 border-purple-200 bg-purple-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black">
                  <CheckCircle className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900">Acordos Fechados</h4>
              </div>
              <div className="mb-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm text-gray-600">Progresso</span>
                  <span className="text-sm font-bold text-gray-900">
                    {calcularPercentual(atividadesRealizadas.acordosFechados, atividadesRealizadas.metaAcordos).toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-purple-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(calcularPercentual(atividadesRealizadas.acordosFechados, atividadesRealizadas.metaAcordos), 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-gray-600">
                  Realizado: <span className="font-semibold text-gray-900">{atividadesRealizadas.acordosFechados}</span>
                </span>
                <span className="text-gray-600">
                  Meta: <span className="font-semibold text-gray-900">{atividadesRealizadas.metaAcordos}</span>
                </span>
              </div>
            </div>
            <div className="rounded-lg border-2 border-orange-200 bg-orange-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black">
                  <Clock className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900">Revisitas Realizadas</h4>
              </div>
              <div className="mb-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm text-gray-600">Progresso</span>
                  <span className="text-sm font-bold text-gray-900">
                    {calcularPercentual(atividadesRealizadas.revisitasFeitas, atividadesRealizadas.metaRevisitas).toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-orange-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(calcularPercentual(atividadesRealizadas.revisitasFeitas, atividadesRealizadas.metaRevisitas), 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-gray-600">
                  Realizado: <span className="font-semibold text-gray-900">{atividadesRealizadas.revisitasFeitas}</span>
                </span>
                <span className="text-gray-600">
                  Meta: <span className="font-semibold text-gray-900">{atividadesRealizadas.metaRevisitas}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t-2 border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              <span className="font-medium">Supervisor Responsável:</span> {usuario.supervisor}
            </span>
            <span>
              <span className="font-medium">Período:</span> Janeiro 2026
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

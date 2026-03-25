import { useState, useEffect } from 'react';
import { ArrowLeft, Target, TrendingUp, DollarSign, Calendar, Award, AlertCircle, CheckCircle, BarChart3, Phone, Users } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorDetalhe, SemanaMetaItem } from '../../../services/japreceive/types';

interface HistoricoSemanal {
  semana: string;
  realizado: number;
  meta: number;
}

interface MetasPanelProps {
  onBack: () => void;
  /** Quando true, oculta a seta ao lado do título (voltar só pelo link superior do JAPReceive). */
  hideInlineBack?: boolean;
}

const MESES: Record<string, string> = {
  '01': 'Janeiro', '02': 'Fevereiro', '03': 'Março', '04': 'Abril',
  '05': 'Maio', '06': 'Junho', '07': 'Julho', '08': 'Agosto',
  '09': 'Setembro', '10': 'Outubro', '11': 'Novembro', '12': 'Dezembro',
};

function getMesAnoAtual(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${MESES[m] ?? m} ${y}`;
}

const calcularPercentual = (realizado: number, meta: number) => (meta > 0 ? (realizado / meta) * 100 : 0);

export function MetasPanel({ onBack, hideInlineBack = false }: MetasPanelProps) {
  const pagePad = hideInlineBack ? 'px-6 sm:px-8 pb-8 pt-0' : 'p-8';
  const [detalhe, setDetalhe] = useState<CobradorDetalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradorMeDetalhe()
      .then((data) => {
        if (!cancelled) {
          setDetalhe(data ?? null);
          setError(data ? null : 'Dados não encontrados');
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message || e?.message || 'Erro ao carregar metas');
          setDetalhe(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className={pagePad}>
        {!hideInlineBack && (
          <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-japhub-gray-light">
            <ArrowLeft className="h-5 w-5 text-japhub-gray-medium" />
          </button>
        )}
        <div className="py-12 text-center text-japhub-gray-medium">Carregando metas...</div>
      </div>
    );
  }

  if (error || !detalhe) {
    return (
      <div className={pagePad}>
        {!hideInlineBack && (
          <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-japhub-gray-light">
            <ArrowLeft className="h-5 w-5 text-japhub-gray-medium" />
          </button>
        )}
        <div className="py-4 px-4 rounded-lg bg-red-50 text-red-700">{error ?? 'Dados não encontrados'}</div>
      </div>
    );
  }

  const metaMensal = detalhe.meta;
  const realizadoMensal = detalhe.collected;
  const percentualMensal = detalhe.performance;
  const faltante = Math.max(0, metaMensal - realizadoMensal);
  const mesAnoLabel = getMesAnoAtual();

  const historicoSemanal: HistoricoSemanal[] = (() => {
    const primeiroMes = detalhe.monthlyPerformance[0];
    if (!primeiroMes) return [];
    const semanas: SemanaMetaItem[] = detalhe.semanalPorMes[primeiroMes.month] ?? [];
    return semanas.map((s) => ({
      semana: s.semanaLabel,
      realizado: s.valorArrecadado,
      meta: s.metaValor,
    }));
  })();

  const progressBarGeralClass =
    percentualMensal >= 100
      ? 'bg-gradient-to-r from-green-500 to-green-600'
      : percentualMensal >= 70
        ? 'bg-gradient-to-r from-blue-500 to-blue-600'
        : 'bg-gradient-to-r from-orange-500 to-orange-600';

  return (
    <div className={pagePad}>
      <div className={`flex items-center gap-4 ${hideInlineBack ? 'mb-6' : 'mb-8'}`}>
        {!hideInlineBack && (
          <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-japhub-gray-light">
            <ArrowLeft className="h-5 w-5 text-japhub-gray-medium" />
          </button>
        )}
        <div className="flex-1">
          <h2 className="text-3xl font-semibold text-japhub-black">MINHAS METAS</h2>
          <p className="mt-2 text-japhub-gray-medium">Acompanhe seu desempenho e metas atribuídas • {mesAnoLabel}</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border-2 border-japhub-gray-light bg-white p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-japhub-gray-dark text-lg font-semibold text-white">{detalhe.avatar}</div>
          <div>
            <p className="font-semibold text-japhub-black">{detalhe.name}</p>
            <p className="text-sm text-japhub-gray-medium">Cobrador</p>
          </div>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
              <Target className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-japhub-gray-medium">Meta Mensal</p>
          <p className="text-2xl font-bold text-japhub-black">R$ {metaMensal.toLocaleString('pt-BR')}</p>
        </div>
        <div className="rounded-xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
              <DollarSign className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-japhub-gray-medium">Realizado</p>
          <p className="text-2xl font-bold text-green-600">R$ {realizadoMensal.toLocaleString('pt-BR')}</p>
        </div>
        <div className="rounded-xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-japhub-gray-medium">Atingido</p>
          <p className="text-2xl font-bold text-purple-600">{percentualMensal.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
              <AlertCircle className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-japhub-gray-medium">Faltante</p>
          <p className="text-2xl font-bold text-orange-600">R$ {faltante.toLocaleString('pt-BR')}</p>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-japhub-gray-light bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-japhub-black">Progresso Geral da Meta</h3>
          <span className="text-2xl font-bold text-japhub-black">{percentualMensal.toFixed(1)}%</span>
        </div>
        <div className="h-6 overflow-hidden rounded-full bg-japhub-gray-light shadow-inner">
          <div className={`h-full transition-all duration-500 ${progressBarGeralClass}`} style={{ width: `${Math.min(percentualMensal, 100)}%` }} />
        </div>
        <div className="mt-3 flex justify-between">
          <span className="text-sm font-medium text-japhub-gray-medium">Realizado: R$ {realizadoMensal.toLocaleString('pt-BR')}</span>
          <span className="text-sm font-medium text-japhub-gray-medium">Meta: R$ {metaMensal.toLocaleString('pt-BR')}</span>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-japhub-gray-light bg-white shadow-sm">
        <div className="rounded-t-[20px] bg-japhub-gray-dark p-6 text-white">
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <BarChart3 className="h-5 w-5" />
            Meta de Cobrança (valor)
          </h3>
        </div>
        <div className="p-6">
          <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-6 shadow-sm">
            <h4 className="mb-4 text-lg font-semibold text-blue-600">Meta mensal</h4>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-japhub-gray-medium">Progresso</span>
              <span className="text-sm font-bold text-japhub-black">{percentualMensal.toFixed(1)}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-japhub-gray-light">
              <div className="h-full transition-all duration-500 bg-blue-500" style={{ width: `${Math.min(percentualMensal, 100)}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-xs text-japhub-gray-medium">
              <span>R$ {realizadoMensal.toLocaleString('pt-BR')}</span>
              <span>R$ {metaMensal.toLocaleString('pt-BR')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-japhub-gray-light bg-white shadow-sm">
        <div className="rounded-t-[20px] bg-japhub-gray-dark p-6 text-white">
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <Calendar className="h-5 w-5" />
            Histórico Semanal – {mesAnoLabel}
          </h3>
        </div>
        <div className="p-6">
          {historicoSemanal.length === 0 ? (
            <p className="text-japhub-gray-medium">Nenhum dado semanal disponível para este mês.</p>
          ) : (
          <div className="space-y-4">
            {historicoSemanal.map((semana, index) => {
              const percentual = calcularPercentual(semana.realizado, semana.meta);
              const atingiu = percentual >= 100;
              return (
                <div key={index} className={`rounded-lg border-2 p-4 ${atingiu ? 'border-green-200 bg-green-50' : 'border-japhub-gray-light bg-white'}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-japhub-black">{semana.semana}</span>
                      {atingiu && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500 px-3 py-1 text-xs font-medium text-white">
                          <CheckCircle className="h-3 w-3" />
                          Meta Atingida
                        </span>
                      )}
                    </div>
                    <span className={`text-lg font-bold ${atingiu ? 'text-green-600' : 'text-japhub-black'}`}>{percentual.toFixed(1)}%</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-japhub-gray-light">
                    <div
                      className={`h-full transition-all duration-500 ${atingiu ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'}`}
                      style={{ width: `${Math.min(percentual, 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-japhub-gray-medium">
                      Realizado: <span className="font-semibold text-japhub-black">R$ {semana.realizado.toLocaleString('pt-BR')}</span>
                    </span>
                    <span className="text-japhub-gray-medium">
                      Meta: <span className="font-semibold text-japhub-black">R$ {semana.meta.toLocaleString('pt-BR')}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border-2 border-japhub-gray-light bg-white shadow-sm">
        <div className="rounded-t-[20px] bg-japhub-gray-dark p-6 text-white">
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <Award className="h-5 w-5" />
            Métricas de Atividades
          </h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-lg border-2 border-blue-200 bg-blue-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <Phone className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-japhub-black">Cobranças concluídas (mês)</h4>
              </div>
              <p className="text-2xl font-bold text-japhub-black">{detalhe.totalCalls}</p>
              <p className="text-sm text-japhub-gray-medium mt-1">Atendimentos finalizados no período</p>
            </div>
            <div className="rounded-lg border-2 border-green-200 bg-green-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <CheckCircle className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-japhub-black">Taxa de sucesso</h4>
              </div>
              <p className="text-2xl font-bold text-japhub-black">{detalhe.successRate}%</p>
              <p className="text-sm text-japhub-gray-medium mt-1">Títulos pagos / concluídos</p>
            </div>
            <div className="rounded-lg border-2 border-orange-200 bg-orange-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <Users className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-japhub-black">Títulos pendentes</h4>
              </div>
              <p className="text-2xl font-bold text-japhub-black">{detalhe.pendingTitles}</p>
              <p className="text-sm text-japhub-gray-medium mt-1">Em fila (pendente ou em atendimento)</p>
            </div>
          </div>
        </div>
        <div className="border-t-2 border-japhub-gray-light bg-japhub-gray-light p-4">
          <div className="flex items-center justify-between text-sm text-japhub-gray-medium">
            <span>
              <span className="font-medium">Nível:</span> {detalhe.performanceLevel}
            </span>
            <span>
              <span className="font-medium">Período:</span> {mesAnoLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  CheckSquare,
  Flag,
  AlertTriangle,
  Users,
  FolderKanban,
  Lock,
} from 'lucide-react';
import { inicioService, getMockDashboardData, type DashboardData } from '@/services/inicio.service';
import { useConfig } from '@/context/ConfigContext';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { MetricCardWithList } from '@/components/dashboard/MetricCardWithList';
import { ProjetoAtrasadoCard } from '@/components/dashboard/ProjetoAtrasadoCard';
import { StatusBarChartCard } from '@/components/dashboard/StatusBarChartCard';
import { ProjetosEmRiscoSection } from '@/components/dashboard/ProjetosEmRiscoSection';
import { AtividadeRecenteSection } from '@/components/dashboard/AtividadeRecenteSection';
import { ProximasEntregasSection } from '@/components/dashboard/ProximasEntregasSection';
import { LogPreviewSection } from '@/components/dashboard/LogPreviewSection';
import {
  MOCK_SPARKLINE_DATA,
  MOCK_BLOQUEIOS,
  MOCK_PROJETO_ATRASADO,
  MOCK_TAREFAS_VENCIDAS,
  MOCK_SOBRECARREGADOS,
  MOCK_STATUS_BARS,
} from '@/data/dashboardMock';

export default function Inicio() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { activityLog } = useConfig();
  const logPreview = activityLog.slice(0, 5);

  const fetchDashboard = useCallback(() => {
    inicioService.getDashboard().then((res) => {
      const d = (res.data as { data?: DashboardData })?.data;
      setData(d ?? null);
    }).catch(() => {
      setData(getMockDashboardData());
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const cards = data?.cards ?? null;

  const containerClass = 'rounded-3xl bg-white p-6 lg:p-8 shadow-dashboard-container';
  const containerClassSmall = 'rounded-2xl bg-white p-4 lg:p-5 shadow-dashboard-container';

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Indicadores principais — só os cards, sem container */}
      <section>
        <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-4">Indicadores principais</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-4">
          <MetricCard
            label="Projetos ativos"
            value={cards?.projetosAtivos ?? 0}
            subLabel="Total em andamento"
            icon={<TrendingUp className="w-5 h-5 text-blue-600" />}
            to="/projetos"
            sparklineData={MOCK_SPARKLINE_DATA}
            sparklineLabel="últimos 30 dias"
            bgClass="bg-blue-200/95 backdrop-blur-sm"
          />
          <MetricCard
            label="Tarefas abertas"
            value={cards?.tarefasAbertas ?? 0}
            subLabel="Não concluídas"
            icon={<CheckSquare className="w-5 h-5 text-violet-600" />}
            to="/tarefas"
            bgClass="bg-violet-200/95 backdrop-blur-sm"
          />
          <MetricCardWithList
            label="Bloqueios / pendências"
            value={MOCK_BLOQUEIOS.length}
            subLabel="Tarefas bloqueadas ou aguardando"
            items={MOCK_BLOQUEIOS}
            variant="bloqueios"
            icon={<Lock className="w-5 h-5 text-red-600" />}
            to="/tarefas"
            bgClass="bg-red-200/95 backdrop-blur-sm"
          />
          <MetricCard
            label="Próximas entregas"
            value={cards?.marcosProximos ?? 0}
            subLabel="Próximos 14 dias"
            icon={<Flag className="w-5 h-5 text-emerald-600" />}
            to="/relatorios"
            bgClass="bg-emerald-200/95 backdrop-blur-sm"
          />
          <MetricCard
            label="Projetos que participo"
            value={cards?.projetosQueParticipo ?? 0}
            subLabel="Membro ou PM"
            icon={<FolderKanban className="w-5 h-5 text-blue-600" />}
            to="/projetos"
            bgClass="bg-blue-200/95 backdrop-blur-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ProjetoAtrasadoCard
            nome={MOCK_PROJETO_ATRASADO.nome}
            diasAtraso={MOCK_PROJETO_ATRASADO.diasAtraso}
            to="/projetos?filter=atrasados"
          />
          <MetricCardWithList
            label="Prazos vencidos"
            value={cards?.prazosVencidos ?? 0}
            subLabel={`${MOCK_TAREFAS_VENCIDAS.length} Tarefas vencidas`}
            items={MOCK_TAREFAS_VENCIDAS}
            variant="vencidas"
            icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
            to="/tarefas?view=vencidas"
            bgClass="bg-red-200/95 backdrop-blur-sm"
          />
          <MetricCardWithList
            label="Membros sobrecarregados"
            value={cards?.membrosSobrecarregados ?? 0}
            subLabel="Membros acima da capacidade"
            items={MOCK_SOBRECARREGADOS}
            variant="sobrecarregados"
            icon={<Users className="w-5 h-5 text-orange-600" />}
            to="/time?view=carga"
            bgClass="bg-orange-200/95 backdrop-blur-sm"
          />
          <StatusBarChartCard
            items={MOCK_STATUS_BARS}
            title="Status dos projetos"
          />
        </div>
      </section>

      {/* Projetos em risco — container menor, seção retrátil */}
      <section className={containerClassSmall}>
        <ProjetosEmRiscoSection items={data?.projetosEmRisco ?? []} loading={loading} />
      </section>

      {/* Containers 3, 4 e 5: Atividade recente | Próximas entregas + Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <section className={containerClass}>
          <AtividadeRecenteSection
            items={data?.feedAtividade ?? []}
            loading={loading}
            maxItems={6}
          />
        </section>
        <div className="space-y-6 lg:space-y-8">
          <section className={containerClass}>
            <ProximasEntregasSection marcos={data?.proximosMarcos ?? []} loading={loading} />
          </section>
          <section className={containerClass}>
            <LogPreviewSection entries={logPreview} />
          </section>
        </div>
      </div>
    </div>
  );
}

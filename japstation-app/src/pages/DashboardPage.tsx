import React from 'react';
import {
  FolderKanban,
  AlertTriangle,
  CheckSquare,
  Users,
  Flag,
  TrendingUp,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  indicator: string;
  indicatorColor: string;
  indicatorIcon: LucideIcon;
  ghostIcon: LucideIcon;
  ghostColor: string;
  highlight?: boolean;
  to?: string;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  indicator,
  indicatorColor,
  indicatorIcon: IndicatorIcon,
  ghostIcon: GhostIcon,
  ghostColor,
  highlight,
  to,
}) => {
  const Wrapper = to ? 'a' : 'div';
  const props = to ? { href: to } : {};
  return (
    <Wrapper
      {...props}
      className={`bg-white p-4 rounded-2xl shadow-md border flex flex-col justify-between h-28 relative overflow-hidden ${
        highlight ? 'border-red-200 bg-red-50/30' : 'border-gray-200'
      } ${to ? 'cursor-pointer hover:shadow-lg hover:border-japhub-gray-dark/20 transition-all' : ''}`}
    >
      <div
        className={`absolute right-1 top-1 pointer-events-none ${ghostColor} ${highlight ? 'opacity-20' : 'opacity-10'}`}
        aria-hidden
      >
        <GhostIcon className="w-10 h-10" />
      </div>
      <div className="relative z-10 pr-12">
        <p className="text-sm font-medium text-japhub-gray-medium">{label}</p>
        <h4 className="text-2xl font-bold text-japhub-text mt-1">{value}</h4>
      </div>
      <div className={`flex items-start gap-2 text-xs font-medium ${indicatorColor} relative z-10 flex-wrap`}>
        <IndicatorIcon className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="min-w-0">{indicator}</span>
      </div>
    </Wrapper>
  );
};

export const DashboardPage = () => {
  return (
    <div className="space-y-6 md:space-y-8">
      {/* Cards de resumo (doc §3) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <KpiCard
          label="Projetos ativos"
          value="—"
          indicator="Total em andamento"
          indicatorColor="text-japhub-gray-medium"
          indicatorIcon={TrendingUp}
          ghostIcon={FolderKanban}
          ghostColor="text-gray-800"
        />
        <KpiCard
          label="Projetos atrasados"
          value="—"
          indicator="Destaque em vermelho"
          indicatorColor="text-red-600"
          indicatorIcon={AlertTriangle}
          ghostIcon={AlertTriangle}
          ghostColor="text-red-500"
          highlight
        />
        <KpiCard
          label="Tarefas abertas"
          value="—"
          indicator="Não concluídas"
          indicatorColor="text-japhub-gray-medium"
          indicatorIcon={CheckSquare}
          ghostIcon={CheckSquare}
          ghostColor="text-gray-800"
        />
        <KpiCard
          label="Prazos vencidos"
          value="—"
          indicator="Tarefas com data expirada"
          indicatorColor="text-red-600"
          indicatorIcon={AlertTriangle}
          ghostIcon={AlertTriangle}
          ghostColor="text-red-500"
          highlight
        />
        <KpiCard
          label="Sobrecarregados"
          value="—"
          indicator="Membros acima da capacidade"
          indicatorColor="text-japhub-gray-medium"
          indicatorIcon={Users}
          ghostIcon={Users}
          ghostColor="text-gray-800"
        />
        <KpiCard
          label="Marcos próximos"
          value="—"
          indicator="Milestones nos próximos 7 dias"
          indicatorColor="text-japhub-gray-medium"
          indicatorIcon={Flag}
          ghostIcon={Flag}
          ghostColor="text-gray-800"
        />
      </div>

      {/* Widgets configuráveis (doc §3) — em construção */}
      <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200">
        <h2 className="text-lg font-bold text-japhub-text mb-2">Widgets configuráveis</h2>
        <p className="text-sm text-japhub-gray-medium mb-4">
          O dashboard permitirá montar widgets via drag-and-drop: meus projetos recentes, minhas tarefas do dia,
          feed de atividade, projetos em risco, gráfico de progresso geral, mini heatmap de carga e próximos marcos.
        </p>
        <p className="text-xs text-japhub-gray-medium">
          Em construção — consulte o documento de produto e o manual do backend (JAPSTATION_BACKEND_MANUAL.md).
        </p>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { DollarSign, Fuel, Zap, Droplets, RefreshCw, CreditCard } from 'lucide-react';
import { StatsCard } from '../ui/StatsCard';
import { vehicleApi } from '../../services/vehicleApi';
import type { FuelStats } from '../../types/vehicle';
import toast from 'react-hot-toast';

interface FuelKpiCardsProps {
  stats: FuelStats | null;
  loading: boolean;
  hasDateFilter?: boolean;
  onSynced?: () => void;
}

export const FuelKpiCards: React.FC<FuelKpiCardsProps> = ({ stats, loading, hasDateFilter, onSynced }) => {
  const [veloeConfigured, setVeloeConfigured] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [veloeChecked, setVeloeChecked] = useState(false);
  const [cardsSummary, setCardsSummary] = useState<{ totalCards: number; activeCards: number; totalBalance: number } | null>(null);

  if (!veloeChecked) {
    setVeloeChecked(true);
    vehicleApi.getVeloeConfigured().then(({ configured }) => {
      setVeloeConfigured(configured);
      if (configured) {
        vehicleApi.getVeloeCardsSummary().then(setCardsSummary).catch(() => {});
      }
    }).catch(() => {});
  }

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await vehicleApi.syncVeloe();
      if (result.status === 'unavailable') {
        toast.error('Credenciais Veloe não configuradas no servidor.');
      } else {
        toast.success(`Sync concluído: ${result.synced} novos, ${result.skipped} ignorados.`);
        onSynced?.();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao sincronizar com Veloe.');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-5 shadow-card animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
            <div className="h-8 bg-gray-200 rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  const periodLabel = hasDateFilter ? 'Período' : 'Mês';
  const totalSpent = stats?.totalSpentMonth ?? 0;
  const totalSpentPrev = stats?.totalSpentPreviousMonth ?? 0;
  const totalVolume = stats?.totalVolumeMonth ?? 0;

  const spentChange =
    totalSpentPrev > 0
      ? Math.round(((totalSpent - totalSpentPrev) / totalSpentPrev) * 100)
      : 0;

  const spentTrend: 'up' | 'down' | undefined =
    spentChange > 0 ? 'up' : spentChange < 0 ? 'down' : undefined;

  const changeLabel = hasDateFilter ? 'vs período anterior' : 'vs mês anterior';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        label={`Gasto Total (${periodLabel})`}
        value={`R$ ${totalSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
        icon={DollarSign}
        variant="error"
        change={
          totalSpentPrev > 0
            ? `${spentChange >= 0 ? '+' : ''}${spentChange}% ${changeLabel}`
            : undefined
        }
        trend={spentTrend}
      />
      <StatsCard
        label={`Volume Total (${periodLabel})`}
        value={`${totalVolume.toLocaleString('pt-BR')} L`}
        icon={Droplets}
        variant="info"
      />
      <StatsCard
        label="Abastecimentos"
        value={`${stats?.count ?? 0}`}
        icon={Fuel}
        variant="warning"
        change={`R$ ${(stats?.totalAmount ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} total geral`}
      />

      <div className="bg-gradient-to-br from-indigo-50 to-white rounded-xl p-5 shadow-card border border-indigo-100 relative overflow-hidden group">
        <div className="absolute right-0 top-0 p-3 opacity-10 group-hover:opacity-20 transition">
          <Zap className="w-16 h-16 text-indigo-500" />
        </div>
        <div className="relative z-10">
          <p className="text-sm font-bold text-indigo-600">Integração Veloe</p>

          {veloeConfigured ? (
            <>
              <div className="flex items-center gap-2 mt-1 mb-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
                </span>
                <span className="text-xs font-medium text-green-600">Ativa</span>
              </div>
              {cardsSummary && cardsSummary.totalCards > 0 && (
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-sm font-bold text-gray-900">
                    R$ {cardsSummary.totalBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-[10px] text-gray-400">
                    {cardsSummary.activeCards}/{cardsSummary.totalCards} ativos
                  </span>
                </div>
              )}
              <button
                onClick={handleSync}
                disabled={syncing}
                className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Sincronizando...' : 'Sincronizar agora'}
              </button>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-gray-900 mt-1">Não configurada</p>
              <p className="text-xs text-gray-500 mt-1 mb-3">
                Configure as variáveis VELOE_* no servidor.
              </p>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gray-400" />
                </span>
                <span className="text-xs font-medium text-gray-500">Aguardando credenciais</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { DollarSign, Fuel, Zap, Droplets, RefreshCw } from 'lucide-react';
import { StatsCard } from '../ui/StatsCard';
import { vehicleApi } from '../../services/vehicleApi';
import type { FuelStats } from '../../types/vehicle';
import toast from 'react-hot-toast';

interface FuelKpiCardsProps {
  onSynced?: () => void;
  vehicleId?: string;
  from?: string;
  to?: string;
}

export const FuelKpiCards: React.FC<FuelKpiCardsProps> = ({ onSynced, vehicleId, from, to }) => {
  const [stats, setStats] = useState<FuelStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [veloeConfigured, setVeloeConfigured] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    vehicleApi
      .getFuelStats(vehicleId, from, to)
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [vehicleId, from, to]);

  useEffect(() => {
    vehicleApi
      .getVeloeConfigured()
      .then(({ configured }) => setVeloeConfigured(configured));
  }, []);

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

  const totalSpentMonth = stats?.totalSpentMonth ?? 0;
  const totalSpentPreviousMonth = stats?.totalSpentPreviousMonth ?? 0;
  const totalVolumeMonth = stats?.totalVolumeMonth ?? 0;

  const spentChange =
    totalSpentPreviousMonth > 0
      ? Math.round(((totalSpentMonth - totalSpentPreviousMonth) / totalSpentPreviousMonth) * 100)
      : 0;

  const spentTrend: 'up' | 'down' | undefined =
    spentChange > 0 ? 'up' : spentChange < 0 ? 'down' : undefined;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        label="Gasto Total (Mês)"
        value={`R$ ${totalSpentMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
        icon={DollarSign}
        variant="error"
        change={
          totalSpentPreviousMonth > 0
            ? `${spentChange >= 0 ? '+' : ''}${spentChange}% vs mês anterior`
            : undefined
        }
        trend={spentTrend}
      />
      <StatsCard
        label="Volume Total (Mês)"
        value={`${totalVolumeMonth.toLocaleString('pt-BR')} L`}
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

      {/* Card Veloe - Status real da integração */}
      <div className="bg-gradient-to-br from-indigo-50 to-white rounded-xl p-5 shadow-card border border-indigo-100 relative overflow-hidden group">
        <div className="absolute right-0 top-0 p-3 opacity-10 group-hover:opacity-20 transition">
          <Zap className="w-16 h-16 text-indigo-500" />
        </div>
        <div className="relative z-10">
          <p className="text-sm font-bold text-indigo-600">Integração Veloe</p>

          {veloeConfigured ? (
            <>
              <p className="text-lg font-bold text-gray-900 mt-1">Configurada</p>
              <div className="flex items-center gap-2 mt-1 mb-3">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
                </span>
                <span className="text-xs font-medium text-green-600">Ativa</span>
              </div>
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

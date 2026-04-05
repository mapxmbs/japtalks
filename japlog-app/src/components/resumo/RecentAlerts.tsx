import React, { useState, useEffect } from 'react';
import { AlertTriangle, Fuel, Info, Check, X, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import type { Alert } from '@/types/vehicle';
import { Modal } from '@/components/ui/Modal';
import toast from 'react-hot-toast';

const MAX_VISIBLE_ALERTS = 5;

const alertConfig: Record<string, { bg: string; text: string; icon: LucideIcon }> = {
  danger: { bg: 'bg-red-100', text: 'text-red-600', icon: AlertTriangle },
  warning: { bg: 'bg-yellow-100', text: 'text-yellow-600', icon: Fuel },
  info: { bg: 'bg-blue-100', text: 'text-blue-600', icon: Info },
};

interface RecentAlertsProps {
  initialAlerts?: Alert[];
  onAlertsChange?: (alerts: Alert[]) => void;
}

export const RecentAlerts: React.FC<RecentAlertsProps> = ({ initialAlerts, onAlertsChange }) => {
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts ?? []);
  const [loading, setLoading] = useState(!initialAlerts);
  const [resolvingIds, setResolvingIds] = useState<Set<string>>(new Set());
  const [showAllModal, setShowAllModal] = useState(false);

  // Sincronizar quando parent atualizar
  useEffect(() => {
    if (initialAlerts) {
      setAlerts(initialAlerts);
      setLoading(false);
    }
  }, [initialAlerts]);

  const updateAlerts = (updated: Alert[]) => {
    setAlerts(updated);
    onAlertsChange?.(updated);
  };

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const data = await vehicleApi.getAlerts();
      updateAlerts(data);
    } catch {
      updateAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Se já recebeu dados do parent, não buscar na primeira vez
    if (initialAlerts) {
      // Só iniciar polling
      const interval = setInterval(loadAlerts, 120000);
      return () => clearInterval(interval);
    }
    loadAlerts();
    const interval = setInterval(loadAlerts, 120000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveAlert = async (alertId: string) => {
    if (resolvingIds.has(alertId)) return;
    
    setResolvingIds((prev) => new Set(prev).add(alertId));
    try {
      await vehicleApi.resolveAlert(alertId);
      toast.success('Alerta marcado como resolvido');
      // Remover alerta da lista local
      const updated = alerts.filter((a) => a.id !== alertId);
      updateAlerts(updated);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao resolver alerta');
    } finally {
      setResolvingIds((prev) => {
        const next = new Set(prev);
        next.delete(alertId);
        return next;
      });
    }
  };

  const handleResolveAll = async () => {
    if (alerts.length === 0) return;
    
    try {
      await vehicleApi.resolveAllAlerts();
      toast.success('Todos os alertas foram marcados como resolvidos');
      updateAlerts([]);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao resolver alertas');
    }
  };

  const visibleAlerts = alerts.slice(0, MAX_VISIBLE_ALERTS);
  const hasMore = alerts.length > MAX_VISIBLE_ALERTS;

  const renderAlertItem = (alert: Alert, truncate: boolean) => {
    const config = alertConfig[alert.type] ?? alertConfig['warning']!;
    const Icon = config.icon;
    const isResolving = resolvingIds.has(alert.id);
    return (
      <div
        key={alert.id}
        className="px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition group"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className={`w-8 h-8 rounded-full ${config.bg} ${config.text} flex items-center justify-center shrink-0`}
          >
            <Icon className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium text-gray-900 ${truncate ? 'truncate' : ''}`}>{alert.title}</p>
            <p className={`text-xs text-gray-500 ${truncate ? 'truncate' : ''}`}>{alert.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 ml-4 shrink-0">
          <span className="text-xs text-gray-400 whitespace-nowrap">
            {new Date(alert.time).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
          </span>
          <button
            onClick={() => handleResolveAlert(alert.id)}
            disabled={isResolving}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded hover:bg-green-50 text-green-600 hover:text-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Marcar como resolvido"
          >
            {isResolving ? (
              <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-md border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="font-semibold text-japhub-text">Alertas Recentes</h3>
          {alerts.length > 0 && !loading && (
            <button
              onClick={handleResolveAll}
              className="text-xs text-green-600 hover:text-green-700 font-medium transition"
              title="Marcar todos como resolvidos"
            >
              Resolver todos
            </button>
          )}
        </div>
        <div className="divide-y divide-gray-100">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="px-6 py-3 flex items-center gap-3 animate-pulse">
                <div className="w-8 h-8 rounded-full bg-japhub-gray-light" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-japhub-gray-light rounded w-3/4" />
                  <div className="h-3 bg-japhub-gray-light rounded w-1/2" />
                </div>
                <div className="h-3 bg-japhub-gray-light rounded w-16" />
              </div>
            ))
          ) : alerts.length === 0 ? (
            <div className="px-6 py-8 text-center text-japhub-gray-medium text-sm">
              Nenhum alerta recente
            </div>
          ) : (
            visibleAlerts.map((alert) => renderAlertItem(alert, true))
          )}
        </div>
        {hasMore && !loading && (
          <button
            onClick={() => setShowAllModal(true)}
            className="w-full px-6 py-3 flex items-center justify-center gap-1 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium transition border-t border-gray-100"
          >
            Mostrar todos os alertas ({alerts.length})
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <Modal
        isOpen={showAllModal}
        onClose={() => setShowAllModal(false)}
        title={`Todos os Alertas (${alerts.length})`}
        size="lg"
      >
        <div className="flex justify-end mb-3">
          {alerts.length > 0 && (
            <button
              onClick={handleResolveAll}
              className="text-xs text-green-600 hover:text-green-700 font-medium transition"
            >
              Resolver todos
            </button>
          )}
        </div>
        <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto -mx-6">
          {alerts.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-400 text-sm">
              Nenhum alerta pendente
            </div>
          ) : (
            alerts.map((alert) => renderAlertItem(alert, false))
          )}
        </div>
      </Modal>
    </>
  );
};

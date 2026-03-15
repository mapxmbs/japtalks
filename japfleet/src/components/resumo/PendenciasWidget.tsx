import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Wrench, Bell, ChevronRight } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';

interface PendencyItem {
  icon: React.ReactNode;
  label: string;
  count: number;
  description: string;
  color: string;
  bg: string;
  to: string;
}

interface PendenciasWidgetProps {
  alertCount?: number;
}

export const PendenciasWidget: React.FC<PendenciasWidgetProps> = ({ alertCount }) => {
  const navigate = useNavigate();
  const [pendingChecklists, setPendingChecklists] = useState<number | null>(null);
  const [openMaintenances, setOpenMaintenances] = useState<number | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<number | null>(alertCount ?? null);
  const [loading, setLoading] = useState(true);

  // Atualizar alertCount quando vier do parent
  useEffect(() => {
    if (alertCount != null) setActiveAlerts(alertCount);
  }, [alertCount]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        // Usar endpoint de contadores leve em vez de carregar listas completas
        const counts = await vehicleApi.getPendencyCounts();
        if (!cancelled) {
          setPendingChecklists(counts.pendingChecklists);
          setOpenMaintenances(counts.openMaintenances);
          // Se alertCount não veio do parent, buscar
          if (alertCount == null) {
            const alertsData = await vehicleApi.getAlerts().catch(() => []);
            if (!cancelled) setActiveAlerts(alertsData.length);
          }
        }
      } catch {
        if (!cancelled) {
          setPendingChecklists(0);
          setOpenMaintenances(0);
          if (alertCount == null) setActiveAlerts(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [alertCount]);

  const items: PendencyItem[] = [
    {
      icon: <ClipboardCheck className="w-5 h-5" />,
      label: 'Checklists pendentes',
      count: pendingChecklists ?? 0,
      description: 'Aguardando revisão',
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      to: '/japfleet/checklist',
    },
    {
      icon: <Wrench className="w-5 h-5" />,
      label: 'Manutenções abertas',
      count: openMaintenances ?? 0,
      description: 'Em aberto ou em progresso',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      to: '/japfleet/maintenance',
    },
    {
      icon: <Bell className="w-5 h-5" />,
      label: 'Alertas ativos',
      count: activeAlerts ?? 0,
      description: 'Requerem atenção',
      color: 'text-red-600',
      bg: 'bg-red-50',
      to: '/japfleet',
    },
  ];

  const totalPending = items.reduce((sum, i) => sum + i.count, 0);

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-japhub-text">Pendências</h3>
          {!loading && totalPending > 0 && (
            <p className="text-xs text-japhub-gray-medium mt-0.5">{totalPending} itens requerem atenção</p>
          )}
          {!loading && totalPending === 0 && (
            <p className="text-xs text-green-600 mt-0.5">Nenhuma pendência</p>
          )}
        </div>
      </div>

      <div className="divide-y divide-gray-200/80">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="px-6 py-4 flex items-center gap-4 animate-pulse">
              <div className="w-10 h-10 rounded-xl bg-japhub-gray-light" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 bg-japhub-gray-light rounded w-40" />
                <div className="h-3 bg-japhub-gray-light rounded w-24" />
              </div>
              <div className="h-8 w-8 bg-japhub-gray-light rounded-lg" />
            </div>
          ))
        ) : (
          items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.to)}
              className="w-full px-6 py-4 flex items-center gap-4 hover:bg-japhub-gray-light/60 transition-colors text-left"
            >
              <div className={`w-10 h-10 rounded-xl ${item.bg} ${item.color} flex items-center justify-center shrink-0`}>
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-japhub-text">{item.label}</p>
                <p className="text-xs text-japhub-gray-medium mt-0.5">{item.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xl font-bold ${item.count > 0 ? item.color : 'text-gray-300'}`}>
                  {item.count}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

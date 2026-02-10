import React, { useState, useEffect } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { Wrench, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

interface NextDueItem {
  plan: {
    id: string;
    description: string;
    nextDueDate?: string;
    nextDueKm?: number;
    vehicle?: { plate: string; brand: string; model: string; currentMileage?: number };
  };
  dueBy: 'date' | 'km';
  nextDueDate?: string;
  nextDueKm?: number;
  vehicleMileage?: number;
}

export const JapFleetPreventivePage: React.FC = () => {
  const [nextDue, setNextDue] = useState<NextDueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNextDue = async () => {
      try {
        const token = getToken();
        const res = await fetch(apiUrl.preventivePlans.nextDue(), { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error('Erro ao carregar');
        const json = await res.json();
        setNextDue(json.data ?? []);
      } catch (e: any) {
        toast.error(e?.message || 'Erro ao carregar próximas revisões');
        setNextDue([]);
      } finally {
        setLoading(false);
      }
    };
    fetchNextDue();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-japhub-gray-dark mx-auto" />
          <p className="mt-4 text-japhub-gray-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-japhub-black">Próximas Revisões</h1>
        <p className="text-japhub-gray-medium mt-1">Planos preventivos e alertas por km ou tempo</p>
      </div>
      {nextDue.length === 0 ? (
        <div className="rounded-xl border-2 border-neutral-200 bg-white p-8 text-center">
          <Wrench className="h-12 w-12 text-japhub-gray-medium mx-auto mb-4" />
          <p className="text-japhub-gray-medium">Nenhuma revisão programada no momento.</p>
          <p className="text-sm text-japhub-gray-medium mt-2">Cadastre planos preventivos por veículo (intervalo em km ou em meses) para ver os alertas aqui.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {nextDue.map((item) => (
            <div
              key={item.plan.id}
              className="flex items-center gap-4 p-4 rounded-xl border border-neutral-200 bg-white"
            >
              <div className="rounded-lg bg-amber-100 p-3">
                <Calendar className="h-6 w-6 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-japhub-black">{item.plan.description}</p>
                <p className="text-sm text-japhub-gray-medium">
                  {item.plan.vehicle?.plate} · {item.plan.vehicle?.brand} {item.plan.vehicle?.model}
                </p>
                {item.dueBy === 'date' && item.nextDueDate && (
                  <p className="text-xs text-japhub-gray-medium mt-1">
                    Próxima em: {new Date(item.nextDueDate).toLocaleDateString('pt-BR')}
                  </p>
                )}
                {item.dueBy === 'km' && item.nextDueKm != null && (
                  <p className="text-xs text-japhub-gray-medium mt-1">
                    Próxima em: {item.nextDueKm.toLocaleString('pt-BR')} km
                    {item.vehicleMileage != null && ` (atual: ${item.vehicleMileage.toLocaleString('pt-BR')} km)`}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

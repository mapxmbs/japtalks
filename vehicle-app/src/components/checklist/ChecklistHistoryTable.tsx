import React from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ChevronRight, User, MapPin } from 'lucide-react';
import type { ChecklistExecution, ChecklistInspectionType } from '@/types/vehicle';

function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

interface ChecklistHistoryTableProps {
  executions: ChecklistExecution[];
  loading: boolean;
}

const INSPECTION_TYPE_LABELS: Record<ChecklistInspectionType, string> = {
  PERIODIC: 'Mensal periódico',
  PRE_DELIVERY: 'Pré-entrega',
  POST_DELIVERY: 'Pós-entrega',
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ChecklistHistoryTable: React.FC<ChecklistHistoryTableProps> = ({
  executions,
  loading,
}) => {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto" />
        <p className="mt-3 text-sm text-gray-500">Carregando inspeções...</p>
      </div>
    );
  }

  if (executions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-600 font-medium">Nenhuma inspeção realizada</p>
        <p className="text-sm text-gray-400 mt-1">
          Inicie uma nova inspeção para ver o histórico aqui.
        </p>
      </div>
    );
  }

  const renderExecutionRow = (exec: typeof executions[0]) => {
    const isPending = exec.reviewStatus === 'PENDING_REVIEW';
    const passedCount = exec.items.filter((i) => i.passed === true).length;
    const total = exec.items.length;
    const hasFail = exec.items.some((i) => i.passed === false);
    const scoreColor = isPending
      ? 'text-gray-400'
      : exec.score >= 90
      ? 'text-green-600'
      : exec.score >= 70
      ? 'text-yellow-600'
      : 'text-red-600';
    const typeLabel = INSPECTION_TYPE_LABELS[(exec.inspectionType ?? 'PERIODIC') as ChecklistInspectionType];
    return {
      isPending,
      passedCount,
      total,
      hasFail,
      scoreColor,
      typeLabel,
    };
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden min-w-0 shadow-sm">
      {/* Mobile: card list (below md) — pb para dar espaço ao rolar até o fim */}
      <div className="md:hidden divide-y divide-gray-200 min-w-0 pb-6">
        {executions.map((exec) => {
          const { isPending, passedCount, total, hasFail, scoreColor, typeLabel } = renderExecutionRow(exec);
          const performedBy = exec.performedByUser?.name;
          const driverName = exec.driverName;
          const samePerson = driverName && performedBy && driverName === performedBy;
          return (
            <Link
              key={exec.id}
              to={`/japfleet/checklist/${exec.id}`}
              className="block px-4 py-4 sm:px-5 sm:py-5 hover:bg-gray-50/80 transition-colors active:bg-gray-100 min-w-0"
            >
              {/* 1. Veículo e contexto — quebra de linha para não sobrepor */}
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 text-base break-words">
                  {exec.vehicle?.plate ?? '—'} {exec.vehicle?.brand} {exec.vehicle?.model}
                </p>
                <p className="text-xs text-gray-500 mt-1 break-words">
                  {typeLabel} · {formatDate(exec.startedAt)}
                </p>
              </div>

              {/* 2. Responsáveis — uma linha só, sem repetir nome */}
              {(driverName || performedBy) && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500 min-w-0 flex-wrap">
                  <User className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
                  {samePerson ? (
                    <span className="truncate">Realizado por {performedBy}</span>
                  ) : (
                    <>
                      {driverName && <span className="truncate">Motorista: {driverName}</span>}
                      {driverName && performedBy && <span className="text-gray-300">·</span>}
                      {performedBy && <span className="truncate">Por {performedBy}</span>}
                    </>
                  )}
                </div>
              )}

              {/* Localização */}
              {(exec.startLocation || exec.endLocation) && (
                <div className="mt-2 flex flex-col gap-0.5 text-xs text-gray-500 min-w-0">
                  {exec.startLocation && (
                    <a
                      href={mapsLink(exec.startLocation.lat, exec.startLocation.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-start gap-1 hover:text-blue-600 transition-colors truncate"
                    >
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-green-500" />
                      <span className="truncate">Início: {exec.startLocation.address || `${exec.startLocation.lat}, ${exec.startLocation.lng}`}</span>
                    </a>
                  )}
                  {exec.endLocation && (
                    <a
                      href={mapsLink(exec.endLocation.lat, exec.endLocation.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-start gap-1 hover:text-blue-600 transition-colors truncate"
                    >
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-red-500" />
                      <span className="truncate">Fim: {exec.endLocation.address || `${exec.endLocation.lat}, ${exec.endLocation.lng}`}</span>
                    </a>
                  )}
                </div>
              )}

              {/* 3. Resultado e ação — bloco destacado, sem sobrepor */}
              <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                  {isPending ? (
                    <span className="font-bold text-sm shrink-0 text-gray-400">—</span>
                  ) : (
                    <span className={`font-bold text-sm shrink-0 ${scoreColor}`}>
                      {exec.score}% <span className="text-gray-400 font-normal">({passedCount}/{total})</span>
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      isPending
                        ? 'bg-amber-100 text-amber-700'
                        : hasFail
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {isPending ? 'Pendente revisão' : hasFail ? 'Com falhas' : 'Aprovado'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 text-sm font-medium text-japhub-gray-dark shrink-0">
                  Ver detalhes <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Desktop: table (md and up) — caber na tela, cabeçalho fixo, scroll só no corpo */}
      <div className="hidden md:block min-w-0 overflow-hidden">
        <div className="max-h-[min(65vh,800px)] overflow-y-auto overflow-x-hidden rounded-b-xl border-t-0">
          <table className="w-full text-sm table-fixed">
            <colgroup>
              <col className="w-[12%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[12%]" />
              <col className="w-[18%]" />
              <col className="w-[8%]" />
              <col className="w-[11%]" />
              <col className="w-[9%]" />
            </colgroup>
            <thead className="bg-gray-50 border-b border-gray-100 sticky top-0 z-10 shadow-[0_1px_0_0_rgba(0,0,0,0.05)]">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Veículo
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Tipo
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Data
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Motorista
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Realizado por
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Localização
                </th>
                <th className="text-left pl-6 pr-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Score
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50">
                  Ações
                </th>
              </tr>
            </thead>
          <tbody className="divide-y divide-gray-50">
            {executions.map((exec) => {
              const { isPending, passedCount, total, hasFail, scoreColor } = renderExecutionRow(exec);
              return (
                <tr key={exec.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 min-w-0">
                    <span className="font-semibold text-gray-900 truncate block">
                      {exec.vehicle?.plate ?? '—'}
                    </span>
                    <span className="text-gray-500 text-xs truncate block">
                      {exec.vehicle?.brand} {exec.vehicle?.model}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 min-w-0 truncate" title={INSPECTION_TYPE_LABELS[(exec.inspectionType ?? 'PERIODIC') as ChecklistInspectionType]}>
                    {INSPECTION_TYPE_LABELS[(exec.inspectionType ?? 'PERIODIC') as ChecklistInspectionType]}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap min-w-0">
                    {formatDate(exec.startedAt)}
                  </td>
                  <td className="px-4 py-3 text-gray-600 min-w-0 truncate" title={exec.driverName ?? undefined}>
                    {exec.driverName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-700 min-w-0">
                    {exec.performedByUser?.name ? (
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate" title={exec.performedByUser.name}>
                        <User className="w-4 h-4 flex-shrink-0 text-gray-400" />
                        <span className="truncate">{exec.performedByUser.name}</span>
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 min-w-0">
                    {(exec.startLocation || exec.endLocation) ? (
                      <div className="flex flex-col gap-0.5 text-xs">
                        {exec.startLocation && (
                          <a
                            href={mapsLink(exec.startLocation.lat, exec.startLocation.lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-gray-500 hover:text-blue-600 transition-colors truncate"
                            title={exec.startLocation.address}
                          >
                            <MapPin className="w-3 h-3 flex-shrink-0 text-green-500" />
                            <span className="truncate">{exec.startLocation.address || `${exec.startLocation.lat}, ${exec.startLocation.lng}`}</span>
                          </a>
                        )}
                        {exec.endLocation && (
                          <a
                            href={mapsLink(exec.endLocation.lat, exec.endLocation.lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-gray-500 hover:text-blue-600 transition-colors truncate"
                            title={exec.endLocation.address}
                          >
                            <MapPin className="w-3 h-3 flex-shrink-0 text-red-500" />
                            <span className="truncate">{exec.endLocation.address || `${exec.endLocation.lat}, ${exec.endLocation.lng}`}</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="pl-6 pr-4 py-3 min-w-0 whitespace-nowrap">
                    {isPending ? (
                      <span className="text-gray-400 font-bold">—</span>
                    ) : (
                      <>
                        <span className={`font-bold ${scoreColor}`}>{exec.score}%</span>
                        <span className="text-gray-400 text-xs ml-1">({passedCount}/{total})</span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 min-w-0">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                        isPending
                          ? 'bg-amber-100 text-amber-700'
                          : hasFail
                          ? 'bg-red-100 text-red-700'
                          : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {isPending ? 'Pendente revisão' : hasFail ? 'Com falhas' : 'Aprovado'}
                    </span>
                  </td>
                  <td className="px-4 py-3 min-w-0 pr-4">
                    <Link
                      to={`/japfleet/checklist/${exec.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-japhub-gray-dark hover:text-japhub-gray-medium whitespace-nowrap"
                    >
                      Ver detalhes <ChevronRight className="w-4 h-4 flex-shrink-0" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

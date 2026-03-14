import React from 'react';
import { Pencil, ClipboardList, Clock } from 'lucide-react';
import type { ChecklistSection, ChecklistItemResult } from '@/types/vehicle';

export interface WizardSectionState {
  section: ChecklistSection;
  items: ChecklistItemResult[];
}

interface ChecklistStepRevisaoProps {
  sections: WizardSectionState[];
  notes: string;
  onNotesChange: (notes: string) => void;
  onEditStep: (stepIndex: number) => void;
  timer: number;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const ChecklistStepRevisao: React.FC<ChecklistStepRevisaoProps> = ({
  sections,
  notes,
  onNotesChange,
  onEditStep,
  timer,
}) => {
  const allItems = sections.flatMap((s) => s.items);
  const total = allItems.length;
  const withObservations = allItems.filter((i) => i.description?.trim() || i.photoUrl).length;

  return (
    <div className="space-y-5">
      {/* Resumo da inspeção */}
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">
                {total} {total === 1 ? 'item registrado' : 'itens registrados'}
              </p>
              {withObservations > 0 && (
                <p className="text-xs text-gray-500">
                  {withObservations} com observações ou fotos
                </p>
              )}
              <p className="text-xs text-amber-600 font-medium mt-0.5">
                Aguardando avaliação do supervisor
              </p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="flex items-center gap-1 text-sm font-mono font-semibold text-gray-700 justify-end">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              {formatTimer(timer)}
            </div>
            <div className="text-xs text-gray-400">Tempo</div>
          </div>
        </div>
      </div>

      {/* Per-section breakdown */}
      <div className="space-y-2">
        {sections.map((s, idx) => {
          const sWithObs = s.items.filter((i) => i.description?.trim() || i.photoUrl).length;
          return (
            <div
              key={s.section.id}
              className="flex items-center gap-3 bg-white rounded-lg border border-gray-100 px-4 py-2.5"
            >
              <span className="text-sm font-medium text-gray-700 flex-1">{s.section.name}</span>
              <span className="text-xs text-gray-500">
                {s.items.length} {s.items.length === 1 ? 'item' : 'itens'}
              </span>
              {sWithObs > 0 && (
                <span className="text-xs text-blue-500 font-semibold">
                  {sWithObs} obs.
                </span>
              )}
              <button
                type="button"
                onClick={() => onEditStep(idx)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded transition-colors"
                title={`Voltar para ${s.section.name}`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Observações finais</label>
        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Observações gerais sobre a inspeção..."
          rows={3}
          className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark resize-none"
        />
      </div>
    </div>
  );
};

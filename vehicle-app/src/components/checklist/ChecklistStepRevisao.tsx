import React from 'react';
import { XCircle, Pencil } from 'lucide-react';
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
  const passed = allItems.filter((i) => i.passed === true).length;
  const failed = allItems.filter((i) => i.passed === false).length;
  const notFilled = total - passed - failed;
  const score = total > 0 ? Math.round((passed / total) * 100) : 0;

  const scoreColor = score >= 90 ? '#16a34a' : score >= 70 ? '#d97706' : '#dc2626';
  const scoreDash = `${score} ${100 - score}`;

  return (
    <div className="space-y-5">
      {/* Score donut + stats — em mobile empilha (donut, stats, timer) */}
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          {/* Donut chart */}
          <div className="relative flex-shrink-0 w-20 h-20 mx-auto sm:mx-0">
            <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3.8" />
              <circle
                cx="18"
                cy="18"
                r="15.9"
                fill="none"
                stroke={scoreColor}
                strokeWidth="3.8"
                strokeDasharray={scoreDash}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold" style={{ color: scoreColor }}>
                {score}%
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex-1 grid grid-cols-3 gap-3 min-w-0">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{passed}</div>
              <div className="text-xs text-gray-500">Aprovados</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{failed}</div>
              <div className="text-xs text-gray-500">Falhas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-400">{notFilled}</div>
              <div className="text-xs text-gray-500">Pendentes</div>
            </div>
          </div>

          {/* Timer */}
          <div className="text-center sm:text-right flex-shrink-0">
            <div className="text-sm font-mono font-semibold text-gray-700">{formatTimer(timer)}</div>
            <div className="text-xs text-gray-400">Tempo</div>
          </div>
        </div>
      </div>

      {/* Per-section breakdown */}
      <div className="space-y-2">
        {sections.map((s, idx) => {
          const sTotal = s.items.length;
          const sPassed = s.items.filter((i) => i.passed === true).length;
          const sFailed = s.items.filter((i) => i.passed === false).length;
          return (
            <div
              key={s.section.id}
              className="flex items-center gap-3 bg-white rounded-lg border border-gray-100 px-4 py-2.5"
            >
              <span className="text-sm font-medium text-gray-700 flex-1">{s.section.name}</span>
              <span className="text-xs text-green-600 font-semibold">
                {sPassed}/{sTotal}
              </span>
              {sFailed > 0 && (
                <span className="text-xs text-red-500 font-semibold">
                  {sFailed} falha{sFailed > 1 ? 's' : ''}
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

      {/* Failures list */}
      {failed > 0 && (
        <div className="bg-red-50 rounded-xl border border-red-200 p-4">
          <p className="text-sm font-semibold text-red-700 mb-2 flex items-center gap-1.5">
            <XCircle className="w-4 h-4" />
            Falhas encontradas
          </p>
          <ul className="space-y-2">
            {sections.flatMap((s, idx) =>
              s.items
                .filter((i) => i.passed === false)
                .map((i) => (
                  <li key={i.id} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-red-800 font-medium">{i.name}</span>
                      {i.description && (
                        <p className="text-xs text-red-600 mt-0.5 truncate">{i.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditStep(idx)}
                      className="text-xs text-red-600 hover:underline flex-shrink-0"
                    >
                      Editar
                    </button>
                  </li>
                ))
            )}
          </ul>
        </div>
      )}

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Observações finais</label>
        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Observações gerais sobre a inspeção..."
          rows={3}
          className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 resize-none"
        />
      </div>
    </div>
  );
};

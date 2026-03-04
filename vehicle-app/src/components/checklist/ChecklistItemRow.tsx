import React, { useState } from 'react';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, Camera } from 'lucide-react';
import type { ChecklistItemResult } from '@/types/vehicle';

interface ChecklistItemRowProps {
  item: ChecklistItemResult;
  onUpdate: (updated: ChecklistItemResult) => void;
  /** Chamado quando o usuário anexa uma foto de defeito (para enviar ao servidor) */
  onDefectPhotoFile?: (itemId: string, file: File) => void;
  /** Chamado quando o item passa (para limpar foto de defeito do estado) */
  onClearDefectPhoto?: (itemId: string) => void;
}

export const ChecklistItemRow: React.FC<ChecklistItemRowProps> = ({ item, onUpdate, onDefectPhotoFile, onClearDefectPhoto }) => {
  const [expanded, setExpanded] = useState(item.passed === false);

  const handlePass = () => {
    onUpdate({ ...item, passed: true, description: undefined, photoUrl: undefined });
    onClearDefectPhoto?.(item.id);
    setExpanded(false);
  };

  const handleFail = () => {
    onUpdate({ ...item, passed: false });
    setExpanded(true);
  };

  return (
    <div
      className={`rounded-lg border transition-colors ${
        item.passed === false
          ? 'border-red-200 bg-red-50'
          : item.passed === true
          ? 'border-green-200 bg-green-50/50'
          : 'border-gray-200 bg-white'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3">
        <span className="flex-1 text-sm font-medium text-gray-800 min-w-0">{item.name}</span>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handlePass}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] ${
              item.passed === true
                ? 'bg-green-500 text-white'
                : 'bg-white border border-gray-300 text-gray-600 hover:bg-green-50 hover:border-green-300'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            PASSOU
          </button>
          <button
            type="button"
            onClick={handleFail}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] ${
              item.passed === false
                ? 'bg-red-500 text-white'
                : 'bg-white border border-gray-300 text-gray-600 hover:bg-red-50 hover:border-red-300'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            FALHOU
          </button>
          {item.passed === false && (
            <button
              type="button"
              onClick={() => setExpanded((s) => !s)}
              className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100 min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {item.passed === false && expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-red-100 pt-2">
          <textarea
            value={item.description ?? ''}
            onChange={(e) => onUpdate({ ...item, description: e.target.value })}
            placeholder="Descreva o problema encontrado..."
            rows={2}
            className="w-full text-sm px-3 py-2 border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-300/50 resize-none bg-white"
          />
          <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer hover:text-gray-700 transition-colors w-fit">
            <Camera className="w-4 h-4" />
            <span>Adicionar foto do problema</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const url = URL.createObjectURL(file);
                  onUpdate({ ...item, photoUrl: url });
                  onDefectPhotoFile?.(item.id, file);
                }
                e.target.value = '';
              }}
            />
          </label>
          {item.photoUrl && (
            <img
              src={item.photoUrl}
              alt="Foto do problema"
              className="w-24 h-24 object-cover rounded-lg border border-red-200"
            />
          )}
        </div>
      )}
    </div>
  );
};

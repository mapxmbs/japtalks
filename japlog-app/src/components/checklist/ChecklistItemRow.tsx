import React from 'react';
import { Camera } from 'lucide-react';
import type { ChecklistItemResult } from '@/types/vehicle';

interface ChecklistItemRowProps {
  item: ChecklistItemResult;
  onUpdate: (updated: ChecklistItemResult) => void;
  /** Chamado quando o usuário anexa uma foto */
  onDefectPhotoFile?: (itemId: string, file: File) => void;
  /** Chamado para limpar foto do estado */
  onClearDefectPhoto?: (itemId: string) => void;
}

export const ChecklistItemRow: React.FC<ChecklistItemRowProps> = ({ item, onUpdate, onDefectPhotoFile }) => {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white">
      <div className="p-3">
        <span className="block text-sm font-medium text-zinc-800 mb-2">{item.name}</span>
        <textarea
          value={item.description ?? ''}
          onChange={(e) => onUpdate({ ...item, description: e.target.value || undefined })}
          placeholder="Observações sobre este item..."
          rows={2}
          className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark resize-none bg-white"
        />
        <label className="flex items-center gap-2 text-xs text-zinc-500 cursor-pointer hover:text-zinc-700 transition-colors w-fit mt-2">
          <Camera className="w-4 h-4" />
          <span>{item.photoUrl ? 'Trocar foto' : 'Adicionar foto'}</span>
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
            alt="Foto do item"
            className="mt-2 w-24 h-24 object-cover rounded-lg border border-zinc-200"
          />
        )}
      </div>
    </div>
  );
};

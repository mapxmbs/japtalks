import React from 'react';
import { Camera, CheckCircle } from 'lucide-react';

export interface PhotoSlot {
  key: string;
  label: string;
  required: boolean;
}

interface ChecklistPhotoGridProps {
  slots: PhotoSlot[];
  values: Record<string, string | null>;
  onChange: (key: string, file: File) => void;
}

export const ChecklistPhotoGrid: React.FC<ChecklistPhotoGridProps> = ({ slots, values, onChange }) => {
  return (
    <div>
      <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
        Fotos obrigatórias
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {slots.map((slot) => {
          const hasPhoto = !!values[slot.key];
          return (
            <label key={slot.key} className="cursor-pointer group">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onChange(slot.key, file);
                }}
              />
              <div
                className={`relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center transition-all overflow-hidden ${
                  hasPhoto
                    ? 'border-green-400 bg-green-50'
                    : slot.required
                    ? 'border-dashed border-red-300 bg-red-50/30 group-hover:border-red-400'
                    : 'border-dashed border-zinc-300 bg-zinc-50 group-hover:border-zinc-400 group-hover:bg-zinc-100'
                }`}
              >
                {hasPhoto ? (
                  <>
                    <img
                      src={values[slot.key] as string}
                      alt={slot.label}
                      className="absolute inset-0 w-full h-full object-cover rounded-xl"
                    />
                    <div className="absolute top-1.5 right-1.5 bg-green-500 rounded-full p-0.5">
                      <CheckCircle className="w-3.5 h-3.5 text-white" />
                    </div>
                  </>
                ) : (
                  <>
                    <Camera className="w-6 h-6 text-zinc-400 mb-1" />
                    {slot.required && (
                      <span className="text-[9px] text-red-400 font-semibold">Obrigatório</span>
                    )}
                  </>
                )}
              </div>
              <p className="text-[11px] text-center text-zinc-600 mt-1 font-medium">{slot.label}</p>
            </label>
          );
        })}
      </div>
    </div>
  );
};

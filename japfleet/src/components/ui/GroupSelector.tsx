import React, { useState, useEffect } from 'react';
import { Layers } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import type { ChecklistGroup } from '@/types/vehicle';

interface Props {
  value: string;
  onChange: (groupId: string) => void;
}

export const GroupSelector: React.FC<Props> = ({ value, onChange }) => {
  const [groups, setGroups] = useState<ChecklistGroup[]>([]);

  useEffect(() => {
    vehicleApi.listGroups().then(data => {
      setGroups(data);
    }).catch(() => {});
  }, []);

  if (groups.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <Layers className="w-4 h-4 text-gray-400 shrink-0" />
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark transition min-w-[140px]"
      >
        <option value="">Todos os Grupos</option>
        {groups.map(g => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
    </div>
  );
};

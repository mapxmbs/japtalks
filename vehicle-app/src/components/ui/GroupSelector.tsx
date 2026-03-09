import React, { useState, useEffect } from 'react';
import { Layers } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import type { ChecklistGroup } from '@/types/vehicle';

interface Props {
  value: string;
  onChange: (groupId: string) => void;
  /** Filter groups by type. Default: show all. */
  types?: ChecklistGroup['type'][];
}

export const GroupSelector: React.FC<Props> = ({ value, onChange, types }) => {
  const [groups, setGroups] = useState<ChecklistGroup[]>([]);

  useEffect(() => {
    vehicleApi.listGroups().then(data => {
      const filtered = types ? data.filter(g => types.includes(g.type)) : data;
      setGroups(filtered);
    }).catch(() => {});
  }, []);

  if (groups.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <Layers className="w-4 h-4 text-gray-400 shrink-0" />
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-400 transition min-w-[140px]"
      >
        <option value="">Todos os Grupos</option>
        {groups.map(g => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
    </div>
  );
};

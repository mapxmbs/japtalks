import React from 'react';
import { DashboardCard } from './DashboardCard';

interface BarItem {
  label: string;
  value: number;
  color: string;
}

interface StatusBarChartCardProps {
  items: BarItem[];
  title?: string;
}

export function StatusBarChartCard({ items, title }: StatusBarChartCardProps) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;

  return (
    <DashboardCard className="h-full flex flex-col bg-slate-200/90 backdrop-blur-sm">
      {title && <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-3">{title}</p>}
      <div className="space-y-2 flex-1">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-xs text-zinc-700 w-20 flex-shrink-0">{item.label}</span>
            <div className="flex-1 h-5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${item.color} transition-all`}
                style={{ width: `${(item.value / total) * 100}%` }}
              />
            </div>
            <span className="text-xs font-medium text-zinc-700 w-6 text-right tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}

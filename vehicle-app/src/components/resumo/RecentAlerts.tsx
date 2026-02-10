import React from 'react';
import { AlertTriangle, Fuel } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { mockAlerts } from '../../data/resumoMockData';

const alertConfig: Record<string, { bg: string; text: string; icon: LucideIcon }> = {
  danger: { bg: 'bg-red-100', text: 'text-red-600', icon: AlertTriangle },
  warning: { bg: 'bg-yellow-100', text: 'text-yellow-600', icon: Fuel },
};

export const RecentAlerts: React.FC = () => {
  return (
    <div className="bg-white rounded-xl shadow-card border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="font-semibold text-gray-900">Alertas Recentes</h3>
      </div>
      <div className="divide-y divide-gray-100">
        {mockAlerts.map((alert) => {
          const config = alertConfig[alert.type] ?? alertConfig['warning']!;
          const Icon = config.icon;
          return (
            <div
              key={alert.id}
              className="px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-full ${config.bg} ${config.text} flex items-center justify-center`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{alert.title}</p>
                  <p className="text-xs text-gray-500">{alert.description}</p>
                </div>
              </div>
              <span className="text-xs text-gray-400 whitespace-nowrap ml-4">{alert.time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

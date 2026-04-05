import React from 'react';
import { useLocation } from 'react-router-dom';
import { Package, Ship, Truck } from 'lucide-react';

const MODULE_LABELS: Record<string, string> = {
  japdistribution: 'JapDistribution',
  japdock: 'JapDock',
  japload: 'JapLoad',
};

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  japdistribution: Package,
  japdock: Ship,
  japload: Truck,
};

export const ComingSoonPage: React.FC = () => {
  const location = useLocation();
  const moduleId = location.pathname.replace(/^\//, '').split('/')[0] || '';
  const label = MODULE_LABELS[moduleId] || 'Módulo';
  const Icon = MODULE_ICONS[moduleId] ?? Package;

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="rounded-full bg-japhub-gray-light p-8 mb-6">
        <Icon className="h-16 w-16 text-japhub-gray-medium" />
      </div>
      <h2 className="text-2xl font-bold text-japhub-black mb-2">{label}</h2>
      <p className="text-japhub-gray-medium max-w-md mb-6">
        Este módulo está em desenvolvimento e estará disponível em breve.
      </p>
      <span className="text-sm font-medium text-japhub-gray-dark bg-japhub-gray-light px-4 py-2 rounded-full">
        Em breve
      </span>
    </div>
  );
};

import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CheckCircle2, FileText, Car, Package, Ship, Truck, Wrench, Fuel, MapPin } from 'lucide-react';
import clsx from 'clsx';
import type { Module } from '../../hooks/useModuleSidebar';

type IconComponent = React.ComponentType<{ className?: string; strokeWidth?: number }>;

const ROUTE_ICONS: Record<string, IconComponent> = {
  '/japfleet': Car as IconComponent,
  '/japfleet/fleet': Truck as IconComponent,
  '/japfleet/maintenance': FileText as IconComponent,
  '/japfleet/preventive': Wrench as IconComponent,
  '/japfleet/fuel': Fuel as IconComponent,
  '/japfleet/map': MapPin as IconComponent,
};

const MODULE_ICONS: Record<string, IconComponent> = {
  japfleet: Car as IconComponent,
  japdistribution: Package as IconComponent,
  japdock: Ship as IconComponent,
  japload: Truck as IconComponent,
};

interface SingleModuleViewProps {
  module: Module;
  routes: Array<{ to: string; label: string; description: string; hasAccess?: boolean }>;
  onNavigate?: () => void;
}

export const SingleModuleView: React.FC<SingleModuleViewProps> = ({ module, routes, onNavigate }) => {
  const location = useLocation();
  const Icon = MODULE_ICONS[module.id] ?? Car;

  return (
    <nav className="flex-1 py-6 space-y-3" aria-label={`Navegação do módulo ${module.label}`}>
      <div className="mb-4 pb-4 border-b border-neutral-200">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-japhub-gray-light p-2 text-japhub-gray-dark">
            <Icon className="h-6 w-6" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-japhub-black">{module.label}</h2>
            <p className="text-xs text-japhub-gray-medium">
              {module.id === 'japfleet' ? 'Gestão de frotas e manutenções' : 'Módulo em desenvolvimento'}
            </p>
          </div>
        </div>
      </div>
      {routes.map((route) => {
        const RouteIcon = ROUTE_ICONS[route.to] ?? FileText;
        const isActive = location.pathname === route.to;
        const hasAccess = route.hasAccess !== false;

        if (!hasAccess) {
          return (
            <div
              key={route.to}
              className="block w-full rounded-lg border-2 border-neutral-200 bg-white p-4 opacity-60 cursor-not-allowed"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg p-2 bg-japhub-gray-light text-japhub-gray-medium flex-shrink-0">
                  <RouteIcon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-sm text-japhub-gray-medium">{route.label}</h2>
                  <p className="text-xs text-japhub-gray-medium mt-0.5">{route.description}</p>
                </div>
              </div>
            </div>
          );
        }

        return (
          <NavLink
            key={route.to}
            to={route.to}
            end
            onClick={onNavigate}
            className={() => {
              const active = isActive;
              return clsx(
                'group relative block w-full rounded-lg border-2 transition-all duration-200 p-4',
                'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2',
                active
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white shadow-md'
                  : 'border-neutral-200 bg-white text-japhub-black hover:border-japhub-gray-medium hover:bg-japhub-gray-light',
              );
            }}
            aria-current={location.pathname === route.to ? 'page' : undefined}
          >
            <div className="flex items-center gap-3">
              <div
                className={clsx(
                  'rounded-lg p-2 flex-shrink-0',
                  isActive ? 'bg-white/20 text-white' : 'bg-japhub-gray-light text-japhub-gray-dark',
                )}
              >
                <RouteIcon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.5} />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-sm">{route.label}</h2>
                <p className="text-xs leading-relaxed mt-0.5 opacity-90">{route.description}</p>
              </div>
              {isActive && <CheckCircle2 className="h-4 w-4 flex-shrink-0" />}
            </div>
          </NavLink>
        );
      })}
    </nav>
  );
};

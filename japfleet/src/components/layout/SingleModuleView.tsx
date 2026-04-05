import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { FileText, Car, Truck, Wrench, Fuel, MapPin, ClipboardList, BarChart2, ShieldCheck, Route } from 'lucide-react';
import clsx from 'clsx';
import type { Module } from '../../hooks/useModuleSidebar';

type IconComponent = React.ComponentType<{ className?: string; strokeWidth?: number }>;

const ROUTE_ICONS: Record<string, IconComponent> = {
  '/japfleet': Car as IconComponent,
  '/japfleet/fleet': Truck as IconComponent,
  '/japfleet/maintenance': Wrench as IconComponent,
  '/japfleet/preventive': FileText as IconComponent,
  '/japfleet/fuel': Fuel as IconComponent,
  '/japfleet/fuel-audit': BarChart2 as IconComponent,
  '/japfleet/map': MapPin as IconComponent,
  '/japfleet/checklist': ClipboardList as IconComponent,
  '/japfleet/reports': BarChart2 as IconComponent,
  '/japfleet/routes': Route as IconComponent,
  '/japfleet/tyres': Truck as IconComponent,
  '/japfleet/permissions': ShieldCheck as IconComponent,
};

interface SingleModuleViewProps {
  module: Module;
  routes: Array<{ to: string; label: string; description: string; hasAccess?: boolean }>;
  onNavigate?: () => void;
  isCollapsed?: boolean;
}

export const SingleModuleView: React.FC<SingleModuleViewProps> = ({ module, routes, onNavigate, isCollapsed = false }) => {
  const location = useLocation();

  return (
    <nav
      className={clsx('py-1', isCollapsed ? 'flex flex-col items-center px-2 gap-0.5' : 'space-y-0.5 px-2')}
      aria-label={`Navegação do módulo ${module.label}`}
    >
      {routes.map((route) => {
        const RouteIcon = ROUTE_ICONS[route.to] ?? FileText;
        const isActive =
          location.pathname === route.to ||
          (route.to === '/japfleet/checklist' && location.pathname.startsWith(route.to + '/'));
        const hasAccess = route.hasAccess !== false;

        if (isCollapsed) {
          if (!hasAccess) {
            return (
              <div
                key={route.to}
                className="p-2 rounded-lg text-zinc-500 opacity-40 cursor-not-allowed"
                title={route.label}
              >
                <RouteIcon className="h-5 w-5" strokeWidth={1.5} />
              </div>
            );
          }
          return (
            <NavLink
              key={route.to}
              to={route.to}
              end={route.to !== '/japfleet/checklist'}
              onClick={onNavigate}
              title={route.label}
              className={clsx(
                'flex items-center justify-center p-2 rounded-lg transition-colors',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'text-white/85 hover:bg-white/10 hover:text-white',
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <RouteIcon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.5} />
            </NavLink>
          );
        }

        // Modo expandido — linha simples
        if (!hasAccess) {
          return (
            <div
              key={route.to}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg opacity-40 cursor-not-allowed text-white/50"
            >
              <RouteIcon className="h-4 w-4 flex-shrink-0" strokeWidth={1.5} />
              <span className="text-base font-medium">{route.label}</span>
            </div>
          );
        }

        return (
          <NavLink
            key={route.to}
            to={route.to}
            end={route.to !== '/japfleet/checklist'}
            onClick={onNavigate}
            className={clsx(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium transition-colors',
              isActive
                ? 'bg-white/20 text-white'
                : 'text-white/90 hover:bg-white/10 hover:text-white',
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <RouteIcon className="h-4 w-4 flex-shrink-0" strokeWidth={isActive ? 2 : 1.5} />
            <span className="truncate">{route.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};

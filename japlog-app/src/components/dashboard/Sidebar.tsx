import React from 'react';
import {
  Car,
  Wrench,
  BarChart3,
  Settings,
  LogOut,
  LayoutGrid,
  Truck,
} from 'lucide-react';
import { clsx } from 'clsx';
import { redirectTo, clearAuth } from '@japhub/shared';

interface SidebarProps {
  user: {
    name: string;
    email: string;
    role: string;
  } | null;
}

const menuItems = [
  { icon: Car, label: 'Veículos', href: '/', active: true },
  { icon: Wrench, label: 'Manutenções', href: '/maintenances' },
  { icon: BarChart3, label: 'Relatórios', href: '/reports' },
  { icon: Settings, label: 'Configurações', href: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const handleLogout = () => {
    clearAuth();
    redirectTo.login({ endSession: true });
  };

  return (
    <aside className="w-64 min-h-screen bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900">JapLog</h1>
            <p className="text-xs text-gray-500">Gestão de Frota</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  item.active
                    ? 'bg-amber-50 text-amber-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-100 space-y-2">
        <button
          onClick={() => redirectTo.apps('vehicle')}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
        >
          <LayoutGrid className="w-5 h-5" />
          Outros Apps
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sair
        </button>

        {user && (
          <div className="pt-2 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        )}
      </div>
    </aside>
  );
};

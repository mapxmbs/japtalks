import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  DollarSign,
  Receipt,
  Scale,
  ArrowDownToLine,
  Shield,
  Gavel,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  LucideIcon,
} from 'lucide-react';
import { getUser } from '@japhub/shared';

export interface JapReceiveSidebarItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const JAPRECEIVE_MENU_ITEMS: JapReceiveSidebarItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'titulos', label: 'Títulos', icon: FileText },
  { id: 'collection', label: 'Cobrança', icon: DollarSign },
  { id: 'recebiveis', label: 'Recebíveis', icon: Receipt },
  { id: 'conciliacao', label: 'Conciliação', icon: Scale },
  { id: 'baixas', label: 'Baixas', icon: ArrowDownToLine },
  { id: 'serasa', label: 'Serasa', icon: Shield },
  { id: 'juridico', label: 'Jurídico', icon: Gavel },
  { id: 'auditoria', label: 'Auditoria', icon: ClipboardCheck },
];

interface JapReceiveSidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
  variant: 'admin' | 'user';
  allowedSectionIds?: string[];
}

export function JapReceiveSidebar({
  activeSection,
  setActiveSection,
  variant,
  allowedSectionIds,
}: JapReceiveSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const user = getUser();
  const displayName = variant === 'admin' ? 'Admin' : (user?.name ?? user?.email ?? 'Usuário').split(' ')[0] || 'Usuário';
  const displayRole = variant === 'admin' ? 'Administrador' : 'Usuário';
  const initial = (variant === 'admin' ? 'A' : displayName.charAt(0)).toUpperCase();

  const menuItems = allowedSectionIds
    ? JAPRECEIVE_MENU_ITEMS.filter((item) => allowedSectionIds.includes(item.id))
    : JAPRECEIVE_MENU_ITEMS;

  return (
    <aside
      className={`${
        isExpanded ? 'w-72' : 'w-[72px]'
      } bg-[#3E3F40] flex flex-col transition-all duration-300 relative flex-shrink-0`}
    >
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="absolute -right-3 top-6 w-6 h-6 bg-white hover:bg-gray-200 rounded-full flex items-center justify-center shadow-lg z-10 transition-colors text-[#3E3F40]"
        title={isExpanded ? 'Recolher menu' : 'Expandir menu'}
      >
        {isExpanded ? (
          <ChevronLeft className="w-4 h-4" />
        ) : (
          <ChevronRight className="w-4 h-4" />
        )}
      </button>

      {/* SidebarHeader */}
      <div className="p-6 border-b border-white/10">
        {isExpanded ? (
          <>
            <h1 className="font-bold text-[20px] text-white tracking-tight">JAPReceive</h1>
            <p className="text-[14px] text-[#827F7F] mt-1">Cobrança & Colaboradores</p>
          </>
        ) : (
          <div className="w-10 h-10 bg-white/10 rounded-[12px] flex items-center justify-center text-white font-bold text-[18px] mx-auto">
            JR
          </div>
        )}
      </div>

      {/* SidebarNavigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-aviso-card">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center ${
                isExpanded ? 'gap-3 px-4' : 'justify-center px-2'
              } py-3 rounded-[12px] transition-colors duration-200 ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'text-[#827F7F] hover:bg-white/10 hover:text-white'
              }`}
              title={!isExpanded ? item.label : ''}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {isExpanded && <span className="font-medium text-[14px]">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Todos os apps */}
      <div className="px-4 pb-2">
        <Link
          to="/modules"
          className={`flex items-center gap-2 px-3 py-2 rounded-[12px] text-[#827F7F] hover:bg-white/10 hover:text-white transition-colors text-[14px] font-medium ${!isExpanded ? 'justify-center' : ''}`}
          title="Selecionar outro módulo"
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          {isExpanded && <span>Todos os apps</span>}
        </Link>
      </div>

      {/* SidebarFooter */}
      <div className="p-4 border-t border-white/10">
        <div className={`flex items-center ${isExpanded ? 'gap-3' : 'justify-center'}`}>
          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-white font-semibold flex-shrink-0">
            {initial}
          </div>
          {isExpanded && (
            <div className="min-w-0">
              <p className="font-medium text-white truncate text-[14px]">{displayName}</p>
              <p className="text-[12px] text-[#827F7F]">{displayRole}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

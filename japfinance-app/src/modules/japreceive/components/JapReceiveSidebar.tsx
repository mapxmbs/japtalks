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
  /** 'admin' mostra "Admin / Administrador"; 'user' mostra nome do usuário / "Usuário" */
  variant: 'admin' | 'user';
  /** IDs das seções que o usuário pode acessar (permissão por rota). Se não passar, mostra todos. Cobrança usa regra Admin/Cobrador no conteúdo. */
  allowedSectionIds?: string[];
}

/**
 * Sidebar do módulo JAPReceive no estilo do protótipo Cobrança:
 * colapsável, fundo branco, borda direita, botão toggle preto, item ativo azul claro,
 * bloco do usuário no rodapé com avatar preto e inicial.
 */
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
        isExpanded ? 'w-64' : 'w-20'
      } bg-white border-r border-2 border-gray-200 flex flex-col transition-all duration-300 relative flex-shrink-0`}
    >
      {/* Botão de Toggle - design do protótipo */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="absolute -right-3 top-6 w-6 h-6 bg-black hover:bg-gray-800 rounded-full flex items-center justify-center shadow-lg z-10 transition-colors text-white"
        title={isExpanded ? 'Recolher menu' : 'Expandir menu'}
      >
        {isExpanded ? (
          <ChevronLeft className="w-4 h-4" />
        ) : (
          <ChevronRight className="w-4 h-4" />
        )}
      </button>

      {/* Cabeçalho */}
      <div className="p-6 border-b border-gray-200">
        {isExpanded ? (
          <>
            <h1 className="font-semibold text-xl text-gray-900">JAPReceive</h1>
            <p className="text-sm text-gray-500 mt-1">Cobrança & Colaboradores</p>
          </>
        ) : (
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-white font-bold text-lg mx-auto">
            JR
          </div>
        )}
      </div>

      {/* Navegação */}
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
              } py-3 rounded-lg transition-colors ${
                isActive ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'
              }`}
              title={!isExpanded ? item.label : ''}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {isExpanded && <span className="font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Voltar ao seletor de módulos */}
      <div className="px-4 pb-2">
        <Link
          to="/modules"
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors text-sm font-medium ${!isExpanded ? 'justify-center' : ''}`}
          title="Selecionar outro módulo"
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          {isExpanded && <span>Selecionar Módulo</span>}
        </Link>
      </div>

      {/* Bloco do usuário no rodapé - design do protótipo */}
      <div className="p-4 border-t border-gray-200">
        <div className={`flex items-center ${isExpanded ? 'gap-3' : 'justify-center'}`}>
          <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white font-semibold flex-shrink-0">
            {initial}
          </div>
          {isExpanded && (
            <div className="min-w-0">
              <p className="font-medium text-gray-900 truncate">{displayName}</p>
              <p className="text-sm text-gray-500">{displayRole}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

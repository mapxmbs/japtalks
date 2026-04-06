import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  Bookmark,
  FolderOpen,
  Home,
  MessageSquare,
  Shield,
} from 'lucide-react';

export type JaptalksNavIconKey = 'Home' | 'MessageSquare' | 'Bell' | 'FolderOpen' | 'Bookmark' | 'Shield';

export interface JaptalksNavItem {
  to: string;
  label: string;
  description: string;
  iconKey: JaptalksNavIconKey;
  adminOnly?: boolean;
}

export const JAPTALKS_NAV: JaptalksNavItem[] = [
  { to: '/', label: 'Início', description: 'Visão geral e atalhos rápidos', iconKey: 'Home' },
  { to: '/mds', label: 'MDs', description: 'Mensagens diretas', iconKey: 'MessageSquare' },
  { to: '/atividade', label: 'Atividade', description: 'Menções e respostas', iconKey: 'Bell' },
  { to: '/arquivos', label: 'Arquivos', description: 'Arquivos compartilhados', iconKey: 'FolderOpen' },
  { to: '/salvos', label: 'Salvos pra mais tarde', description: 'Itens salvos para revisar depois', iconKey: 'Bookmark' },
  {
    to: '/admin',
    label: 'Configurações de administrador',
    description: 'Configurações do espaço (apenas administradores)',
    iconKey: 'Shield',
    adminOnly: true,
  },
];

export const JAPTALKS_NAV_ICONS: Record<JaptalksNavIconKey, LucideIcon> = {
  Home,
  MessageSquare,
  Bell,
  FolderOpen,
  Bookmark,
  Shield,
};

export const ROUTE_META: Record<string, { title: string; subtitle?: string }> = {
  '/': { title: 'Início', subtitle: 'Visão geral e atalhos' },
  '/mds': { title: 'MDs', subtitle: 'Mensagens diretas' },
  '/atividade': { title: 'Atividade', subtitle: 'Menções e respostas' },
  '/arquivos': { title: 'Arquivos', subtitle: 'Arquivos compartilhados' },
  '/salvos': { title: 'Salvos pra mais tarde', subtitle: 'Itens para revisar' },
  '/admin': { title: 'Administração', subtitle: 'Configurações do espaço' },
};

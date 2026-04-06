import type { LucideIcon } from 'lucide-react';
import {
  AppWindow,
  Bell,
  Bookmark,
  BookUser,
  FolderOpen,
  Globe,
  Home,
  MessageSquare,
  Phone,
  Send,
  Shield,
  Star,
} from 'lucide-react';

export type JaptalksNavIconKey = 'Home' | 'MessageSquare' | 'Bell' | 'FolderOpen' | 'Bookmark' | 'Shield';

export interface JaptalksNavItem {
  to: string;
  label: string;
  description: string;
  iconKey: JaptalksNavIconKey;
  adminOnly?: boolean;
}

/** Sub-itens sob Início (sidebar expansível). */
export type InicioSubIconKey =
  | 'MessageSquare'
  | 'Phone'
  | 'Send'
  | 'BookUser'
  | 'Globe'
  | 'Star'
  | 'AppWindow';

export interface JaptalksInicioSubItem {
  to: string;
  label: string;
  description: string;
  iconKey: InicioSubIconKey;
}

export const INICIO_SUBITEMS: JaptalksInicioSubItem[] = [
  {
    to: '/inicio/conversas',
    label: 'Conversas',
    description: 'Mensagens e conversas em grupo ou diretas.',
    iconKey: 'MessageSquare',
  },
  {
    to: '/inicio/ligacoes',
    label: 'Ligações',
    description: 'Histórico e chamadas recentes.',
    iconKey: 'Phone',
  },
  {
    to: '/inicio/rascunhos-enviados',
    label: 'Rascunhos e enviados',
    description: 'Mensagens não enviadas e pasta de enviados.',
    iconKey: 'Send',
  },
  {
    to: '/inicio/diretorio',
    label: 'Diretório',
    description: 'Pessoas e equipes da organização.',
    iconKey: 'BookUser',
  },
  {
    to: '/inicio/conexoes-externas',
    label: 'Conexões externas',
    description: 'Contatos e integrações fora do espaço.',
    iconKey: 'Globe',
  },
  {
    to: '/inicio/favoritos',
    label: 'Favoritos',
    description: 'Conversas e canais fixados.',
    iconKey: 'Star',
  },
  {
    to: '/inicio/apps',
    label: 'Apps',
    description: 'Aplicações ligadas ao JapTalks.',
    iconKey: 'AppWindow',
  },
];

export const INICIO_SUBITEM_ICONS: Record<InicioSubIconKey, LucideIcon> = {
  MessageSquare,
  Phone,
  Send,
  BookUser,
  Globe,
  Star,
  AppWindow,
};

export const JAPTALKS_NAV: JaptalksNavItem[] = [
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
  '/inicio/conversas': { title: 'Conversas', subtitle: 'Mensagens e conversas' },
  '/inicio/ligacoes': { title: 'Ligações', subtitle: 'Chamadas e histórico' },
  '/inicio/rascunhos-enviados': { title: 'Rascunhos e enviados', subtitle: 'Mensagens em fila' },
  '/inicio/diretorio': { title: 'Diretório', subtitle: 'Pessoas e equipes' },
  '/inicio/conexoes-externas': { title: 'Conexões externas', subtitle: 'Contatos externos' },
  '/inicio/favoritos': { title: 'Favoritos', subtitle: 'Itens fixados' },
  '/inicio/apps': { title: 'Apps', subtitle: 'Aplicações integradas' },
  '/mds': { title: 'MDs', subtitle: 'Mensagens diretas' },
  '/atividade': { title: 'Atividade', subtitle: 'Menções e respostas' },
  '/arquivos': { title: 'Arquivos', subtitle: 'Arquivos compartilhados' },
  '/salvos': { title: 'Salvos pra mais tarde', subtitle: 'Itens para revisar' },
  '/admin': { title: 'Administração', subtitle: 'Configurações do espaço' },
};

/** Resolve meta quando a rota tem prefixos (ex.: sub-rotas futuras). */
export function resolveJaptalksRouteMeta(pathname: string): { title: string; subtitle?: string } {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname];
  if (pathname.startsWith('/inicio/conversas')) return ROUTE_META['/inicio/conversas'];
  return ROUTE_META['/'];
}

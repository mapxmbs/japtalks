import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Users, Shield, Plug, User } from 'lucide-react';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import clsx from 'clsx';
import { ConfigMembrosPage } from '@/pages/configuracoes/ConfigMembrosPage';
import { ConfigPermissoesPage } from '@/pages/configuracoes/ConfigPermissoesPage';
import { ConfigIntegracoesPage } from '@/pages/configuracoes/ConfigIntegracoesPage';
import { ConfigPerfilPage } from '@/pages/configuracoes/ConfigPerfilPage';

const ADMIN_SECTIONS = [
  { id: 'membros', path: 'membros', label: 'Membros', icon: Users, desc: 'Gestão de membros do módulo' },
  { id: 'permissoes', path: 'permissoes', label: 'Permissões', icon: Shield, desc: 'Perfis Admin, Gerente, Membro, Visualizador' },
];

const USER_SECTIONS = [
  { id: 'perfil', path: 'perfil', label: 'Meu Perfil', icon: User, desc: 'Editar informações pessoais e status' },
  { id: 'integracoes', path: 'integracoes', label: 'Integrações', icon: Plug, desc: 'Slack, Google Calendar, Google Drive' },
];

function ConfiguracoesHome() {
  const { user } = useAuthGuard();
  
  // Verificação mais robusta de permissões (igual à ConfigMembrosPage)
  const isAdminOrGerente = React.useMemo(() => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const email = (user.email || '').toLowerCase();
    const name = (user.name || '').toLowerCase();
    
    // Verificar por email (admin padrão)
    if (email === 'admin@japura.com.br' || email.includes('admin')) return true;
    
    // Verificar por role
    return role === 'ADMIN' || role === 'GERENTE' || role === 'HEAD' || 
           role === 'ADMINISTRADOR' || name.includes('admin') || name.includes('gerente');
  }, [user]);
  
  const allSections = isAdminOrGerente 
    ? [...ADMIN_SECTIONS, ...USER_SECTIONS]
    : USER_SECTIONS;

  return (
    <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
      <div className={`grid grid-cols-1 md:grid-cols-2 ${DesignTokens.spacing.gap}`}>
        {allSections.map(({ id, path, label, icon: Icon, desc }) => (
          <Link
            key={id}
            to={`/configuracoes/${path}`}
            className={`${DesignTokens.card.base} ${DesignTokens.card.padding} ${DesignTokens.animation.transition} flex items-start ${DesignTokens.spacing.gapSmall} group hover:bg-zinc-800 hover:border-zinc-700 hover:text-white`}
          >
            <div className={`p-2 ${DesignTokens.border.radius} bg-zinc-100 group-hover:bg-zinc-600 ${DesignTokens.animation.transition}`}>
              <Icon className={`w-6 h-6 ${DesignTokens.text.secondary} group-hover:text-white ${DesignTokens.animation.transition}`} />
            </div>
            <div className="min-w-0">
              <h3 className={`${DesignTokens.typography.cardTitle} ${DesignTokens.text.primary} group-hover:text-white ${DesignTokens.animation.transition}`}>{label}</h3>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ConfiguracoesPage() {
  return (
    <div className={DesignTokens.spacing.section}>
      <Routes>
        <Route index element={<ConfiguracoesHome />} />
        <Route path="membros" element={<ConfigMembrosPage />} />
        <Route path="permissoes" element={<ConfigPermissoesPage />} />
        <Route path="integracoes" element={<ConfigIntegracoesPage />} />
        <Route path="perfil" element={<ConfigPerfilPage />} />
      </Routes>
    </div>
  );
}

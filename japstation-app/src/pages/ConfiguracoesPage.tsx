import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Users, Shield, Plug, User } from 'lucide-react';
import { useAuthGuard } from '@/hooks/useAuthGuard';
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
    <div className="bg-white rounded-2xl shadow-card-strong border border-zinc-200 p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {allSections.map(({ id, path, label, icon: Icon, desc }) => (
          <Link
            key={id}
            to={`/configuracoes/${path}`}
            className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-card hover:bg-zinc-800 hover:border-zinc-700 hover:shadow-card-strong-hover transition-all duration-200 flex items-start gap-3 group"
          >
            <div className="p-2 rounded-xl bg-zinc-100 group-hover:bg-zinc-600 transition-colors">
              <Icon className="w-5 h-5 text-zinc-700 group-hover:text-white transition-colors" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-japhub-text group-hover:text-white transition-colors">{label}</h3>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ConfiguracoesPage() {
  return (
    <div className="space-y-6 md:space-y-8">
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

import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Users, Shield, Layers, Plug } from 'lucide-react';
import { ConfigMembrosPage } from '@/pages/configuracoes/ConfigMembrosPage';
import { ConfigPermissoesPage } from '@/pages/configuracoes/ConfigPermissoesPage';
import { ConfigCamposPage } from '@/pages/configuracoes/ConfigCamposPage';
import { ConfigIntegracoesPage } from '@/pages/configuracoes/ConfigIntegracoesPage';

const SECTIONS = [
  { id: 'membros', path: 'membros', label: 'Membros', icon: Users, desc: 'Gestão de membros do módulo' },
  { id: 'permissoes', path: 'permissoes', label: 'Permissões', icon: Shield, desc: 'Perfis Admin, Gerente, Membro, Visualizador' },
  { id: 'campos', path: 'campos', label: 'Campos customizados globais', icon: Layers, desc: 'Apenas Admin' },
  { id: 'integracoes', path: 'integracoes', label: 'Integrações', icon: Plug, desc: 'Slack, Google Calendar, Google Drive' },
];

function ConfiguracoesHome() {
  return (
    <div className="bg-white rounded-2xl shadow-card-strong border border-zinc-200 p-6">
      <h2 className="text-lg font-bold text-japhub-text mb-4">Configurações do módulo</h2>
      <p className="text-sm text-japhub-gray-medium mb-6">
        Acesso restrito a Admin para configurações globais. Gerentes podem gerenciar campos customizados por projeto.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SECTIONS.map(({ id, path, label, icon: Icon, desc }) => (
          <Link
            key={id}
            to={path}
            className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-card hover:bg-zinc-800 hover:border-zinc-700 hover:shadow-card-strong-hover transition-all duration-200 flex items-start gap-3 group"
          >
            <div className="p-2 rounded-xl bg-zinc-100 group-hover:bg-zinc-600 transition-colors">
              <Icon className="w-5 h-5 text-zinc-700 group-hover:text-white transition-colors" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-japhub-text group-hover:text-white transition-colors">{label}</h3>
              <p className="text-sm text-japhub-gray-medium group-hover:text-zinc-300 mt-0.5 transition-colors">{desc}</p>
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
        <Route path="campos" element={<ConfigCamposPage />} />
        <Route path="integracoes" element={<ConfigIntegracoesPage />} />
      </Routes>
    </div>
  );
}

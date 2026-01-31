import { useState } from 'react';
import { LayoutDashboard, DollarSign, Users, Bell, FileCheck, UserCog, ScrollText } from 'lucide-react';
import { AdminDashboard } from '../components/AdminDashboard';
import { AdminCollectionPanel } from '../components/AdminCollectionPanel';
import { CollaboratorsPanel } from '../components/CollaboratorsPanel';
import { NoticeBoard } from '../components/NoticeBoard';
import { RulesManagement } from '../components/RulesManagement';
import { UsersManagement } from '../components/UsersManagement';
import { LogsPanel } from '../components/LogsPanel';

const SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'collection', label: 'Cobrança', icon: DollarSign },
  { id: 'collaborators', label: 'Colaboradores', icon: Users },
  { id: 'notices', label: 'Avisos', icon: Bell },
  { id: 'rules', label: 'Regras', icon: FileCheck },
  { id: 'users', label: 'Usuários', icon: UserCog },
  { id: 'logs', label: 'Logs', icon: ScrollText },
] as const;

export function JapReceiveAdminPage() {
  const [activeSection, setActiveSection] = useState<string>('dashboard');

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'collection':
        return <AdminCollectionPanel />;
      case 'collaborators':
        return <CollaboratorsPanel />;
      case 'notices':
        return <NoticeBoard />;
      case 'rules':
        return <RulesManagement />;
      case 'users':
        return <UsersManagement />;
      case 'logs':
        return <LogsPanel />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 p-2 bg-white/80 rounded-xl border border-gray-200 shadow-sm">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveSection(id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all ${
              activeSection === id
                ? 'bg-black text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-[400px]">{renderSection()}</div>
    </div>
  );
}

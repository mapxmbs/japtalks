import { useState } from 'react';
import { AdminDashboard } from '../components/AdminDashboard';
import { AdminCollectionPanel } from '../components/AdminCollectionPanel';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';

export function JapReceiveAdminPage() {
  const [activeSection, setActiveSection] = useState<string>('dashboard');

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'collection':
        return <AdminCollectionPanel />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden">
      <JapReceiveSidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        variant="admin"
      />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}

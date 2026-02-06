import { useState } from 'react';
import { AdminCollectionPanel } from '../components/AdminCollectionPanel';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';

export function JapReceiveAdminPage() {
  const [activeSection, setActiveSection] = useState<string>('collection');

  const renderSection = () => {
    switch (activeSection) {
      case 'collection':
        return <AdminCollectionPanel />;
      default:
        return <AdminCollectionPanel />;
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

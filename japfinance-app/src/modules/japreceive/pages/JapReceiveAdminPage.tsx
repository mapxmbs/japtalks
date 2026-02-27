import { useState } from 'react';
import { AdminCollectionPanel } from '../components/AdminCollectionPanel';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
import { EmDesenvolvimentoView } from '../components/EmDesenvolvimentoView';
import { JAPRECEIVE_PAGE_BG } from '../theme';

export function JapReceiveAdminPage() {
  const [activeSection, setActiveSection] = useState<string>('collection');

  const renderSection = () => {
    if (activeSection === 'collection') return <AdminCollectionPanel />;
    return <EmDesenvolvimentoView />;
  };

  return (
    <div className={`flex h-screen w-full ${JAPRECEIVE_PAGE_BG} overflow-hidden`}>
      <JapReceiveSidebar activeSection={activeSection} setActiveSection={setActiveSection} variant="admin" />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}

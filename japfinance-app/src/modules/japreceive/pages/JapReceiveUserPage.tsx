import { useState } from 'react';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
import { EmDesenvolvimentoView } from '../components/EmDesenvolvimentoView';

export function JapReceiveUserPage() {
  const [activeSection, setActiveSection] = useState<string>('collection');

  const renderSection = () => {
    if (activeSection === 'collection') return <UserCollectionPanel />;
    return <EmDesenvolvimentoView />;
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden">
      <JapReceiveSidebar activeSection={activeSection} setActiveSection={setActiveSection} variant="user" />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}

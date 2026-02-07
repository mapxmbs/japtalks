import { useState } from 'react';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
import { CobrancaChoiceView } from '../components/CobrancaChoiceView';
import { EmDesenvolvimentoView } from '../components/EmDesenvolvimentoView';

/**
 * Página inicial do JAPReceive: mesma sidebar para todos (9 itens).
 * Ao clicar em Cobrança mostra os dois cards (Administrador / Usuário); demais itens mostram "Em Desenvolvimento".
 */
export function JapReceiveLandingPage() {
  const [activeSection, setActiveSection] = useState<string>('collection');

  const renderContent = () => {
    if (activeSection === 'collection') return <CobrancaChoiceView />;
    return <EmDesenvolvimentoView />;
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden">
      <JapReceiveSidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        variant="user"
      />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderContent()}
      </main>
    </div>
  );
}

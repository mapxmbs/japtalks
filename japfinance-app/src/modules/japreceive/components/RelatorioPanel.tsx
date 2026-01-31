import { ArrowLeft } from 'lucide-react';

interface RelatorioPanelProps {
  onBack: () => void;
}

export function RelatorioPanel({ onBack }: RelatorioPanelProps) {
  return (
    <div className="p-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Voltar
      </button>
      <div className="bg-white rounded-xl border-2 border-gray-200 p-12 text-center">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">Relatórios</h2>
        <p className="text-gray-600">Gere e baixe relatórios por módulo e período. Conteúdo completo em breve.</p>
      </div>
    </div>
  );
}

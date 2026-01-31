import { ArrowLeft } from 'lucide-react';

interface MetasPanelProps {
  onBack: () => void;
}

export function MetasPanel({ onBack }: MetasPanelProps) {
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
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">Metas</h2>
        <p className="text-gray-600">Acompanhe o progresso das suas metas. Conteúdo completo em breve.</p>
      </div>
    </div>
  );
}

import { X, Hash, Building2, FileText, Tag, User, Search, Info } from 'lucide-react';
import { Button } from './Button';

interface SearchHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

const SEARCHABLE_FIELDS = [
  { icon: Hash, label: 'ID da Solicitação', description: 'Digite o UUID completo para busca exata', example: '550e8400-e29b-41d4-a716-446655440000' },
  { icon: Building2, label: 'Fornecedor', description: 'Nome do fornecedor', example: 'Fornecedor ABC' },
  { icon: Building2, label: 'CNPJ', description: 'Com ou sem formatação', example: '12.345.678/0001-90 ou 12345678000190' },
  { icon: FileText, label: 'Número do Documento', description: 'Número da nota fiscal ou documento', example: 'NF-12345' },
  { icon: FileText, label: 'Descrição', description: 'Descrição da solicitação', example: 'Pagamento de serviços' },
  { icon: Tag, label: 'Item', description: 'Nome do item', example: 'Material de escritório' },
  { icon: Tag, label: 'Categoria do Item', description: 'Categoria do item', example: 'Insumos' },
  { icon: User, label: 'Beneficiário', description: 'Nome do beneficiário do pagamento', example: 'João Silva' },
  { icon: Building2, label: 'Centro de Custo', description: 'Código ou nome do centro de custo', example: 'CC-001' },
];

export const SearchHelp = ({ isOpen, onClose }: SearchHelpProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-neutral-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Search className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-japhub-black">Ajuda sobre Busca</h2>
              <p className="text-sm text-japhub-gray-medium">Campos pesquisáveis e dicas de uso</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-japhub-gray-medium hover:text-japhub-black transition-colors"
            aria-label="Fechar ajuda"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Introdução */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-blue-900">
                  Busca Inteligente
                </p>
                <p className="text-sm text-blue-700">
                  A busca funciona em múltiplos campos simultaneamente. Digite qualquer termo e o sistema buscará em todos os campos relevantes.
                </p>
              </div>
            </div>
          </div>

          {/* Campos pesquisáveis */}
          <div>
            <h3 className="text-sm font-semibold text-japhub-black mb-3">Campos Pesquisáveis</h3>
            <div className="grid gap-3">
              {SEARCHABLE_FIELDS.map((field, index) => {
                const Icon = field.icon;
                return (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
                  >
                    <div className="p-1.5 bg-neutral-100 rounded-lg shrink-0">
                      <Icon className="h-4 w-4 text-japhub-gray-medium" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-japhub-black">{field.label}</p>
                      <p className="text-xs text-japhub-gray-medium mt-0.5">{field.description}</p>
                      {field.example && (
                        <p className="text-xs text-japhub-gray-dark mt-1 font-mono bg-neutral-50 px-2 py-1 rounded">
                          Ex: {field.example}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dicas */}
          <div>
            <h3 className="text-sm font-semibold text-japhub-black mb-3">Dicas de Uso</h3>
            <ul className="space-y-2 text-sm text-japhub-gray-dark">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 shrink-0">•</span>
                <span><strong>UUID completo:</strong> Digite o ID completo para busca exata</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 shrink-0">•</span>
                <span><strong>CNPJ:</strong> Aceita formatação (12.345.678/0001-90) ou apenas números (12345678000190)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 shrink-0">•</span>
                <span><strong>Busca parcial:</strong> Funciona em todos os campos de texto</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 shrink-0">•</span>
                <span><strong>Filtros combinados:</strong> A busca funciona junto com outros filtros (status, datas, valores)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 shrink-0">•</span>
                <span><strong>Atalho:</strong> Pressione Ctrl+K para focar no campo de busca</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-neutral-50 border-t border-neutral-200 px-6 py-4 flex justify-end">
          <Button onClick={onClose} variant="primary">
            Entendi
          </Button>
        </div>
      </div>
    </div>
  );
};

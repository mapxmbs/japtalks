import { Hash, Building2, FileText, Tag, User, Info } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { OverlayModal } from './OverlayModal';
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
  return (
    <OverlayModal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajuda sobre busca"
      description="Campos pesquisáveis e dicas de uso"
      size="lg"
      footer={
        <Button type="button" onClick={onClose} variant="primary">
          Entendi
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-blue-100 bg-blue-50/80 p-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" aria-hidden />
            <div className="space-y-1">
              <p className={clsx(DesignTokens.typography.label, 'text-blue-900')}>Busca inteligente</p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-blue-800')}>
                A busca funciona em múltiplos campos ao mesmo tempo. Digite qualquer termo e o sistema procura em todos os
                campos relevantes.
              </p>
            </div>
          </div>
        </div>

        <div>
          <h3 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-3')}>Campos pesquisáveis</h3>
          <div className="grid gap-3">
            {SEARCHABLE_FIELDS.map((field, index) => {
              const Icon = field.icon;
              return (
                <div
                  key={index}
                  className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-white p-3 transition-colors hover:bg-zinc-50/80"
                >
                  <div className="shrink-0 rounded-lg bg-zinc-100 p-1.5">
                    <Icon className="h-4 w-4 text-japhub-gray-medium" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={clsx(DesignTokens.typography.label, 'text-japhub-text')}>{field.label}</p>
                    <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{field.description}</p>
                    {field.example && (
                      <p className="mt-1 rounded-lg bg-zinc-50 px-2 py-1 font-sans tabular-nums text-xs text-japhub-text">
                        Ex.: {field.example}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-3')}>Dicas de uso</h3>
          <ul className={clsx(DesignTokens.typography.bodySmall, 'list-inside space-y-2 text-japhub-text')}>
            <li>
              <strong>UUID completo:</strong> use o ID completo para busca exata.
            </li>
            <li>
              <strong>CNPJ:</strong> aceita formatação ou só números.
            </li>
            <li>
              <strong>Busca parcial:</strong> funciona em campos de texto.
            </li>
            <li>
              <strong>Filtros combinados:</strong> a busca combina com status, datas e valores.
            </li>
            <li>
              <strong>Atalho:</strong> Ctrl+K foca o campo de busca.
            </li>
          </ul>
        </div>
      </div>
    </OverlayModal>
  );
};

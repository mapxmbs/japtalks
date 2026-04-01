import { useEffect, useState } from 'react';
import { X, CreditCard, Trash2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { subscriptionApi, Card, CreateCardInput, UpdateCardInput } from '../../services/subscriptionApi';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';

interface CardFormModalProps {
  card?: Card | null;
  onClose: () => void;
  onSaved: () => void;
}

export const CardFormModal = ({
  card,
  onClose,
  onSaved,
}: CardFormModalProps) => {
  const [name, setName] = useState('');
  const [lastDigits, setLastDigits] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (card) {
      setName(card.name);
      setLastDigits(card.lastDigits);
      setIsActive(card.isActive);
    }
  }, [card]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error('Nome do cartão é obrigatório');
      return;
    }

    if (!lastDigits || lastDigits.length !== 4 || !/^\d+$/.test(lastDigits)) {
      toast.error('Últimos 4 dígitos devem ser numéricos');
      return;
    }

    try {
      setIsSubmitting(true);

      if (card) {
        const data: UpdateCardInput = {
          name: name.trim(),
          isActive,
        };
        await subscriptionApi.updateCard(card.id, data);
        toast.success('Cartão atualizado com sucesso!');
      } else {
        const data: CreateCardInput = {
          name: name.trim(),
          lastDigits: lastDigits.trim(),
        };
        await subscriptionApi.createCard(data);
        toast.success('Cartão criado com sucesso!');
      }

      onSaved();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Erro ao salvar cartão.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!card) return;

    try {
      setIsDeleting(true);
      await subscriptionApi.deleteCard(card.id);
      toast.success('Cartão deletado com sucesso!');
      onSaved();
      onClose();
    } catch (error: any) {
      console.error(error);
      const errorMessage = error.response?.data?.message || 'Erro ao deletar cartão.';
      
      if (error.response?.status === 409) {
        // Erro de conflito - cartão tem assinaturas ativas
        toast.error(errorMessage, {
          duration: 5000,
        });
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <OverlayModal
      isOpen={true}
      onClose={onClose}
      title={card ? 'Editar Cartão' : 'Novo Cartão'}
      description="Cadastre ou edite as informações do cartão de crédito"
      size="md"
      footer={
        <>
          {card && !showDeleteConfirm && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isSubmitting || isDeleting}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Deletar Cartão
            </Button>
          )}
          {showDeleteConfirm ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                isLoading={isDeleting}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Confirmar Exclusão
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting || isDeleting}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="card-form"
                disabled={isSubmitting || isDeleting}
                isLoading={isSubmitting}
              >
                {card ? 'Atualizar' : 'Criar'}
              </Button>
            </>
          )}
        </>
      }
    >
      {showDeleteConfirm ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-red-900 mb-1">
                Confirmar Exclusão do Cartão
              </h3>
              <p className="text-sm text-red-700">
                Tem certeza que deseja deletar o cartão <strong>{card?.name}</strong> (**** {card?.lastDigits})?
              </p>
              <p className="text-sm text-red-600 mt-2">
                Atenção: esta ação não pode ser desfeita. Se o cartão tiver assinaturas ativas, a exclusão será bloqueada.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form id="card-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Nome do Cartão */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <CreditCard className="w-4 h-4 inline mr-1" />
              Nome do Cartão
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Nubank, Inter, Itaú"
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
              required
            />
          </div>

          {/* Últimos 4 Dígitos */}
          {!card && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">
                Últimos 4 Dígitos
              </label>
              <input
                type="text"
                value={lastDigits}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setLastDigits(value);
                }}
                placeholder="1234"
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
                required
                maxLength={4}
              />
              <p className="text-sm text-zinc-500 mt-1">
                Apenas os últimos 4 dígitos do cartão
              </p>
            </div>
          )}

          {/* Status (apenas para edição) */}
          {card && (
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                />
                <span className="text-sm font-medium text-zinc-700">Cartão Ativo</span>
              </label>
              <p className="text-sm text-zinc-500 mt-1">
                Cartões inativos não aparecem na lista de opções ao criar assinaturas
              </p>
            </div>
          )}

        </form>
      )}
    </OverlayModal>
  );
};

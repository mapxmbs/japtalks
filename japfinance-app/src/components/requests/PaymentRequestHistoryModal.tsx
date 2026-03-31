import { User, Clock, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PaymentRequest, StatusHistory } from '../../services/types';
import { OverlayModal } from '../ui/OverlayModal';
import { StatusBadge } from '../ui/StatusBadge';
import { getDisplayStatus } from '../../utils/status';
import { japFinanceApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';

interface PaymentRequestHistoryModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatRelativeDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'Agora mesmo';
  if (diffMinutes < 60) return `há ${diffMinutes} ${diffMinutes === 1 ? 'minuto' : 'minutos'}`;
  if (diffHours < 24) return `há ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
  if (diffDays < 7) return `há ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
  return formatDate(dateString);
};

export const PaymentRequestHistoryModal = ({
  request,
  isOpen,
  onClose,
}: PaymentRequestHistoryModalProps) => {
  const [fullRequest, setFullRequest] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && request) {
      // OTIMIZAÇÃO: Usar modo modal (mais leve) já que só precisamos do histórico
      const fetchFullRequest = async () => {
        try {
          setIsLoading(true);
          const full = await japFinanceApi.getRequest(request.id, 'modal');
          // Garantir que o statusHistory seja um array
          if (full && !Array.isArray(full.statusHistory)) {
            full.statusHistory = [];
          }
          setFullRequest(full);
        } catch (error: any) {
          console.error('Erro ao carregar histórico:', error);
          const errorMessage = error?.response?.data?.message || 'Não foi possível carregar o histórico.';
          toast.error(errorMessage);
          // Usar o request original como fallback
          setFullRequest(request);
        } finally {
          setIsLoading(false);
        }
      };

      fetchFullRequest();
    } else {
      setFullRequest(null);
    }
  }, [isOpen, request?.id]);

  if (!request) return null;

  // Ordenar histórico do mais recente para o mais antigo
  const history = [...(fullRequest?.statusHistory || request.statusHistory || [])].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Histórico da Solicitação">
      <div className="space-y-6">
        {/* Informações da solicitação */}
        <div className="rounded-xl border border-japhub-gray-light bg-white p-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-japhub-text mb-1">
                {request.expenseType || request.itemCategory || request.item || 'Solicitação'}
              </h3>
              <p className="text-sm text-japhub-gray-medium">
                ID: {request.id}
              </p>
            </div>
            <StatusBadge value={getDisplayStatus(request)} />
          </div>
        </div>

        {/* Histórico */}
        {isLoading ? (
          <div className="rounded-xl border border-japhub-gray-light bg-japhub-gray-light p-8 text-center">
            <Clock className="h-12 w-12 text-japhub-gray-medium mx-auto mb-3 animate-pulse" />
            <p className="text-sm text-japhub-gray-medium">
              Carregando histórico...
            </p>
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-xl border border-japhub-gray-light bg-japhub-gray-light p-8 text-center">
            <Clock className="h-12 w-12 text-japhub-gray-medium mx-auto mb-3" />
            <p className="text-sm font-medium text-japhub-gray-medium mb-1">
              Nenhum histórico disponível
            </p>
            <p className="text-xs text-japhub-gray-medium">
              Esta solicitação ainda não teve alterações de status registradas.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-info-600" />
              <h3 className="font-semibold text-japhub-text">
                Histórico de Alterações ({history.length})
              </h3>
            </div>

            <div className="space-y-3">
              {history.map((entry, index) => (
                <div
                  key={entry.id || index}
                  className="relative rounded-xl border border-japhub-gray-light bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  {/* Linha conectora (exceto no último item) */}
                  {index < history.length - 1 && (
                    <div className="absolute left-8 top-16 bottom-[-12px] w-0.5 bg-japhub-gray-light z-0" />
                  )}

                  <div className="flex items-start gap-4">
                    {/* Ícone de status */}
                    <div className="relative z-10 flex-shrink-0">
                      <div className="rounded-full bg-info-100 p-2">
                        <Clock className="h-4 w-4 text-info-600" />
                      </div>
                    </div>

                    {/* Conteúdo */}
                    <div className="flex-1 min-w-0">
                      {/* Mudança de status */}
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        {entry.fromStatus ? (
                          <>
                            <StatusBadge value={entry.fromStatus} />
                            <ArrowRight className="h-4 w-4 text-japhub-gray-medium" />
                            <StatusBadge value={entry.toStatus} />
                          </>
                        ) : (
                          <StatusBadge value={entry.toStatus} />
                        )}
                      </div>

                      {/* Notas */}
                      {entry.notes && (
                        <div className="mb-3 rounded-lg border border-japhub-gray-light bg-japhub-gray-light p-3">
                          <p className="text-sm text-japhub-text whitespace-pre-wrap">
                            {entry.notes}
                          </p>
                        </div>
                      )}

                      {/* Informações do usuário e data */}
                      <div className="flex items-center gap-3 text-xs text-japhub-gray-medium">
                        <div className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" />
                          <span className="font-medium">
                            {entry.user?.name || 'Sistema'}
                          </span>
                          {entry.user?.email && (
                            <span className="text-japhub-gray-medium">
                              ({entry.user.email})
                            </span>
                          )}
                        </div>
                        <span>•</span>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formatDate(entry.createdAt)}</span>
                          <span className="text-japhub-gray-medium">
                            ({formatRelativeDate(entry.createdAt)})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </OverlayModal>
  );
};


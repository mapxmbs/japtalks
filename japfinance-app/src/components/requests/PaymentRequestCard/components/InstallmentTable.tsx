import { memo } from 'react';
import { Check } from 'lucide-react';
import { formatCurrencyBRL } from '../../../../utils/transformers';

interface Installment {
  installmentNumber: number;
  dueDate: string | null;
  amount: number;
  paidAt: string | null;
  isDownPayment: boolean;
}

interface InstallmentTableProps {
  installments: Installment[];
}

export const InstallmentTable = memo(({ installments }: InstallmentTableProps) => {
  return (
    <div className="mt-2 rounded border border-japhub-gray-light bg-japhub-gray-light overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-japhub-gray-light border-b border-japhub-gray-light">
            <tr>
              <th className="px-2 py-1.5 text-left text-sm font-semibold text-japhub-gray-medium uppercase">
                Parcela
              </th>
              <th className="px-2 py-1.5 text-left text-sm font-semibold text-japhub-gray-medium uppercase">
                Valor
              </th>
              <th className="px-2 py-1.5 text-left text-sm font-semibold text-japhub-gray-medium uppercase">
                Vencimento
              </th>
              <th className="px-2 py-1.5 text-left text-sm font-semibold text-japhub-gray-medium uppercase">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-japhub-gray-light bg-white">
            {installments.map((inst, idx) => {
              const isPaid = !!inst.paidAt;
              const dueDate = inst.dueDate ? new Date(inst.dueDate) : null;
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const dueDateOnly = dueDate ? new Date(dueDate) : null;
              if (dueDateOnly) {
                dueDateOnly.setHours(0, 0, 0, 0);
              }
              const isOverdue = dueDateOnly && dueDateOnly < today && !isPaid;

              return (
                <tr
                  key={idx}
                  className={
                    isOverdue
                      ? 'bg-red-50/50'
                      : isPaid
                      ? 'bg-success-50/30'
                      : 'hover:bg-japhub-gray-light/50 transition-colors'
                  }
                >
                  <td className="px-2 py-1.5 text-sm font-medium text-japhub-text">
                    {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                  </td>
                  <td className="px-2 py-1.5 text-sm font-semibold text-japhub-text">
                    {formatCurrencyBRL(inst.amount)}
                  </td>
                  <td
                    className={`px-2 py-1.5 text-sm ${
                      isOverdue ? 'text-red-600 font-semibold' : 'text-japhub-text'
                    }`}
                  >
                    {dueDate ? dueDate.toLocaleDateString('pt-BR') : '—'}
                  </td>
                  <td className="px-2 py-1.5">
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-1.5 py-0.5 text-sm font-medium text-success-700">
                        <Check className="h-3 w-3" />
                        Paga
                      </span>
                    ) : isOverdue ? (
                      <span className="inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-sm font-medium text-red-700">
                        Vencida
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-warning-100 px-1.5 py-0.5 text-sm font-medium text-warning-700">
                        Pendente
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.installments.length === nextProps.installments.length;
});

InstallmentTable.displayName = 'InstallmentTable';







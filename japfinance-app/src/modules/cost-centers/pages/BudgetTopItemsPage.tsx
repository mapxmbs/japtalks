import { useCallback, useEffect, useState } from 'react';
import { Package, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

export const BudgetTopItemsPage = () => {
  const [items, setItems] = useState<BudgetTopItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [year] = useState(new Date().getFullYear());

  const fetch = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getTopItems({ year });
      setItems(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar o ranking.');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-md flex flex-wrap items-center gap-4">
        <Button variant="primary" size="sm" onClick={() => toast('Exportação quando backend estiver ativo.')}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Exportar
        </Button>
      </section>

      {isLoading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-md animate-pulse h-64" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Nenhum item no período"
          description="Ranking de itens (maior consumo e desvio vs. orçado) será preenchido com a integração ao backend."
        />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light border-b border-zinc-200">
                <tr>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Item
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Categoria
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Orçado acum.
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Realizado acum.
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Desvio R$
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Desvio %
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((row, i) => (
                  <tr key={i} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                    <td className="p-4 font-medium text-japhub-text">{row.itemNome}</td>
                    <td className="p-4 text-japhub-gray-medium">{row.categoria}</td>
                    <td className="p-4 text-right text-japhub-text">{formatCurrencyBRL(row.orcadoAcumulado)}</td>
                    <td className="p-4 text-right text-japhub-text">{formatCurrencyBRL(row.realizadoAcumulado)}</td>
                    <td className="p-4 text-right font-medium text-japhub-text">{formatCurrencyBRL(row.desvioR)}</td>
                    <td className="p-4 text-right text-japhub-gray-medium">{row.desvioPct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

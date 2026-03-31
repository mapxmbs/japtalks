import { useCallback, useEffect, useState } from 'react';
import { Package, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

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
    <div className="space-y-4">
      <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="sm" onClick={() => toast('Exportação quando backend estiver ativo.')}>
          <FileSpreadsheet className="h-4 w-4 mr-1.5" />
          Exportar
        </Button>
      </section>

      {isLoading ? (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden animate-pulse h-64" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Nenhum item no período"
          description="Ranking de itens (maior consumo e desvio vs. orçado) será preenchido com a integração ao backend."
        />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  {['Item', 'Categoria'].map((h) => (
                    <th key={h} className="text-left p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  {['Orçado acum.', 'Realizado acum.', 'Desvio R$', 'Desvio %'].map((h) => (
                    <th key={h} className="text-right p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((row, i) => (
                  <tr key={i} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                    <td className="p-3 font-medium text-japhub-gray-dark">{row.itemNome}</td>
                    <td className="p-3 text-japhub-gray-medium">{row.categoria}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.orcadoAcumulado)}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.realizadoAcumulado)}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.desvioR)}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-medium">{row.desvioPct.toFixed(1)}%</td>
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

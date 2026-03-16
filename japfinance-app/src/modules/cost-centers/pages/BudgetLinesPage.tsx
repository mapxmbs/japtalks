import { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, Table2, Filter } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetLineItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

export const BudgetLinesPage = () => {
  const [lines, setLines] = useState<BudgetLineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [year] = useState(new Date().getFullYear());
  const [month] = useState(new Date().getMonth() + 1);

  const fetchLines = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getLines({ year, month });
      setLines(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar as linhas.');
      setLines([]);
    } finally {
      setIsLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    fetchLines();
  }, [fetchLines]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-md flex flex-wrap items-center gap-4">
        <Button variant="secondary" size="sm">
          <Filter className="h-4 w-4 mr-2" />
          Filtros
        </Button>
        <Button variant="primary" size="sm" onClick={() => toast('Exportação disponível quando o backend estiver ativo.')}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Exportar Excel / PDF
        </Button>
      </section>

      {isLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-md">
          <div className="animate-pulse h-64 bg-japhub-gray-light" />
        </div>
      ) : lines.length === 0 ? (
        <EmptyState
          icon={Table2}
          title="Nenhuma linha de orçamento"
          description="Importe a planilha de orçamento ou aguarde o backend popular os dados. Filtros por categoria e status (dentro / atenção / estourado) estarão disponíveis."
        />
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light border-b border-gray-200">
                <tr>
                  <th className="text-left p-4 font-semibold text-japhub-text">Item</th>
                  <th className="text-left p-4 font-semibold text-japhub-text">Código CC</th>
                  <th className="text-left p-4 font-semibold text-japhub-text">Categoria</th>
                  <th className="text-right p-4 font-semibold text-japhub-text">Orçado acum.</th>
                  <th className="text-right p-4 font-semibold text-japhub-text">Realizado acum.</th>
                  <th className="text-right p-4 font-semibold text-japhub-text">Saldo</th>
                  <th className="text-right p-4 font-semibold text-japhub-text">%</th>
                  <th className="text-center p-4 font-semibold text-japhub-text">Status</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((row, i) => (
                  <tr key={row.itemNome + i} className="border-b border-gray-100 hover:bg-gray-50/50">
                    <td className="p-4 text-japhub-text">{row.itemNome}</td>
                    <td className="p-4 text-japhub-gray-medium">{row.codigoCentroCusto}</td>
                    <td className="p-4 text-japhub-gray-medium">{row.categoria}</td>
                    <td className="p-4 text-right font-medium text-japhub-text">{formatCurrencyBRL(row.orcadoAcumulado)}</td>
                    <td className="p-4 text-right font-medium text-japhub-text">{formatCurrencyBRL(row.realizadoAcumulado)}</td>
                    <td className="p-4 text-right font-medium text-japhub-text">{formatCurrencyBRL(row.saldo)}</td>
                    <td className="p-4 text-right text-japhub-gray-medium">{row.pctConsumido.toFixed(1)}%</td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        row.status === 'estouro' ? 'bg-red-100 text-red-800' :
                        row.status === 'atencao' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-japhub-text'
                      }`}>
                        {row.status === 'estouro' ? 'Estourado' : row.status === 'atencao' ? 'Atenção' : 'OK'}
                      </span>
                    </td>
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

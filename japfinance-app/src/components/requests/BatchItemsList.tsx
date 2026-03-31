import { useState, useEffect, useRef } from 'react';
import { X, Plus } from 'lucide-react';
import { Autocomplete } from '../../components/ui/Autocomplete';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { Button } from '../../components/ui/Button';
import { AlertCircle } from 'lucide-react';

interface BatchItem {
  id: string;
  item: string;
  itemId?: string;
  itemCode?: string;
  itemCategory?: string;
  amount: number;
}

interface BatchItemsListProps {
  items: BatchItem[];
  onChange: (items: BatchItem[]) => void;
  expenseItems: Array<{ id: string; item: string; code: string; category: string; company: string }>;
  onSearchItems: (search: string) => void;
  isLoadingItems: boolean;
  errors?: {
    items?: string;
    [key: string]: string | undefined;
  };
}

export const BatchItemsList = ({
  items,
  onChange,
  expenseItems,
  onSearchItems,
  isLoadingItems,
  errors,
}: BatchItemsListProps) => {
  const tableRef = useRef<HTMLDivElement>(null);

  const addItem = () => {
    const newItem: BatchItem = {
      id: `temp-${Date.now()}-${Math.random()}`,
      item: '',
      amount: 0,
    };
    onChange([...items, newItem]);
    // Scroll para o novo item após um pequeno delay
    setTimeout(() => {
      const lastRow = tableRef.current?.querySelector('tbody tr:last-child');
      lastRow?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  const updateItem = (id: string, updates: Partial<BatchItem>) => {
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  useEffect(() => {
    // Calcular total sempre que items mudarem
    const total = calculateTotal();
    // O total será atualizado no componente pai através do onChange
  }, [items]);

  const total = calculateTotal();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-semibold">
          Itens em Lote *
          {items.length > 0 && (
            <span className="text-sm text-japhub-gray-medium bg-japhub-gray-light px-2 py-1 rounded-full">
              {items.length} {items.length === 1 ? 'item' : 'itens'}
            </span>
          )}
        </label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addItem}
          className="flex items-center gap-1"
        >
          <Plus className="h-4 w-4" />
          Adicionar Item
        </Button>
      </div>

      {items.length === 0 && (
        <div className="rounded-xl border border-dashed border-japhub-gray-medium/30 bg-japhub-gray-light p-6 text-center">
          <p className="text-sm text-japhub-gray-medium mb-3">
            Nenhum item adicionado. Clique em "Adicionar Item" para começar.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addItem}
          >
            <Plus className="h-4 w-4 mr-1" />
            Adicionar Primeiro Item
          </Button>
        </div>
      )}

      {/* Tabela compacta */}
      {items.length > 0 && (
        <div 
          ref={tableRef}
          className="border border-japhub-gray-light rounded-lg overflow-hidden bg-white shadow-sm"
        >
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full border-collapse">
              <thead className="bg-japhub-gray-light sticky top-0 z-10 border-b-2 border-japhub-gray-light">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wider">
                    Item
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wider w-44">
                    Valor
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-japhub-gray-dark uppercase tracking-wider w-20">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-japhub-gray-light bg-white">
                {items.map((item, index) => (
                  <tr
                    key={item.id}
                    className="hover:bg-japhub-gray-light transition-colors"
                  >
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-6">
                          <span className="text-sm font-semibold text-japhub-gray-medium/70">
                            {index + 1}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <Autocomplete
                            options={expenseItems.map((expItem) => ({
                              ...expItem,
                              id: expItem.id,
                              label: `${expItem.code} - ${expItem.item} (${expItem.category})`,
                              value: expItem.item,
                            }))}
                            value={item.item || ''}
                            onChange={(value) => {
                              updateItem(item.id, { item: value });
                              onSearchItems(value);
                            }}
                            onFocus={() => {
                              if (expenseItems.length === 0) {
                                onSearchItems('');
                              }
                            }}
                            onSelect={(option) => {
                              if (option) {
                                updateItem(item.id, {
                                  item: option.item,
                                  itemId: option.id,
                                  itemCode: option.code,
                                  itemCategory: option.category,
                                });
                              } else {
                                updateItem(item.id, {
                                  item: '',
                                  itemId: undefined,
                                  itemCode: undefined,
                                  itemCategory: undefined,
                                });
                              }
                            }}
                            placeholder="Digite para buscar ou escreva livremente"
                            loading={isLoadingItems}
                            displayValue={(option) => option.item}
                            required
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <CurrencyInput
                        value={item.amount || 0}
                        onChange={(value) => updateItem(item.id, { amount: value })}
                        placeholder="0,00"
                        required
                      />
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-2 text-japhub-gray-medium/70 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
                          title="Remover item"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Total fixo no rodapé */}
      {items.length > 0 && (
        <div className="rounded-lg border border-info-300 bg-gradient-to-r from-info-50 to-info-100 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-info-900">
                Total dos Itens
              </span>
              <span className="text-sm font-medium text-info-700 bg-white px-2.5 py-1 rounded-full border border-info-200">
                {items.length} {items.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-medium text-info-700">R$</span>
              <span className="text-2xl font-bold text-info-900">
                {total.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>
      )}

      {errors?.items && (
        <div className="flex items-center gap-2 text-sm text-error-500">
          <AlertCircle className="h-4 w-4" />
          <span>{errors.items}</span>
        </div>
      )}
    </div>
  );
};


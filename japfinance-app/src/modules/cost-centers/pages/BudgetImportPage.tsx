import { useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { japBudgetApi } from '../../../services/japBudgetApi';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

export const BudgetImportPage = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<{ processed: number; rejected: number; errors?: Array<{ row: number; message: string }> } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setFile(f ?? null);
    setResult(null);
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error('Selecione um arquivo Excel.');
      return;
    }
    try {
      setIsUploading(true);
      setResult(null);
      const res = await japBudgetApi.importExcel(file);
      setResult({ processed: res.processed, rejected: res.rejected, errors: res.errors });
      if (res.success && res.rejected === 0) {
        toast.success(`Importação concluída: ${res.processed} linhas processadas.`);
      } else if (res.rejected > 0) {
        toast.error(`${res.processed} processadas, ${res.rejected} rejeitadas. Verifique o relatório.`);
      } else {
        toast.error('Erro na importação. Verifique o formato da planilha.');
      }
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) {
        toast('Rota de importação ainda não implementada no backend. Use o manual do backend.');
        setResult({ processed: 0, rejected: 0 });
      } else {
        console.error(e);
        toast.error(e?.response?.data?.message || 'Erro ao importar.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
        <h3
          className={clsx(
            DesignTokens.typography.sectionTitle,
            '!text-japhub-text',
            'mb-2 flex items-center gap-2',
          )}
        >
          <FileSpreadsheet className="h-5 w-5 text-japhub-gray-medium" />
          Formato esperado
        </h3>
        <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'mb-4')}>
          Colunas: <strong>Item</strong> · <strong>Código CC</strong> · <strong>Categoria</strong> · <strong>Janeiro</strong> a <strong>Dezembro</strong> (valores numéricos). O código do centro de custo deve existir na base do JAPFinance.
        </p>

        <div className="rounded-xl border border-zinc-200 bg-japhub-gray-light p-4 mb-6">
          <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-text')}>
            <strong>Regras:</strong> Código CC validado contra a base; itens inválidos rejeitados e listados no relatório; reimportação substitui valores do período (histórico versionado).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <label className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm cursor-pointer hover:bg-zinc-50">
            <Upload className="h-5 w-5 text-japhub-gray-medium" />
            <span className={clsx(DesignTokens.typography.label, '!text-japhub-text')}>Escolher arquivo</span>
            <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="sr-only" />
          </label>
          {file && (
            <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'self-center')}>
              {file.name}
            </span>
          )}
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={!file || isUploading}
            isLoading={isUploading}
          >
            {isUploading ? 'Enviando...' : 'Importar'}
          </Button>
        </div>
      </div>

      {result && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
          <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text', 'mb-2')}>
            Resultado da importação
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
            Processadas: <strong>{result.processed}</strong> · Rejeitadas: <strong>{result.rejected}</strong>
          </p>
          {result.errors && result.errors.length > 0 && (
            <ul className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'mt-4 space-y-1')}>
              {result.errors.slice(0, 20).map((err, i) => (
                <li key={i} className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  Linha {err.row}: {err.message}
                </li>
              ))}
              {result.errors.length > 20 && (
                <li className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                  … e mais {result.errors.length - 20} erros.
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

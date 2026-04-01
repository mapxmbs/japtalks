import { useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { Button } from '../../../components/ui/Button';
import { japBudgetApi } from '../../../services/japBudgetApi';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';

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
    <JappayPageScaffold
      toolbar={<PageToolbar />}
    >
      <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
        <h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-japhub-gray-dark">
          <FileSpreadsheet className="h-4 w-4 text-japhub-gray-medium" />
          Formato esperado
        </h3>
        <p className="mb-3 text-sm text-japhub-gray-medium">
          Colunas: <strong>Item</strong> · <strong>Código CC</strong> · <strong>Categoria</strong> · <strong>Janeiro</strong> a <strong>Dezembro</strong> (valores numéricos). O código do centro de custo deve existir na base do JAPFinance.
        </p>

        <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light/40 p-3 mb-4">
          <p className="text-sm text-japhub-gray-dark">
            <strong>Regras:</strong> Código CC validado contra a base; itens inválidos rejeitados e listados no relatório; reimportação substitui valores do período (histórico versionado).
          </p>
        </div>

        <div className="flex min-w-0 flex-col sm:flex-row gap-3 items-start">
          <label className="flex items-center gap-2 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 py-2 cursor-pointer hover:bg-japhub-gray-light/30 transition-colors">
            <Upload className="h-4 w-4 text-japhub-gray-medium" />
            <span className="text-sm font-medium text-japhub-gray-dark">Escolher arquivo</span>
            <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="sr-only" />
          </label>
          {file && (
            <span className="self-center min-w-0 max-w-[20rem] truncate text-sm text-japhub-gray-medium">{file.name}</span>
          )}
          <Button variant="primary" onClick={handleSubmit} disabled={!file || isUploading} isLoading={isUploading}>
            {isUploading ? 'Enviando...' : 'Importar'}
          </Button>
        </div>
      </div>

      {result && (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-1.5 text-sm font-semibold text-japhub-gray-dark">Resultado da importação</h3>
          <p className="text-sm text-japhub-gray-medium">
            Processadas: <strong>{result.processed}</strong> · Rejeitadas: <strong>{result.rejected}</strong>
          </p>
          {result.errors && result.errors.length > 0 && (
            <ul className="mt-3 space-y-1">
              {result.errors.slice(0, 20).map((err, i) => (
                <li key={i} className="flex min-w-0 items-center gap-1.5 text-sm text-japhub-gray-medium">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                  <span className="min-w-0 break-words">
                    Linha {err.row}: {err.message}
                  </span>
                </li>
              ))}
              {result.errors.length > 20 && (
                <li className="text-sm text-japhub-gray-medium">… e mais {result.errors.length - 20} erros.</li>
              )}
            </ul>
          )}
        </div>
      )}
    </JappayPageScaffold>
  );
};

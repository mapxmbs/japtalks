import React, { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, CheckCircle, XCircle, AlertCircle, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { apiUrl, getToken } from '@japhub/shared';

export type ImportType = 'vehicles' | 'fuel' | 'maintenances' | 'fleet';

interface ParsedRow {
  rowIndex: number;
  fields: Record<string, string | number | null>;
  warnings: string[];
  willSkip?: boolean;
  skipReason?: string;
}

interface ImportResult {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; reason: string }>;
  preview?: ParsedRow[];
  _vehiclesImported?: number;
  _isFleet?: boolean;
}

interface FleetApiResult {
  vehiclesImported: number;
  vehiclesSkipped: number;
  maintenancesImported: number;
  vehiclesOnly?: boolean;
  errors: Array<{ sheet: string; row: number; reason: string }>;
  preview?: Array<{ sheet: string; plate: string; brand: string; model: string; maintenanceCount: number }>;
}

interface ImportWizardProps {
  type: ImportType;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const TYPE_LABELS: Record<ImportType, string> = {
  vehicles: 'Veículos',
  fuel: 'Abastecimentos',
  maintenances: 'Manutenções',
  fleet: 'Frota (veículos + manutenções)',
};

const TYPE_COLUMNS: Record<ImportType, string[]> = {
  vehicles: ['Placa', 'Marca', 'Modelo', 'Ano', 'Cor'],
  fuel: ['Placa', 'Data', 'Litros', 'Valor', 'Posto'],
  maintenances: ['Placa', 'Tipo', 'Data', 'Valor', 'Fornecedor'],
  fleet: ['Placa', 'Modelo', 'Data', 'Fornecedor', 'Tipo', 'Valor'],
};

async function callImportApi(
  type: ImportType,
  file: File,
  dryRun: boolean
): Promise<ImportResult> {
  const form = new FormData();
  form.append('file', file);
  const token = getToken();
  const url = apiUrl.build(`/api/vehicle-import/${type}${dryRun ? '?dryRun=true' : ''}`);
  const res = await fetch(url, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Erro ao processar planilha');
  }
  if (type === 'fleet' || json.detectedFormat === 'fleet') {
    const fleet = json.data as FleetApiResult;
    if (fleet.vehiclesOnly) {
      // Vehicles-only fleet import: show vehicles as the main count
      return {
        imported: fleet.vehiclesImported,
        skipped: fleet.vehiclesSkipped,
        _vehiclesImported: 0,
        _isFleet: false,
        errors: fleet.errors.map((e) => ({ row: e.row, reason: `[${e.sheet}] ${e.reason}` })),
        preview: fleet.preview?.map((p, i) => ({
          rowIndex: i + 1,
          fields: { placa: p.plate, marca: p.brand, modelo: p.model },
          warnings: [],
        })),
      };
    }
    return {
      imported: fleet.maintenancesImported,
      skipped: fleet.vehiclesSkipped,
      _vehiclesImported: fleet.vehiclesImported,
      _isFleet: true,
      errors: fleet.errors.map((e) => ({ row: e.row, reason: `[${e.sheet}] ${e.reason}` })),
      preview: fleet.preview?.map((p, i) => ({
        rowIndex: i + 1,
        fields: { aba: p.sheet, placa: p.plate, marca: p.brand, modelo: p.model, 'manut.': p.maintenanceCount },
        warnings: [],
      })),
    };
  }
  return json.data as ImportResult;
}

export const ImportWizard: React.FC<ImportWizardProps> = ({
  type,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'upload' | 'preview' | 'done'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const label = TYPE_LABELS[type];
  const columns = TYPE_COLUMNS[type];

  const handleClose = () => {
    setStep('upload');
    setFile(null);
    setPreview(null);
    setResult(null);
    onClose();
  };

  const handleFileSelect = async (f: File) => {
    if (!f.name.endsWith('.xlsx') && !f.name.endsWith('.xls')) {
      toast.error('Apenas arquivos Excel (.xlsx, .xls) são aceitos');
      return;
    }
    setFile(f);
    setLoading(true);
    try {
      const res = await callImportApi(type, f, true);
      setPreview(res);
      setStep('preview');
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao processar arquivo');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const res = await callImportApi(type, file, false);
      setResult(res);
      setStep('done');
      if (res.imported > 0) onSuccess();
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao importar');
    } finally {
      setLoading(false);
    }
  };

  const isFleet = type === 'fleet' || preview?._isFleet === true || result?._isFleet === true;
  const previewRows = preview?.preview?.slice(0, isFleet ? 50 : 200) ?? [];
  const previewCols = isFleet ? ['Aba', 'Placa', 'Marca', 'Modelo', 'Manut.'] : columns;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`Importar ${isFleet && type !== 'fleet' ? 'Frota (veículos + manutenções)' : label} via Planilha`}
      size="lg"
    >
      <div className="space-y-5">
        {/* Step indicator */}
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          {['upload', 'preview', 'done'].map((s, i) => (
            <React.Fragment key={s}>
              <span
                className={`font-medium ${
                  step === s
                    ? 'text-gray-900'
                    : ['upload', 'preview', 'done'].indexOf(step) > i
                    ? 'text-green-600'
                    : 'text-neutral-400'
                }`}
              >
                {i + 1}. {s === 'upload' ? 'Upload' : s === 'preview' ? 'Preview' : 'Resultado'}
              </span>
              {i < 2 && <span>→</span>}
            </React.Fragment>
          ))}
        </div>

        {/* Step 1: Upload */}
        {step === 'upload' && (
          <div>
            <p className="text-sm text-neutral-500 mb-4">
              Envie uma planilha Excel com os dados de <strong>{label}</strong>. Colunas esperadas:{' '}
              {columns.join(', ')}.
            </p>
            <div
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-colors ${
                dragging
                  ? 'border-blue-400 bg-blue-50'
                  : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
              }`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files[0];
                if (f) handleFileSelect(f);
              }}
            >
              {loading ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="h-8 w-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                  <p className="text-sm text-neutral-500">Processando planilha...</p>
                </div>
              ) : (
                <>
                  <FileSpreadsheet className="h-10 w-10 text-neutral-300" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-neutral-700">
                      Arraste o arquivo ou clique para selecionar
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">.xlsx ou .xls — até 20 MB</p>
                  </div>
                  <Button variant="outline" size="sm" type="button">
                    <Upload className="h-4 w-4 mr-1.5" />
                    Selecionar arquivo
                  </Button>
                </>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
                e.target.value = '';
              }}
            />
          </div>
        )}

        {/* Step 2: Preview */}
        {step === 'preview' && preview && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-1.5 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
                <CheckCircle className="h-4 w-4" />
                {isFleet ? (
                  <span><strong>{preview.imported}</strong> manutenções / <strong>{preview._vehiclesImported ?? 0}</strong> veículos</span>
                ) : (
                  <span><strong>{preview.imported}</strong> para importar</span>
                )}
              </div>
              {preview.skipped > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                  <AlertCircle className="h-4 w-4" />
                  <span><strong>{preview.skipped}</strong> veículo(s) já existentes (manutenções serão adicionadas)</span>
                </div>
              )}
              {preview.errors.length > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">
                  <XCircle className="h-4 w-4" />
                  <span><strong>{preview.errors.length}</strong> com erro</span>
                </div>
              )}
            </div>

            {/* Preview table */}
            {previewRows.length > 0 && (
              <div className="overflow-auto max-h-52 rounded-lg border border-neutral-200">
                <table className="w-full text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 sticky top-0">
                    <tr>
                      <th className="px-2 py-2 text-left text-neutral-500 font-medium">Linha</th>
                      {previewCols.map((c) => (
                        <th key={c} className="px-2 py-2 text-left text-neutral-500 font-medium">{c}</th>
                      ))}
                      <th className="px-2 py-2 text-left text-neutral-500 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {previewRows.map((row) => (
                      <tr key={row.rowIndex} className={row.willSkip ? 'bg-amber-50/50' : ''}>
                        <td className="px-2 py-1.5 text-neutral-400">{row.rowIndex}</td>
                        {previewCols.map((c) => {
                          const key = c.toLowerCase();
                          const val = row.fields[key] ?? row.fields[Object.keys(row.fields).find((k) => k.includes(key.split(' ')[0]!)) ?? ''];
                          return (
                            <td key={c} className="px-2 py-1.5 text-neutral-700 truncate max-w-[120px]">
                              {val != null ? String(val) : '—'}
                            </td>
                          );
                        })}
                        <td className="px-2 py-1.5">
                          {row.willSkip ? (
                            <span className="text-amber-600">{row.skipReason ?? 'Ignorar'}</span>
                          ) : (
                            <span className="text-green-600">Importar</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Errors list */}
            {preview.errors.length > 0 && (
              <div className="rounded-lg border border-red-100 bg-red-50 p-3 max-h-28 overflow-y-auto space-y-1">
                {preview.errors.slice(0, 5).map((e, i) => (
                  <p key={i} className="text-xs text-red-700">
                    Linha {e.row}: {e.reason}
                  </p>
                ))}
                {preview.errors.length > 5 && (
                  <p className="text-xs text-red-500">... e mais {preview.errors.length - 5} erros</p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
              <Button variant="outline" type="button" onClick={() => { setStep('upload'); setFile(null); setPreview(null); }}>
                Voltar
              </Button>
              <Button
                variant="primary"
                type="button"
                onClick={handleConfirm}
                disabled={loading || preview.imported === 0}
              >
                {loading ? 'Importando...' : isFleet
                  ? `Confirmar e importar ${preview.imported} manutenção(ões) / ${preview._vehiclesImported ?? 0} veículo(s)`
                  : `Confirmar e importar ${preview.imported} registro(s)`}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Done */}
        {step === 'done' && result && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3 py-4">
              {result.imported > 0 ? (
                <CheckCircle className="h-12 w-12 text-green-500" />
              ) : (
                <XCircle className="h-12 w-12 text-neutral-300" />
              )}
              <div className="text-center">
                <p className="text-lg font-semibold text-neutral-900">
                  {result.imported > 0
                    ? isFleet
                      ? `${result.imported} manutenção(ões) importada(s)!`
                      : `${result.imported} registro(s) importado(s)!`
                    : 'Nenhum registro importado'}
                </p>
                <p className="text-sm text-neutral-500 mt-1">
                  {isFleet && result._vehiclesImported != null && `${result._vehiclesImported} veículo(s) criado(s). `}
                  {result.skipped > 0 && `${result.skipped} veículo(s) já existiam. `}
                  {result.errors.length > 0 && `${result.errors.length} com erro.`}
                </p>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="rounded-lg border border-red-100 bg-red-50 p-3 max-h-28 overflow-y-auto space-y-1">
                {result.errors.slice(0, 5).map((e, i) => (
                  <p key={i} className="text-xs text-red-700">
                    Linha {e.row}: {e.reason}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
              <Button variant="outline" type="button" onClick={() => { setStep('upload'); setFile(null); setPreview(null); setResult(null); }}>
                Importar outro arquivo
              </Button>
              <Button variant="primary" type="button" onClick={handleClose}>
                Concluir
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

import React, { useRef, useState } from 'react';
import { FileText, Upload, CheckCircle, AlertCircle, X, Loader2, ChevronDown, Paperclip } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { vehicleApi } from '../../services/vehicleApi';
import type { Vehicle, ExtractedMaintenanceData, ExtractedInvoiceItem } from '../../types/vehicle';

interface InvoiceImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  vehicles: Vehicle[];
}

type Step = 'upload' | 'extracting' | 'review' | 'done';

const TYPE_LABELS: Record<string, string> = {
  PREVENTIVE: 'Preventiva',
  CORRECTIVE: 'Corretiva',
  INSPECTION: 'Inspeção',
  OTHER: 'Outra',
};

export const InvoiceImportModal: React.FC<InvoiceImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  vehicles,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [extracted, setExtracted] = useState<ExtractedMaintenanceData | null>(null);
  const [saving, setSaving] = useState(false);

  // Review form state
  const [form, setForm] = useState({
    maintenanceType: 'OTHER' as string,
    completedDate: '',
    serviceProvider: '',
    serviceProviderCnpj: '',
    totalCost: '',
    laborCost: '',
    description: '',
  });
  const [items, setItems] = useState<ExtractedInvoiceItem[]>([]);

  const resetAndClose = () => {
    setStep('upload');
    setFile(null);
    setSelectedVehicleId('');
    setExtracted(null);
    setSaving(false);
    setItems([]);
    setForm({ maintenanceType: 'OTHER', completedDate: '', serviceProvider: '', serviceProviderCnpj: '', totalCost: '', laborCost: '', description: '' });
    onClose();
  };

  const fillForm = (data: ExtractedMaintenanceData) => {
    setForm({
      maintenanceType: data.maintenanceType ?? 'OTHER',
      completedDate: data.completedDate ?? '',
      serviceProvider: data.serviceProvider ?? '',
      serviceProviderCnpj: data.serviceProviderCnpj ?? '',
      totalCost: data.totalCost != null ? String(data.totalCost) : '',
      laborCost: data.laborCost != null ? String(data.laborCost) : '',
      description: data.description ?? '',
    });
    setItems(data.items ?? []);
  };

  const handleFileSelect = async (f: File) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowed.includes(f.type) && !f.name.match(/\.(pdf|jpg|jpeg|png|webp)$/i)) {
      toast.error('Apenas PDF ou imagens (JPG, PNG, WebP)');
      return;
    }
    if (!selectedVehicleId) {
      toast.error('Selecione o veículo antes de enviar a nota');
      return;
    }
    setFile(f);
    setStep('extracting');
    try {
      const data = await vehicleApi.extractMaintenanceFromInvoice(f);
      setExtracted(data);
      fillForm(data);
      setStep('review');
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao processar nota fiscal');
      setStep('upload');
      setFile(null);
    }
  };

  const handleConfirm = async () => {
    if (!selectedVehicleId || !file) return;
    setSaving(true);
    try {
      const totalCostNum = parseFloat(form.totalCost.replace(',', '.'));
      if (isNaN(totalCostNum) || totalCostNum <= 0) {
        toast.error('Informe o valor total da manutenção');
        setSaving(false);
        return;
      }

      const typeMap: Record<string, 'preventive' | 'corrective' | 'inspection' | 'other'> = {
        PREVENTIVE: 'preventive',
        CORRECTIVE: 'corrective',
        INSPECTION: 'inspection',
        OTHER: 'other',
      };
      // totalCost in DB = labor only; parts are stored separately.
      // Grand total = labor + parts. So labor = totalCost - partsSum.
      const partsSum = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
      const laborCost = Math.max(0, totalCostNum - partsSum);
      const maintenance = await vehicleApi.createMaintenance({
        vehicleId: selectedVehicleId,
        type: typeMap[form.maintenanceType] ?? 'other',
        date: form.completedDate || new Date().toISOString().slice(0, 10),
        mileage: 0,
        serviceProvider: form.serviceProvider,
        totalCost: laborCost,
        description: form.description,
        parts: items.map((it) => ({ name: it.name, quantity: it.quantity, unitPrice: it.unitPrice, totalPrice: it.unitPrice * it.quantity })),
      });

      // Attach the invoice file
      try {
        await vehicleApi.uploadMaintenanceFile(maintenance.id, file);
      } catch {
        toast('Manutenção criada, mas houve erro ao anexar o PDF.', { icon: '⚠️' });
      }

      setStep('done');
      onSuccess();
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao criar manutenção');
    } finally {
      setSaving(false);
    }
  };

  const updateItem = (idx: number, field: keyof ExtractedInvoiceItem, value: string | number) => {
    setItems((prev) => prev.map((it, i) => i === idx ? { ...it, [field]: value } : it));
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const addItem = () => {
    setItems((prev) => [...prev, { name: '', quantity: 1, unitPrice: 0, itemType: 'service' }]);
  };

  return (
    <Modal isOpen={isOpen} onClose={resetAndClose} title="Importar por Nota Fiscal" size="lg">
      <div className="space-y-5">
        {/* Step indicator */}
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          {(['upload', 'review', 'done'] as const).map((s, i) => (
            <React.Fragment key={s}>
              <span className={`font-medium ${
                step === s || (step === 'extracting' && s === 'upload')
                  ? 'text-gray-900'
                  : ['upload', 'extracting', 'review', 'done'].indexOf(step) > ['upload', 'review', 'done'].indexOf(s)
                  ? 'text-green-600'
                  : 'text-neutral-400'
              }`}>
                {i + 1}. {s === 'upload' ? 'Upload' : s === 'review' ? 'Revisão' : 'Concluído'}
              </span>
              {i < 2 && <span>→</span>}
            </React.Fragment>
          ))}
        </div>

        {/* Step 1: Upload */}
        {(step === 'upload' || step === 'extracting') && (
          <div className="space-y-4">
            {/* Vehicle select */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Veículo *</label>
              <div className="relative">
                <select
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark outline-none appearance-none pr-8"
                >
                  <option value="">Selecione o veículo...</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plate} — {v.brand} {v.model}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
              </div>
            </div>

            {/* Drop zone */}
            <div
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 transition-colors ${
                step === 'extracting'
                  ? 'border-blue-300 bg-blue-50/50'
                  : dragging
                  ? 'border-blue-400 bg-blue-50'
                  : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 cursor-pointer'
              }`}
              onClick={() => step === 'upload' && fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); if (step === 'upload') setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files[0];
                if (f && step === 'upload') handleFileSelect(f);
              }}
            >
              {step === 'extracting' ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-neutral-700">Extraindo dados da nota fiscal...</p>
                    <p className="text-xs text-neutral-400 mt-1">Isso pode levar alguns segundos</p>
                  </div>
                </div>
              ) : (
                <>
                  <FileText className="h-10 w-10 text-neutral-300" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-neutral-700">
                      Arraste a nota fiscal ou clique para selecionar
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">PDF, JPG, PNG, WebP — até 20 MB</p>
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
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
                e.target.value = '';
              }}
            />
          </div>
        )}

        {/* Step 2: Review */}
        {step === 'review' && extracted !== null && (
          <div className="space-y-4">
            {Object.keys(extracted).length > 0 && (
              <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
                <CheckCircle className="h-4 w-4 shrink-0" />
                <span>Dados extraídos automaticamente. Revise e complete as informações.</span>
              </div>
            )}
            {Object.keys(extracted).length === 0 && (
              <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Não foi possível extrair dados automaticamente. Preencha manualmente.</span>
              </div>
            )}

            {file && (
              <div className="flex items-center gap-2 text-sm text-neutral-600 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2">
                <Paperclip className="h-4 w-4 shrink-0 text-neutral-400" />
                <span className="truncate flex-1 text-xs">{file.name}</span>
                <span className="text-xs text-green-600 font-medium shrink-0">será anexada</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {/* Maintenance type */}
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Tipo *</label>
                <select
                  value={form.maintenanceType}
                  onChange={(e) => setForm((f) => ({ ...f, maintenanceType: e.target.value }))}
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                >
                  {Object.entries(TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Data do serviço *</label>
                <input
                  type="date"
                  value={form.completedDate}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setForm((f) => ({ ...f, completedDate: e.target.value }))}
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>

              {/* Provider */}
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Fornecedor</label>
                <input
                  type="text"
                  value={form.serviceProvider}
                  onChange={(e) => setForm((f) => ({ ...f, serviceProvider: e.target.value }))}
                  placeholder="Nome da oficina/empresa"
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>

              {/* CNPJ */}
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">CNPJ</label>
                <input
                  type="text"
                  value={form.serviceProviderCnpj}
                  onChange={(e) => setForm((f) => ({ ...f, serviceProviderCnpj: e.target.value }))}
                  placeholder="XX.XXX.XXX/XXXX-XX"
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>

              {/* Total cost */}
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Valor total (R$) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.totalCost}
                  onChange={(e) => setForm((f) => ({ ...f, totalCost: e.target.value }))}
                  placeholder="0.00"
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>

              {/* Labor cost */}
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Mão de obra (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.laborCost}
                  onChange={(e) => setForm((f) => ({ ...f, laborCost: e.target.value }))}
                  placeholder="0.00"
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>

              {/* Description */}
              <div className="col-span-2">
                <label className="block text-xs font-medium text-neutral-600 mb-1">Descrição</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2}
                  placeholder="Descrição do serviço realizado"
                  className="w-full border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 bg-white outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark resize-none"
                />
              </div>
            </div>

            {/* Items table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-neutral-600">Itens / Peças</label>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  + Adicionar item
                </button>
              </div>
              {items.length > 0 && (
                <div className="rounded-lg border border-neutral-200 overflow-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-neutral-50 border-b border-neutral-200">
                      <tr>
                        <th className="px-2 py-1.5 text-left text-neutral-500 font-medium">Descrição</th>
                        <th className="px-2 py-1.5 text-left text-neutral-500 font-medium w-16">Tipo</th>
                        <th className="px-2 py-1.5 text-right text-neutral-500 font-medium w-14">Qtd</th>
                        <th className="px-2 py-1.5 text-right text-neutral-500 font-medium w-20">Valor unit.</th>
                        <th className="px-2 py-1.5 w-8" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="px-2 py-1">
                            <input
                              type="text"
                              value={it.name}
                              onChange={(e) => updateItem(idx, 'name', e.target.value)}
                              className="w-full border-0 outline-none text-xs text-gray-800 bg-transparent"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <select
                              value={it.itemType}
                              onChange={(e) => updateItem(idx, 'itemType', e.target.value)}
                              className="border-0 outline-none text-xs text-gray-800 bg-transparent"
                            >
                              <option value="service">Serv.</option>
                              <option value="part">Peça</option>
                            </select>
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={it.quantity}
                              onChange={(e) => updateItem(idx, 'quantity', parseFloat(e.target.value) || 1)}
                              className="w-full border-0 outline-none text-xs text-gray-800 bg-transparent text-right"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={it.unitPrice}
                              onChange={(e) => updateItem(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                              className="w-full border-0 outline-none text-xs text-gray-800 bg-transparent text-right"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <button
                              type="button"
                              onClick={() => removeItem(idx)}
                              className="text-neutral-300 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => { setStep('upload'); setFile(null); setExtracted(null); }}
              >
                Voltar
              </Button>
              <Button
                variant="primary"
                type="button"
                onClick={handleConfirm}
                disabled={saving || !form.totalCost}
              >
                {saving ? 'Salvando...' : 'Confirmar e salvar'}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Done */}
        {step === 'done' && (
          <div className="flex flex-col items-center gap-4 py-6">
            <CheckCircle className="h-12 w-12 text-green-500" />
            <div className="text-center">
              <p className="text-lg font-semibold text-neutral-900">Manutenção registrada!</p>
              <p className="text-sm text-neutral-500 mt-1">
                A nota fiscal foi anexada automaticamente ao registro.
              </p>
            </div>
            <div className="flex gap-2 pt-2 border-t border-neutral-100 w-full justify-end">
              <Button variant="outline" type="button" onClick={() => {
                setStep('upload');
                setFile(null);
                setExtracted(null);
                setItems([]);
                setForm({ maintenanceType: 'OTHER', completedDate: '', serviceProvider: '', serviceProviderCnpj: '', totalCost: '', laborCost: '', description: '' });
              }}>
                Nova nota fiscal
              </Button>
              <Button variant="primary" type="button" onClick={resetAndClose}>
                Concluir
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

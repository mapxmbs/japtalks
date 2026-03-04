import React, { useState, useEffect, useRef } from 'react';
import { Plus, FileText } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { vehicleApi } from '@/services/vehicleApi';
import toast from 'react-hot-toast';

interface Attachment {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  label?: string;
  createdAt: string;
}

interface FuelEntryAttachmentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  fuelEntryId: string | null;
  entryLabel?: string;
  onUploaded?: () => void;
}

export const FuelEntryAttachmentsModal: React.FC<FuelEntryAttachmentsModalProps> = ({
  isOpen,
  onClose,
  fuelEntryId,
  entryLabel,
  onUploaded,
}) => {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !fuelEntryId) {
      setAttachments([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    vehicleApi
      .listFuelEntryFiles(fuelEntryId)
      .then((list) => {
        if (!cancelled) setAttachments(list);
      })
      .catch((e) => {
        if (!cancelled) {
          toast.error(e?.message || 'Erro ao carregar anexos');
          setAttachments([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, fuelEntryId]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fuelEntryId) return;
    e.target.value = '';
    setUploading(true);
    try {
      await vehicleApi.uploadFuelEntryFile(fuelEntryId, file);
      toast.success('Documento anexado.');
      const list = await vehicleApi.listFuelEntryFiles(fuelEntryId);
      setAttachments(list);
      onUploaded?.();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao anexar');
    } finally {
      setUploading(false);
    }
  };

  const handleView = (fileId: string) => {
    vehicleApi.viewFile(fileId).catch((err) => toast.error(err?.message || 'Erro ao abrir'));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Anexos do abastecimento${entryLabel ? ` — ${entryLabel}` : ''}`}>
      <div className="space-y-4">
        {loading ? (
          <div className="py-8 text-center text-gray-500">Carregando anexos...</div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-gray-500">
                {attachments.length} {attachments.length === 1 ? 'arquivo' : 'arquivos'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/*,.jpg,.jpeg,.png,.gif,.webp"
                className="hidden"
                onChange={handleFileSelect}
              />
              <Button
                variant="outline"
                icon={Plus}
                size="sm"
                disabled={!fuelEntryId || uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? 'Enviando...' : 'Anexar documento'}
              </Button>
            </div>
            <ul className="border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-64 overflow-y-auto">
              {attachments.length === 0 ? (
                <li className="px-4 py-6 text-center text-gray-500 text-sm">
                  Nenhum anexo. Clique em &quot;Anexar documento&quot; para adicionar nota fiscal, foto do painel, etc.
                </li>
              ) : (
                attachments.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                    <FileText className="w-5 h-5 text-gray-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-gray-900 truncate">{f.originalName}</div>
                      {f.label && <div className="text-xs text-gray-500">{f.label}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleView(f.id)}
                      className="text-sm font-medium text-green-600 hover:text-green-700"
                    >
                      Ver
                    </button>
                  </li>
                ))
              )}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
};

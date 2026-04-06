import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Save, X } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import type { PreventiveServiceCatalog, PreventiveRule } from '@/types/vehicle';

interface GeneralRuleFormData {
  serviceId: string;
  intervalKm?: number;
  intervalMonths?: number;
}

interface GeneralRuleFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  editingRule: PreventiveRule | null;
}

export const GeneralRuleForm: React.FC<GeneralRuleFormProps> = ({
  isOpen,
  onClose,
  onSubmit: onSuccess,
  editingRule,
}) => {
  const [services, setServices] = useState<PreventiveServiceCatalog[]>([]);
  const [intervalType, setIntervalType] = useState<'km' | 'time' | 'both'>('km');
  const isEditing = !!editingRule;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<GeneralRuleFormData>({
    defaultValues: { serviceId: '', intervalKm: undefined, intervalMonths: undefined },
  });

  useEffect(() => {
    if (isOpen) {
      vehicleApi.listPreventiveServices().then(setServices).catch(() => setServices([]));
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && editingRule) {
      const hasKm = editingRule.intervalKm != null;
      const hasTime = editingRule.intervalMonths != null;
      setIntervalType(hasKm && hasTime ? 'both' : hasTime ? 'time' : 'km');
      reset({
        serviceId: editingRule.serviceId,
        intervalKm: editingRule.intervalKm ?? undefined,
        intervalMonths: editingRule.intervalMonths ?? undefined,
      });
    } else if (isOpen && !editingRule) {
      setIntervalType('km');
      reset({ serviceId: '', intervalKm: undefined, intervalMonths: undefined });
    }
  }, [isOpen, editingRule, reset]);

  const handleFormSubmit = async (data: GeneralRuleFormData) => {
    try {
      if (isEditing && editingRule) {
        await vehicleApi.updatePreventiveRule(editingRule.id, {
          serviceId: data.serviceId,
          intervalKm: data.intervalKm ?? null,
          intervalMonths: data.intervalMonths ?? null,
        });
      } else {
        await vehicleApi.createPreventiveRule({
          serviceId: data.serviceId,
          intervalKm: data.intervalKm ?? null,
          intervalMonths: data.intervalMonths ?? null,
        });
      }
      onSuccess();
      reset();
      onClose();
    } catch (e: any) {
      throw e;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Editar regra geral' : 'Nova regra geral'}
      size="md"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">Serviço *</label>
          <select
            {...register('serviceId', { required: 'Selecione um serviço' })}
            className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white"
          >
            <option value="">Selecione...</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {errors.serviceId && (
            <p className="text-xs text-red-500 mt-1">{errors.serviceId.message}</p>
          )}
        </div>
        {/* Tipo de intervalo */}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-2">Tipo de revisão *</label>
          <div className="flex gap-2">
            {(['km', 'time', 'both'] as const).map((key) => {
              const label = key === 'km' ? 'Por KM' : key === 'time' ? 'Por tempo' : 'KM e Tempo';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIntervalType(key)}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
                    intervalType === key
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-600 border-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`grid gap-4 ${intervalType === 'both' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {(intervalType === 'km' || intervalType === 'both') && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Intervalo (km) *</label>
              <input
                type="number"
                {...register('intervalKm', { valueAsNumber: true })}
                placeholder="Ex: 10000"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
              />
            </div>
          )}
          {(intervalType === 'time' || intervalType === 'both') && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Intervalo (meses) *</label>
              <input
                type="number"
                {...register('intervalMonths', { valueAsNumber: true })}
                placeholder="Ex: 6"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
              />
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 pt-2 border-t border-zinc-100">
          <Button type="button" variant="outline" icon={X} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" icon={Save} disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar' : 'Criar regra'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

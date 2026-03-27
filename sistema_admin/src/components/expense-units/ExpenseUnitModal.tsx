import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { X, Building2, Hash, FileText } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';

interface ExpenseUnit {
  id: string;
  name: string;
  code?: string;
  description?: string;
  isActive: boolean;
}

interface ExpenseUnitModalProps {
  unit: ExpenseUnit | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    code?: string;
    description?: string;
    isActive?: boolean;
  }) => void;
}

export const ExpenseUnitModal: React.FC<ExpenseUnitModalProps> = ({
  unit,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (unit) {
      setName(unit.name);
      setCode(unit.code || '');
      setDescription(unit.description || '');
      setIsActive(unit.isActive);
    } else {
      setName('');
      setCode('');
      setDescription('');
      setIsActive(true);
    }
    setErrors({});
  }, [unit]);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!name.trim()) {
      newErrors.name = 'Nome da unidade é obrigatório';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    onSave({
      name: name.trim(),
      code: code.trim() || undefined,
      description: description.trim() || undefined,
      isActive: unit ? isActive : true,
    });
  };

  return (
    <div className={DesignTokens.modal.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={clsx(DesignTokens.modal.container, '!max-w-lg')} onClick={(e) => e.stopPropagation()}>
        <div className={clsx(DesignTokens.modal.header, 'border-b border-zinc-200/70')}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={clsx('p-2 bg-zinc-100', DesignTokens.border.radiusSmall)}>
                <Building2 className="h-5 w-5 text-japhub-gray-dark" />
              </div>
              <div>
                <h3 className={DesignTokens.typography.modalTitle}>
                  {unit ? 'Editar Unidade de Despesa' : 'Nova Unidade de Despesa'}
                </h3>
                <p className={DesignTokens.typography.bodySmall}>
                  {unit
                    ? 'Atualize as informações da unidade'
                    : 'Preencha os dados para criar uma nova unidade'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={DesignTokens.button.icon}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={clsx(DesignTokens.modal.body, 'space-y-4')}>
            <div>
              <label
                htmlFor="name"
                className={clsx(DesignTokens.typography.label, 'block mb-1.5')}
              >
                Nome <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={clsx(DesignTokens.japhub.form.control, 'pl-10', errors.name && '!border-red-300')}
                  placeholder="Ex: Japurá Matriz"
                />
              </div>
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="code"
                className={clsx(DesignTokens.typography.label, 'block mb-1.5')}
              >
                Código
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                  placeholder="Ex: JM"
                />
              </div>
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
                Código opcional para identificação rápida
              </p>
            </div>

            <div>
              <label
                htmlFor="description"
                className={clsx(DesignTokens.typography.label, 'block mb-1.5')}
              >
                Descrição
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                  placeholder="Descreva a unidade de despesa..."
                />
              </div>
            </div>

            {unit && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 text-japhub-gray-dark focus-visible:ring-zinc-900/20 border-zinc-300 rounded"
                />
                <label htmlFor="isActive" className="ml-2 block text-sm text-japhub-text">
                  Unidade ativa
                </label>
              </div>
            )}
          </div>

          <div className={DesignTokens.modal.footer}>
            <button
              type="button"
              onClick={onClose}
              className={DesignTokens.japhub.button.secondary}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={DesignTokens.japhub.button.primary}
            >
              {unit ? 'Salvar Alterações' : 'Criar Unidade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

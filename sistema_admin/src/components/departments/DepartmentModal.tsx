import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { X, Building2 } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';

interface Department {
  id: string;
  name: string;
  description?: string;
  manager?: {
    id: string;
    name: string;
    email: string;
  };
  isActive: boolean;
}

interface DepartmentUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface DepartmentModalProps {
  department: Department | null;
  users: DepartmentUser[];
  onClose: () => void;
  onSave: (data: {
    name: string;
    description?: string;
    managerId?: string;
    isActive: boolean;
  }) => void;
}

export const DepartmentModal: React.FC<DepartmentModalProps> = ({
  department,
  users,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [managerId, setManagerId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (department) {
      setName(department.name);
      setDescription(department.description || '');
      setManagerId(department.manager?.id || '');
      setIsActive(department.isActive);
    } else {
      setName('');
      setDescription('');
      setManagerId('');
      setIsActive(true);
    }
    setErrors({});
  }, [department]);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!name.trim()) {
      newErrors.name = 'Nome do departamento é obrigatório';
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
      description: description.trim() || undefined,
      managerId: managerId || undefined,
      isActive,
    });
  };

  const eligibleManagers = users;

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
                  {department ? 'Editar Departamento' : 'Novo Departamento'}
                </h3>
                <p className={DesignTokens.typography.bodySmall}>
                  {department
                    ? 'Atualize as informações do departamento'
                    : 'Preencha os dados para criar um novo departamento'}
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
                Nome do Departamento <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={clsx(DesignTokens.japhub.form.control, errors.name && '!border-red-300')}
                placeholder="Ex: Departamento Pessoal"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="description"
                className={clsx(DesignTokens.typography.label, 'block mb-1.5')}
              >
                Descrição
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className={DesignTokens.japhub.form.control}
                placeholder="Descreva o propósito e responsabilidades do departamento..."
              />
            </div>

            <div>
              <label
                htmlFor="manager"
                className={clsx(DesignTokens.typography.label, 'block mb-1.5')}
              >
                Gestor do Departamento
              </label>
              <select
                id="manager"
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className={DesignTokens.japhub.form.control}
              >
                <option value="">Selecione um gestor (opcional)</option>
                {eligibleManagers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email}) - {user.role}
                  </option>
                ))}
              </select>
              {eligibleManagers.length === 0 && (
                <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
                  Nenhum usuário cadastrado encontrado. Cadastre novos usuários para atribuir um gestor.
                </p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 text-japhub-gray-dark focus-visible:ring-zinc-900/20 border-zinc-300 rounded"
                />
                <span className={DesignTokens.typography.label}>
                  Departamento ativo
                </span>
              </label>
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
                Departamentos inativos não aparecerão nas listagens principais
              </p>
            </div>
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
              {department ? 'Salvar Alterações' : 'Criar Departamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react'
import { useForm } from 'react-hook-form'
import { VehicleFormData, Vehicle } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Save, X } from 'lucide-react'

interface VehicleFormProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: VehicleFormData) => void
  vehicle?: Vehicle
}

export const VehicleForm: React.FC<VehicleFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vehicle,
}) => {
  const isEditing = !!vehicle

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<VehicleFormData>({
    defaultValues: vehicle
      ? {
          plate: vehicle.plate,
          brand: vehicle.brand,
          model: vehicle.model,
          year: vehicle.year,
          color: vehicle.color ?? '',
          chassisNumber: vehicle.chassisNumber ?? '',
          renavam: vehicle.renavam ?? '',
          fuelType: vehicle.fuelType ?? '',
          currentMileage: vehicle.currentMileage,
          departmentId: vehicle.departmentId ?? undefined,
          notes: vehicle.notes ?? '',
          status: vehicle.status ?? 'active',
        }
      : {
          plate: '',
          brand: '',
          model: '',
          year: new Date().getFullYear(),
          color: '',
          chassisNumber: '',
          renavam: '',
          fuelType: 'diesel',
          currentMileage: 0,
          notes: '',
          status: 'active',
        },
  })

  const handleFormSubmit = async (data: VehicleFormData) => {
    const normalizedPlate = data.plate.toUpperCase().replace(/[^A-Z0-9]/g, '')
    try {
      await onSubmit({ ...data, plate: normalizedPlate })
      reset()
      onClose()
    } catch {
      // Erro já tratado pelo parent (toast); mantém modal aberto para correção
    }
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? 'Editar Veículo' : 'Novo Veículo'} size="xl">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {/* Placa + Ano */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Placa *</label>
            <input
              {...register('plate', {
                required: 'Placa é obrigatória',
                pattern: {
                  value: /^[A-Za-z]{3}[0-9][A-Za-z0-9][0-9]{2}$/,
                  message: 'Formato: ABC1D23 ou ABC1234',
                },
              })}
              placeholder="ABC1D23"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 uppercase"
              maxLength={7}
            />
            {errors.plate && <p className="text-xs text-red-500 mt-1">{errors.plate.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ano *</label>
            <input
              type="number"
              {...register('year', {
                required: 'Ano é obrigatório',
                valueAsNumber: true,
                min: { value: 1990, message: 'Mínimo 1990' },
                max: { value: new Date().getFullYear() + 1, message: 'Ano inválido' },
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
            {errors.year && <p className="text-xs text-red-500 mt-1">{errors.year.message}</p>}
          </div>
        </div>

        {/* Marca + Modelo */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Marca *</label>
            <input
              {...register('brand', { required: 'Marca é obrigatória' })}
              placeholder="Volkswagen"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
            {errors.brand && <p className="text-xs text-red-500 mt-1">{errors.brand.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modelo *</label>
            <input
              {...register('model', { required: 'Modelo é obrigatório' })}
              placeholder="Constellation 24.280"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
            {errors.model && <p className="text-xs text-red-500 mt-1">{errors.model.message}</p>}
          </div>
        </div>

        {/* Cor + Tipo Combustível */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cor</label>
            <input
              {...register('color')}
              placeholder="Branco"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Combustível</label>
            <select
              {...register('fuelType')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white"
            >
              <option value="diesel">Diesel</option>
              <option value="gasoline">Gasolina</option>
              <option value="flex">Flex</option>
              <option value="electric">Elétrico</option>
            </select>
          </div>
        </div>

        {/* Chassi + RENAVAM */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chassi</label>
            <input
              {...register('chassisNumber')}
              placeholder="9BWZZZ377VT004251"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">RENAVAM</label>
            <input
              {...register('renavam')}
              placeholder="00123456789"
              maxLength={11}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
        </div>

        {/* Quilometragem */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Quilometragem Atual</label>
          <input
            type="number"
            {...register('currentMileage', { valueAsNumber: true })}
            placeholder="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
          />
        </div>

        {/* Status do veículo (apenas ao editar; novo veículo inicia Ativo) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status do veículo</label>
          <select
            {...register('status')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white"
          >
            <option value="active">Ativo</option>
            <option value="maintenance">Em manutenção</option>
            <option value="inactive">Inativo</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Ativo = disponível; Em manutenção = indisponível temporariamente; Inativo = fora da frota.
          </p>
        </div>

        {/* Observações */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
          <textarea
            {...register('notes')}
            rows={2}
            placeholder="Observações sobre o veículo..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" icon={X} onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="success" icon={Save} disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Cadastrar Veículo'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

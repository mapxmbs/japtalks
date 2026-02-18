import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { PreventivePlanFormData, Vehicle } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Save, X } from 'lucide-react'
import { vehicleApi } from '@/services/vehicleApi'

interface PreventivePlanFormProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: PreventivePlanFormData) => void
}

export const PreventivePlanForm: React.FC<PreventivePlanFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<PreventivePlanFormData>({
    defaultValues: {
      vehicleId: '',
      description: '',
      intervalKm: undefined,
      intervalMonths: undefined,
      lastKm: undefined,
      lastDate: '',
      nextDueKm: undefined,
      nextDueDate: '',
    },
  })

  const intervalKm = watch('intervalKm')
  const intervalMonths = watch('intervalMonths')
  const lastKm = watch('lastKm')
  const lastDate = watch('lastDate')

  useEffect(() => {
    if (isOpen) {
      vehicleApi.listVehicles({ limit: 500 }).then(setVehicles).catch(() => setVehicles([]))
    }
  }, [isOpen])

  // Auto-calcular próxima revisão
  const computedNextDueKm = (intervalKm && lastKm) ? lastKm + intervalKm : undefined
  const computedNextDueDate = (() => {
    if (intervalMonths && lastDate) {
      const d = new Date(lastDate)
      d.setMonth(d.getMonth() + intervalMonths)
      return d.toISOString().split('T')[0]
    }
    return undefined
  })()

  const handleFormSubmit = (data: PreventivePlanFormData) => {
    const finalData = {
      ...data,
      nextDueKm: data.nextDueKm ?? computedNextDueKm,
      nextDueDate: data.nextDueDate || computedNextDueDate,
    }
    onSubmit(finalData)
    reset()
    onClose()
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Novo Plano Preventivo" size="lg">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {/* Veículo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Veículo *</label>
          <select
            {...register('vehicleId', { required: 'Selecione um veículo' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white"
          >
            <option value="">Selecione...</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.plate} — {v.brand} {v.model} ({v.currentMileage.toLocaleString('pt-BR')} km)
              </option>
            ))}
          </select>
          {errors.vehicleId && <p className="text-xs text-red-500 mt-1">{errors.vehicleId.message}</p>}
        </div>

        {/* Descrição */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descrição *</label>
          <input
            {...register('description', { required: 'Descrição é obrigatória' })}
            placeholder="Ex: Troca de óleo, Revisão geral, Alinhamento..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
          />
          {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>}
        </div>

        {/* Intervalo km + meses */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Intervalo (km)</label>
            <input
              type="number"
              {...register('intervalKm', { valueAsNumber: true })}
              placeholder="Ex: 10000"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Intervalo (meses)</label>
            <input
              type="number"
              {...register('intervalMonths', { valueAsNumber: true })}
              placeholder="Ex: 6"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
        </div>

        {/* Última revisão */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Última revisão (km)</label>
            <input
              type="number"
              {...register('lastKm', { valueAsNumber: true })}
              placeholder="Km da última revisão"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Última revisão (data)</label>
            <input
              type="date"
              {...register('lastDate')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
        </div>

        {/* Próxima revisão (auto-calculada) */}
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm font-medium text-gray-700 mb-2">Próxima revisão (auto-calculada)</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Km</label>
              <input
                type="number"
                {...register('nextDueKm', { valueAsNumber: true })}
                placeholder={computedNextDueKm ? String(computedNextDueKm) : 'Auto'}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Data</label>
              <input
                type="date"
                {...register('nextDueDate')}
                defaultValue={computedNextDueDate}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" icon={X} onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="success" icon={Save} disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Criar Plano'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

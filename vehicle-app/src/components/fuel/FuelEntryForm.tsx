import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { FuelEntryFormData, Vehicle } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Save, X } from 'lucide-react'
import { vehicleApi } from '@/services/vehicleApi'

interface FuelEntryFormProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: FuelEntryFormData) => void
}

export const FuelEntryForm: React.FC<FuelEntryFormProps> = ({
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
  } = useForm<FuelEntryFormData>({
    defaultValues: {
      vehicleId: '',
      refuelDate: new Date().toISOString().split('T')[0],
      liters: 0,
      amount: 0,
      stationName: '',
      odometerKm: undefined,
    },
  })

  useEffect(() => {
    if (isOpen) {
      vehicleApi.listVehicles({ limit: 500 }).then(setVehicles).catch(() => setVehicles([]))
    }
  }, [isOpen])

  const handleFormSubmit = (data: FuelEntryFormData) => {
    onSubmit(data)
    reset()
    onClose()
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Novo Abastecimento" size="lg">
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
                {v.plate} — {v.brand} {v.model}
              </option>
            ))}
          </select>
          {errors.vehicleId && <p className="text-xs text-red-500 mt-1">{errors.vehicleId.message}</p>}
        </div>

        {/* Data + Litros */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Data *</label>
            <input
              type="date"
              {...register('refuelDate', { required: 'Data é obrigatória' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
            {errors.refuelDate && <p className="text-xs text-red-500 mt-1">{errors.refuelDate.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Litros *</label>
            <input
              type="number"
              step="0.01"
              {...register('liters', {
                required: 'Litros é obrigatório',
                valueAsNumber: true,
                min: { value: 0.01, message: 'Deve ser maior que 0' },
              })}
              placeholder="0,00"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
            {errors.liters && <p className="text-xs text-red-500 mt-1">{errors.liters.message}</p>}
          </div>
        </div>

        {/* Valor + Posto */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Valor (R$) *</label>
            <input
              type="number"
              step="0.01"
              {...register('amount', {
                required: 'Valor é obrigatório',
                valueAsNumber: true,
                min: { value: 0, message: 'Deve ser positivo' },
              })}
              placeholder="0,00"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
            {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Posto</label>
            <input
              {...register('stationName')}
              placeholder="Nome do posto"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>
        </div>

        {/* Odômetro */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Odômetro (km)</label>
          <input
            type="number"
            {...register('odometerKm', { valueAsNumber: true })}
            placeholder="Quilometragem no momento do abastecimento"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
          />
          <p className="text-xs text-gray-400 mt-1">Registrar o odômetro melhora o cálculo de consumo (km/L)</p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" icon={X} onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="success" icon={Save} disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Registrar'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

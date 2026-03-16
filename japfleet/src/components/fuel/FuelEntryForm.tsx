import React, { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { FuelEntryFormData, FuelEntry, Vehicle } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Save, X, Paperclip, FileText } from 'lucide-react'
import { vehicleApi } from '@/services/vehicleApi'

interface FuelEntryFormProps {
  isOpen: boolean
  onClose: () => void
  /** Recebe os dados do formulário e, opcionalmente, arquivos a anexar após criar o abastecimento */
  onSubmit: (data: FuelEntryFormData, pendingFiles?: File[]) => void | Promise<void>
  /** Quando preenchido, abre em modo edição */
  initialEntry?: FuelEntry | null
}

export const FuelEntryForm: React.FC<FuelEntryFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialEntry,
}) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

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
      if (initialEntry) {
        reset({
          vehicleId: initialEntry.vehicleId,
          refuelDate: initialEntry.refuelDate.slice(0, 10),
          liters: Number(initialEntry.liters),
          amount: Number(initialEntry.amount),
          stationName: initialEntry.stationName ?? initialEntry.gasStationName ?? '',
          odometerKm: initialEntry.odometerKm ?? undefined,
        })
      }
    }
  }, [isOpen, initialEntry, reset])

  const handleFormSubmit = async (data: FuelEntryFormData) => {
    await onSubmit(data, pendingFiles.length > 0 ? pendingFiles : undefined)
    reset()
    setPendingFiles([])
    onClose()
  }

  const handleClose = () => {
    reset()
    setPendingFiles([])
    onClose()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return
    setPendingFiles((prev) => [...prev, ...Array.from(files)])
    e.target.value = ''
  }

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={initialEntry ? 'Editar Abastecimento' : 'Novo Abastecimento'} size="lg">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {/* Veículo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Veículo *</label>
          <select
            {...register('vehicleId', { required: 'Selecione um veículo' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            />
            {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Posto</label>
            <input
              {...register('stationName')}
              placeholder="Nome do posto"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
          />
          <p className="text-xs text-gray-400 mt-1">Registrar o odômetro melhora o cálculo de consumo (km/L)</p>
        </div>

        {/* Anexos */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Anexos (nota fiscal, foto do painel, etc.)</label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,image/*,application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            icon={Paperclip}
            onClick={() => fileInputRef.current?.click()}
            className="w-full justify-center"
          >
            Adicionar documento(s)
          </Button>
          {pendingFiles.length > 0 && (
            <ul className="mt-2 space-y-1">
              {pendingFiles.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2"
                >
                  <FileText className="w-4 h-4 shrink-0 text-gray-400" />
                  <span className="min-w-0 truncate flex-1">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removePendingFile(index)}
                    className="text-red-500 hover:text-red-600 p-0.5 rounded"
                    title="Remover"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" icon={X} onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" icon={Save} disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Registrar'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

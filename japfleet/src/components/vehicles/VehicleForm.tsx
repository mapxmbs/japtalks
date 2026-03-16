import React, { useState, useRef, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { VehicleFormData, Vehicle } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Save, X, Camera, Upload, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { vehicleApi } from '@/services/vehicleApi'

interface VehicleFormProps {
  isOpen: boolean
  onClose: () => void
  /** Cadastrar ou editar; segundo parâmetro é a foto de perfil opcional (nova ou para trocar). */
  onSubmit: (data: VehicleFormData, profilePhotoFile?: File) => void | Promise<void>
  vehicle?: Vehicle
  /** Chamado após excluir o veículo (ao editar); o parent deve fechar o modal e atualizar a lista */
  onVehicleDeleted?: () => void
}

export const VehicleForm: React.FC<VehicleFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vehicle,
  onVehicleDeleted,
}) => {
  const isEditing = !!vehicle
  const [deleting, setDeleting] = useState(false)
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null)
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null)
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string | null>(null)
  const profilePhotoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isOpen) {
      setProfilePhotoFile(null)
      setProfilePhotoPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      setCurrentPhotoUrl(null)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !vehicle?.profilePhotoId) {
      setCurrentPhotoUrl(null)
      return
    }
    let cancelled = false
    vehicleApi.getSignedUrl(vehicle.profilePhotoId).then((url) => {
      if (!cancelled && url) setCurrentPhotoUrl(url)
    }).catch(() => { if (!cancelled) setCurrentPhotoUrl(null) })
    return () => { cancelled = true }
  }, [isOpen, vehicle?.profilePhotoId])

  const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (profilePhotoPreview) URL.revokeObjectURL(profilePhotoPreview)
    if (!file) {
      setProfilePhotoFile(null)
      setProfilePhotoPreview(null)
      return
    }
    if (!file.type.startsWith('image/')) return
    setProfilePhotoFile(file)
    setProfilePhotoPreview(URL.createObjectURL(file))
    e.target.value = ''
  }

  const removeProfilePhoto = () => {
    if (profilePhotoPreview) URL.revokeObjectURL(profilePhotoPreview)
    setProfilePhotoFile(null)
    setProfilePhotoPreview(null)
  }

  const photoDisplayUrl = profilePhotoPreview ?? currentPhotoUrl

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
      await onSubmit({ ...data, plate: normalizedPlate }, profilePhotoFile ?? undefined)
      reset()
      removeProfilePhoto()
      onClose()
    } catch {
      // Erro já tratado pelo parent (toast); mantém modal aberto para correção
    }
  }

  const handleClose = () => {
    reset()
    removeProfilePhoto()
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark uppercase"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            />
            {errors.brand && <p className="text-xs text-red-500 mt-1">{errors.brand.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modelo *</label>
            <input
              {...register('model', { required: 'Modelo é obrigatório' })}
              placeholder="Constellation 24.280"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Combustível</label>
            <select
              {...register('fuelType')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">RENAVAM</label>
            <input
              {...register('renavam')}
              placeholder="00123456789"
              maxLength={11}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            />
          </div>
        </div>

        {/* Foto de perfil (opcional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Foto do veículo (opcional)</label>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 min-w-[5rem] min-h-[5rem] rounded-lg overflow-hidden shrink-0 relative bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-500">
              {photoDisplayUrl ? (
                <img src={photoDisplayUrl} alt="" className="absolute inset-0 w-full h-full object-cover object-center block" />
              ) : (
                <Camera className="w-9 h-9 shrink-0" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={profilePhotoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleProfilePhotoChange}
              />
              <button
                type="button"
                onClick={() => profilePhotoInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-300 transition"
              >
                <Upload className="w-4 h-4" />
                {profilePhotoFile ? 'Trocar foto' : (photoDisplayUrl ? 'Trocar foto' : 'Escolher foto')}
              </button>
              {profilePhotoFile && (
                <button type="button" onClick={removeProfilePhoto} className="text-xs text-gray-500 hover:text-red-600">
                  Remover foto selecionada
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quilometragem */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Quilometragem Atual</label>
          <input
            type="number"
            {...register('currentMileage', { valueAsNumber: true })}
            placeholder="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
          />
        </div>

        {/* Status do veículo (apenas ao editar; novo veículo inicia Ativo) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status do veículo</label>
          <select
            {...register('status')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
          <div className="flex gap-2">
            {isEditing && vehicle?.id && (
              <Button
                type="button"
                variant="outline"
                icon={Trash2}
                onClick={async () => {
                  if (!window.confirm('Excluir este veículo? Manutenções e abastecimentos vinculados permanecerão. Esta ação não pode ser desfeita.')) return
                  setDeleting(true)
                  try {
                    await vehicleApi.deleteVehicle(vehicle.id)
                    toast.success('Veículo excluído.')
                    handleClose()
                    onVehicleDeleted?.()
                  } catch (e: unknown) {
                    toast.error((e instanceof Error ? e.message : null) || 'Erro ao excluir veículo')
                  } finally {
                    setDeleting(false)
                  }
                }}
                disabled={deleting}
                className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
              >
                {deleting ? 'Excluindo...' : 'Excluir veículo'}
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" icon={X} onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" icon={Save} disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Cadastrar Veículo'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

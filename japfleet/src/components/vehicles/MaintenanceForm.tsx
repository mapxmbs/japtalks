import React, { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { MaintenanceFormData, Vehicle, MaintenancePart, Maintenance } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Plus, X, DollarSign, Package, Calendar, Paperclip, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import { vehicleApi } from '@/services/vehicleApi'
import type { PreventiveServiceCatalog } from '@/types/vehicle'

const VALUE_OTHER = '__new__'

interface MaintenanceFormProps {
  isOpen: boolean
  onClose: () => void
  /** Ao registrar retorna a manutenção; ao editar recebe (data, existingId). */
  onSubmit: (data: MaintenanceFormData, existingId?: string) => void | Promise<void | Maintenance>
  vehicles: Vehicle[]
  selectedVehicleId?: string
  /** Quando preenchido, abre em modo edição (título "Editar Manutenção" e submit chama update). */
  initialMaintenance?: Maintenance | null
}

export const MaintenanceForm: React.FC<MaintenanceFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vehicles,
  selectedVehicleId,
  initialMaintenance,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
  } = useForm<MaintenanceFormData>({
    defaultValues: {
      vehicleId: selectedVehicleId || '',
      date: new Date().toISOString().split('T')[0],
      mileage: 0,
      type: 'preventive',
      description: '',
      serviceProvider: '',
      totalCost: 0,
      warrantyMonths: 0,
      parts: [],
    },
  })

  const [parts, setParts] = useState<Omit<MaintenancePart, 'id' | 'maintenanceId'>[]>([])
  const [services, setServices] = useState<PreventiveServiceCatalog[]>([])
  const [servicesLoading, setServicesLoading] = useState(false)
  const [serviceSelectValue, setServiceSelectValue] = useState<string>('')
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const warrantyMonths = watch('warrantyMonths')
  const maintenanceDate = watch('date')

  const calculateWarrantyExpiry = (months: number, startDate: string) => {
    if (!months || !startDate) return undefined
    const date = new Date(startDate)
    date.setMonth(date.getMonth() + months)
    return date.toISOString().split('T')[0]
  }

  useEffect(() => {
    if (isOpen) {
      setServiceSelectValue('')
      setServicesLoading(true)
      vehicleApi
        .listPreventiveServices()
        .then((list) => {
          setServices(list)
        })
        .catch((err) => {
          setServices([])
          toast.error('Não foi possível carregar a lista de serviços. Verifique se o backend está rodando e se a migração do catálogo foi aplicada.')
        })
        .finally(() => setServicesLoading(false))
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && initialMaintenance) {
      const d = initialMaintenance.date ? new Date(initialMaintenance.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
      const partsSum = initialMaintenance.parts?.reduce((s, p) => s + (p.totalPrice ?? p.unitPrice * p.quantity), 0) ?? 0
      reset({
        vehicleId: initialMaintenance.vehicleId,
        date: d,
        mileage: initialMaintenance.mileage ?? 0,
        type: initialMaintenance.type,
        description: initialMaintenance.description ?? '',
        serviceProvider: initialMaintenance.serviceProvider ?? '',
        totalCost: Math.max(0, (initialMaintenance.totalCost ?? 0) - partsSum),
        warrantyMonths: 0,
        parts: [],
      })
      setParts(initialMaintenance.parts?.map((p) => ({
        name: p.name,
        partNumber: p.partNumber ?? '',
        quantity: p.quantity,
        unitPrice: p.unitPrice,
        totalPrice: p.totalPrice,
        warrantyMonths: p.warrantyMonths ?? 0,
      })) ?? [])
      if (initialMaintenance.serviceProvider) setServiceSelectValue(initialMaintenance.serviceProvider)
    }
  }, [isOpen, initialMaintenance, reset])

  const addPart = () => {
    setParts([
      ...parts,
      {
        name: '',
        partNumber: '',
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        warrantyMonths: 0,
      },
    ])
  }

  const removePart = (index: number) => {
    setParts(parts.filter((_, i) => i !== index))
  }

  const updatePart = (
    index: number,
    field: keyof Omit<MaintenancePart, 'id' | 'maintenanceId'>,
    value: any
  ) => {
    const updatedParts = [...parts]
    updatedParts[index] = { ...updatedParts[index], [field]: value }

    // Calcular totalPrice automaticamente
    if (field === 'quantity' || field === 'unitPrice') {
      const quantity = field === 'quantity' ? value : updatedParts[index].quantity
      const unitPrice = field === 'unitPrice' ? value : updatedParts[index].unitPrice
      updatedParts[index].totalPrice = quantity * unitPrice
    }

    // Calcular warrantyExpiry se houver warrantyMonths
    if (field === 'warrantyMonths' && value && maintenanceDate) {
      updatedParts[index].warrantyExpiry = calculateWarrantyExpiry(value, maintenanceDate)
    }

    setParts(updatedParts)
  }

  const calculateTotalCost = (): number => {
    const partsTotal = parts.reduce((sum, part) => sum + (Number(part.totalPrice) || 0), 0)
    const raw = watch('totalCost')
    const serviceCost = typeof raw === 'number' && !Number.isNaN(raw) ? raw : Number(raw) || 0
    return Number(partsTotal) + serviceCost
  }

  const totalGeralDisplay = (() => {
    const n = calculateTotalCost()
    return Number.isFinite(n)
      ? n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
      : 'R$ 0,00'
  })()

  const onFormSubmit = async (data: MaintenanceFormData) => {
    const serviceError = getServiceProviderError()
    if (serviceError) {
      toast.error(serviceError)
      return
    }
    if (parts.length > 0) {
      // Calcular warrantyExpiry para cada peça se necessário
      const partsWithWarranty = parts.map((part) => ({
        ...part,
        warrantyExpiry: part.warrantyMonths && maintenanceDate
          ? calculateWarrantyExpiry(part.warrantyMonths, maintenanceDate)
          : undefined,
      }))
      data.parts = partsWithWarranty
    }

    // Se "Outro" com texto novo, salvar no catálogo para aparecer nas próximas vezes
    if (serviceSelectValue === VALUE_OTHER && data.serviceProvider?.trim()) {
      try {
        const newService = await vehicleApi.createPreventiveService(data.serviceProvider.trim())
        setServices((prev) =>
          prev.some((s) => s.id === newService.id) ? prev : [...prev, newService]
        )
      } catch (e) {
        toast.error('Serviço não foi salvo no catálogo. A manutenção será registrada mesmo assim.')
      }
    }

    // Calcular warrantyExpiry do serviço se necessário
    if (data.warrantyMonths && maintenanceDate) {
      data.warrantyExpiry = calculateWarrantyExpiry(data.warrantyMonths, maintenanceDate)
    }

    try {
      const existingId = initialMaintenance?.id
      const result = await onSubmit(data, existingId)
      const maintenanceId = result && typeof result === 'object' && 'id' in result ? result.id : initialMaintenance?.id ?? null
      if (maintenanceId && pendingFiles.length > 0 && !existingId) {
        let uploaded = 0
        for (const file of pendingFiles) {
          try {
            await vehicleApi.uploadMaintenanceFile(maintenanceId, file)
            uploaded += 1
          } catch (e: any) {
            toast.error(`Falha ao anexar "${file.name}": ${e?.message || 'Erro no envio'}`)
          }
        }
        if (uploaded > 0) {
          toast.success(`Manutenção registrada com sucesso! ${uploaded} documento(s) anexado(s).`)
        }
        if (uploaded < pendingFiles.length && uploaded > 0) {
          toast('Alguns arquivos não foram anexados. Você pode anexá-los depois em Ver Detalhes.', { icon: 'ℹ️' })
        }
        if (uploaded === 0 && pendingFiles.length > 0) {
          toast.success('Manutenção registrada. Nenhum documento foi anexado (erro no envio).')
        }
      } else if (existingId) {
        toast.success('Manutenção atualizada com sucesso!')
      } else {
        toast.success('Manutenção registrada com sucesso!')
      }
      reset()
      setParts([])
      setPendingFiles([])
      setServiceSelectValue('')
      onClose()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar manutenção')
    }
  }

  const handleClose = () => {
    reset()
    setParts([])
    setPendingFiles([])
    setServiceSelectValue('')
    onClose()
  }

  const isOtherSelected = serviceSelectValue === VALUE_OTHER
  const serviceProviderValue = watch('serviceProvider')

  const getServiceProviderError = () => {
    if (serviceSelectValue === '') return 'Selecione ou informe o fornecedor/serviço'
    if (serviceSelectValue === VALUE_OTHER && !serviceProviderValue?.trim()) return 'Informe o fornecedor ou serviço'
    return null
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={initialMaintenance ? 'Editar Manutenção' : 'Registrar Manutenção'} size="xl">
      <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
        {/* Veículo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Veículo *
          </label>
          <select
            {...register('vehicleId', { required: 'Selecione um veículo' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Selecione um veículo</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.plate} - {vehicle.brand} {vehicle.model} {vehicle.year}
              </option>
            ))}
          </select>
          {errors.vehicleId && (
            <p className="mt-1 text-sm text-red-600">{errors.vehicleId.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Data */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Data da Manutenção *
            </label>
            <input
              type="date"
              {...register('date', { required: 'Data é obrigatória' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            {errors.date && (
              <p className="mt-1 text-sm text-red-600">{errors.date.message}</p>
            )}
          </div>

          {/* Quilometragem */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quilometragem (km) *
            </label>
            <input
              type="number"
              {...register('mileage', {
                required: 'Quilometragem é obrigatória',
                min: { value: 0, message: 'Quilometragem deve ser positiva' },
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="0"
            />
            {errors.mileage && (
              <p className="mt-1 text-sm text-red-600">{errors.mileage.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tipo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Manutenção *
            </label>
            <select
              {...register('type', { required: 'Tipo é obrigatório' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="preventive">Preventiva</option>
              <option value="corrective">Corretiva</option>
              <option value="inspection">Inspeção</option>
              <option value="other">Outra</option>
            </select>
            {errors.type && (
              <p className="mt-1 text-sm text-red-600">{errors.type.message}</p>
            )}
          </div>

          {/* Fornecedor/Serviço */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fornecedor/Serviço *
            </label>
            <select
              value={serviceSelectValue}
              onChange={(e) => {
                const v = e.target.value
                setServiceSelectValue(v)
                if (v && v !== VALUE_OTHER) {
                  const svc = services.find((s) => s.id === v)
                  if (svc) setValue('serviceProvider', svc.name)
                } else {
                  setValue('serviceProvider', '')
                }
              }}
              disabled={servicesLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-60 disabled:bg-gray-50"
            >
              <option value="">
                {servicesLoading ? 'Carregando...' : 'Selecione um serviço ou fornecedor'}
              </option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              <option value={VALUE_OTHER}>Outro (digitar novo)</option>
            </select>
            {isOtherSelected && (
              <input
                type="text"
                {...register('serviceProvider', { required: isOtherSelected ? 'Informe o fornecedor ou serviço' : false })}
                className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Nome do fornecedor ou oficina"
              />
            )}
            {errors.serviceProvider && (
              <p className="mt-1 text-sm text-red-600">{errors.serviceProvider.message}</p>
            )}
            {isOtherSelected && !serviceProviderValue?.trim() && (
              <p className="mt-1 text-xs text-amber-600">Digite o nome para cadastrar e usar nas próximas vezes.</p>
            )}
            {!servicesLoading && services.length === 0 && (
              <p className="mt-1 text-xs text-gray-500">Nenhum serviço cadastrado ainda. Use &quot;Outro (digitar novo)&quot; para adicionar e ele aparecerá nas próximas vezes.</p>
            )}
          </div>
        </div>

        {/* Descrição */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Descrição do Serviço *
          </label>
          <textarea
            {...register('description', { required: 'Descrição é obrigatória' })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Descreva o serviço realizado..."
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
          )}
        </div>

        {/* Valor Total e Garantia */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <DollarSign className="w-4 h-4 inline mr-1" />
              Valor do Serviço (R$)
            </label>
            <input
              type="number"
              step="0.01"
              {...register('totalCost', {
                min: { value: 0, message: 'Valor deve ser positivo' },
                setValueAs: (v) => (v === '' || v == null ? 0 : Number(v)),
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="0.00"
            />
            {errors.totalCost && (
              <p className="mt-1 text-sm text-red-600">{errors.totalCost.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Garantia (meses)
            </label>
            <input
              type="number"
              {...register('warrantyMonths', {
                min: { value: 0, message: 'Deve ser positivo' },
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="0"
            />
            {errors.warrantyMonths && (
              <p className="mt-1 text-sm text-red-600">{errors.warrantyMonths.message}</p>
            )}
          </div>

          <div className="flex items-end">
            <div className="w-full p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">Total Geral</p>
<<<<<<< HEAD:japfleet/src/components/vehicles/MaintenanceForm.tsx
              <p className="text-lg font-bold text-gray-900" data-testid="maintenance-total-geral">
                {totalGeralDisplay}
=======
              <p className="text-lg font-bold text-japhub-text">
                {calculateTotalCost().toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
>>>>>>> origin/alteracoes-mai:vehicle-app/src/components/vehicles/MaintenanceForm.tsx
              </p>
            </div>
          </div>
        </div>

        {/* Anexar documentos (opcional) - nota fiscal, etc. */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Paperclip className="w-4 h-4 inline mr-1" />
            Anexar documentos (opcional)
          </label>
          <p className="text-xs text-gray-500 mb-2">
            Nota fiscal, comprovante de serviço ou documento de garantia. Podem ser adicionados também depois em Ver Detalhes.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || [])
              setPendingFiles((prev) => [...prev, ...files])
              e.target.value = ''
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Upload}
            onClick={() => fileInputRef.current?.click()}
          >
            Selecionar arquivos
          </Button>
          {pendingFiles.length > 0 && (
            <ul className="mt-2 space-y-1">
              {pendingFiles.map((file, idx) => (
                <li key={idx} className="flex items-center justify-between text-sm text-gray-700 bg-gray-50 px-2 py-1.5 rounded">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setPendingFiles((p) => p.filter((_, i) => i !== idx))}
                    className="text-red-600 hover:text-red-800 ml-2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Peças Substituídas */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-medium text-gray-700">
              <Package className="w-4 h-4 inline mr-1" />
              Peças Substituídas
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Plus}
              onClick={addPart}
            >
              Adicionar Peça
            </Button>
          </div>

          {parts.length > 0 && (
            <div className="space-y-3">
              {parts.map((part, index) => (
                <div
                  key={index}
                  className="p-4 border border-gray-200 rounded-lg bg-gray-50"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-medium text-gray-700">Peça {index + 1}</h4>
                    <button
                      type="button"
                      onClick={() => removePart(index)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Nome da Peça *
                      </label>
                      <input
                        type="text"
                        value={part.name}
                        onChange={(e) => updatePart(index, 'name', e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Ex: Filtro de óleo"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Número da Peça
                      </label>
                      <input
                        type="text"
                        value={part.partNumber || ''}
                        onChange={(e) => updatePart(index, 'partNumber', e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Código/Referência"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Quantidade</label>
                      <input
                        type="number"
                        value={part.quantity}
                        onChange={(e) =>
                          updatePart(index, 'quantity', parseInt(e.target.value) || 0)
                        }
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Preço Unitário (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={part.unitPrice}
                        onChange={(e) =>
                          updatePart(index, 'unitPrice', parseFloat(e.target.value) || 0)
                        }
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Garantia (meses)
                      </label>
                      <input
                        type="number"
                        value={part.warrantyMonths || 0}
                        onChange={(e) =>
                          updatePart(
                            index,
                            'warrantyMonths',
                            parseInt(e.target.value) || 0
                          )
                        }
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        min="0"
                      />
                    </div>
                    <div className="flex items-end">
                      <div className="w-full p-2 bg-white rounded border border-gray-300">
                        <p className="text-xs text-gray-600 mb-0.5">Total</p>
                        <p className="text-sm font-bold text-japhub-text">
                          {part.totalPrice.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botões */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
            <Button type="submit" variant="success" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Registrar Manutenção'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}



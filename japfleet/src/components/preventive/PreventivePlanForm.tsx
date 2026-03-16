import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { PreventivePlan, PreventivePlanFormData, PreventiveServiceCatalog, PreventiveRule, Vehicle } from '@/types/vehicle'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Save, X } from 'lucide-react'
import { vehicleApi } from '@/services/vehicleApi'

const VALUE_OTHER = '__new__'

interface PreventivePlanFormProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: PreventivePlanFormData) => void
  initialData?: PreventivePlan
  generalRules?: PreventiveRule[]
}

export const PreventivePlanForm: React.FC<PreventivePlanFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  generalRules = [],
}) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [services, setServices] = useState<PreventiveServiceCatalog[]>([])
  const [serviceSelectValue, setServiceSelectValue] = useState<string>('')
  const [intervalType, setIntervalType] = useState<'km' | 'time' | 'both'>('km')
  const isEditing = !!initialData

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
  } = useForm<PreventivePlanFormData>({
    defaultValues: {
      vehicleId: '',
      serviceId: null,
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
  const description = watch('description')

  useEffect(() => {
    if (isOpen) {
      vehicleApi.listVehicles({ limit: 500 }).then(setVehicles).catch(() => setVehicles([]))
      vehicleApi.listPreventiveServices().then(setServices).catch(() => setServices([]))
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && initialData) {
      const sid = initialData.serviceId ?? ''
      setServiceSelectValue(sid || VALUE_OTHER)
      const hasKm = initialData.intervalKm != null
      const hasTime = initialData.intervalMonths != null
      setIntervalType(hasKm && hasTime ? 'both' : hasTime ? 'time' : 'km')
      reset({
        vehicleId: initialData.vehicleId,
        serviceId: initialData.serviceId ?? null,
        description: initialData.description ?? '',
        intervalKm: initialData.intervalKm,
        intervalMonths: initialData.intervalMonths,
        lastKm: initialData.lastKm,
        lastDate: initialData.lastDate ?? '',
        nextDueKm: initialData.nextDueKm,
        nextDueDate: initialData.nextDueDate ?? '',
      })
    } else if (isOpen && !initialData) {
      setServiceSelectValue('')
      setIntervalType('km')
      reset({
        vehicleId: '',
        serviceId: null,
        description: '',
        intervalKm: undefined,
        intervalMonths: undefined,
        lastKm: undefined,
        lastDate: '',
        nextDueKm: undefined,
        nextDueDate: '',
      })
    }
  }, [isOpen, initialData, reset])

  const applyGeneralRule = (rule: PreventiveRule) => {
    setValue('serviceId', rule.serviceId)
    setValue('intervalKm', rule.intervalKm ?? undefined)
    setValue('intervalMonths', rule.intervalMonths ?? undefined)
    setServiceSelectValue(rule.serviceId)
    const hasKm = rule.intervalKm != null
    const hasTime = rule.intervalMonths != null
    setIntervalType(hasKm && hasTime ? 'both' : hasTime ? 'time' : 'km')
    const svc = rule.service
    if (svc) {
      const exists = services.find((s) => s.id === rule.serviceId)
      if (!exists) setServices((prev) => [...prev, { id: svc.id, name: svc.name }])
    }
  }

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

  const handleFormSubmit = async (data: PreventivePlanFormData) => {
    let serviceId = data.serviceId
    let descriptionToSend = data.description?.trim() || ''

    if (serviceSelectValue === VALUE_OTHER && descriptionToSend) {
      try {
        const newService = await vehicleApi.createPreventiveService(descriptionToSend)
        serviceId = newService.id
        descriptionToSend = newService.name
      } catch {
        return
      }
    } else if (serviceSelectValue && serviceSelectValue !== VALUE_OTHER) {
      serviceId = serviceSelectValue
      descriptionToSend = ''
    }

    const finalData: PreventivePlanFormData = {
      ...data,
      serviceId: serviceId ?? null,
      description: descriptionToSend || (services.find((s) => s.id === serviceId)?.name ?? ''),
      nextDueKm: data.nextDueKm ?? computedNextDueKm,
      nextDueDate: data.nextDueDate || computedNextDueDate,
    }
    onSubmit(finalData)
    reset()
    onClose()
  }

  const handleClose = () => {
    reset()
    setServiceSelectValue('')
    onClose()
  }

  const isOtherSelected = serviceSelectValue === VALUE_OTHER
  const canSubmitService = !isOtherSelected || (isOtherSelected && (description?.trim()?.length ?? 0) > 0)

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditing ? 'Editar Plano Preventivo' : 'Novo Plano Preventivo'}
      size="lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {/* Veículo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Veículo *</label>
          <select
            {...register('vehicleId', { required: 'Selecione um veículo' })}
            disabled={isEditing}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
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

        {/* Regra geral (só ao criar) */}
        {!isEditing && generalRules.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Usar regra geral</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white"
              value=""
              onChange={(e) => {
                const id = e.target.value
                if (id) {
                  const rule = generalRules.find((r) => r.id === id)
                  if (rule) applyGeneralRule(rule)
                }
              }}
            >
              <option value="">Nenhuma</option>
              {generalRules.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.service?.name ?? 'Serviço'} — {r.intervalKm != null ? `${Number(r.intervalKm).toLocaleString('pt-BR')} km` : ''} {r.intervalMonths ? ` / ${r.intervalMonths} meses` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Serviço */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Serviço *</label>
          <select
            value={serviceSelectValue}
            onChange={(e) => {
              const v = e.target.value
              setServiceSelectValue(v)
              setValue('serviceId', v === VALUE_OTHER || !v ? null : v)
              if (v && v !== VALUE_OTHER) setValue('description', '')
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-white"
          >
            <option value="">Selecione um serviço</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
            <option value={VALUE_OTHER}>Outro (cadastrar novo)</option>
          </select>
          {isOtherSelected && (
            <input
              {...register('description')}
              placeholder="Nome do novo serviço"
              className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            />
          )}
          {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>}
          {!canSubmitService && isOtherSelected && (
            <p className="text-xs text-amber-600 mt-1">Digite o nome do serviço para cadastrar.</p>
          )}
        </div>

        {/* Tipo de intervalo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de revisão *</label>
          <div className="flex gap-2">
            {(['km', 'time', 'both'] as const).map((key) => {
              const label = key === 'km' ? 'Por KM' : key === 'time' ? 'Por tempo' : 'KM e Tempo';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setIntervalType(key);
                    if (key === 'km') { setValue('intervalMonths', undefined); setValue('lastDate', ''); setValue('nextDueDate', ''); }
                    if (key === 'time') { setValue('intervalKm', undefined); setValue('lastKm', undefined); setValue('nextDueKm', undefined); }
                  }}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
                    intervalType === key
                      ? 'bg-gray-900 text-white border-gray-900'
                      : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Campos de KM */}
        {(intervalType === 'km' || intervalType === 'both') && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Intervalo (km) *</label>
              <input
                type="number"
                {...register('intervalKm', { valueAsNumber: true })}
                placeholder="Ex: 10000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Última revisão (km)</label>
              <input
                type="number"
                {...register('lastKm', { valueAsNumber: true })}
                placeholder="Km da última revisão"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
              />
            </div>
          </div>
        )}

        {/* Campos de Tempo */}
        {(intervalType === 'time' || intervalType === 'both') && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Intervalo (meses) *</label>
              <input
                type="number"
                {...register('intervalMonths', { valueAsNumber: true })}
                placeholder="Ex: 6"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Última revisão (data)</label>
              <input
                type="date"
                {...register('lastDate')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
              />
            </div>
          </div>
        )}

        {/* Próxima revisão (auto-calculada) */}
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm font-medium text-gray-700 mb-2">Próxima revisão (auto-calculada)</p>
          <div className={`grid gap-4 ${intervalType === 'both' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {(intervalType === 'km' || intervalType === 'both') && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Km</label>
                <input
                  type="number"
                  {...register('nextDueKm', { valueAsNumber: true })}
                  placeholder={computedNextDueKm ? String(computedNextDueKm) : 'Auto'}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>
            )}
            {(intervalType === 'time' || intervalType === 'both') && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Data</label>
                <input
                  type="date"
                  {...register('nextDueDate')}
                  defaultValue={computedNextDueDate}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
                />
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <Button type="button" variant="outline" icon={X} onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" icon={Save} disabled={isSubmitting || !canSubmitService}>
            {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Plano'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronRight, ChevronLeft, Send, Plus, MapPin, AlertTriangle } from 'lucide-react';
import type { ChecklistSection, ChecklistItemResult, ChecklistExecution, Vehicle, ChecklistInspectionType } from '@/types/vehicle';
import { ChecklistItemRow } from './ChecklistItemRow';
import { ChecklistPhotoGrid } from './ChecklistPhotoGrid';
import type { PhotoSlot } from './ChecklistPhotoGrid';
import { ChecklistSidebar } from './ChecklistSidebar';
import { ChecklistStepRevisao } from './ChecklistStepRevisao';
import type { WizardSectionState } from './ChecklistStepRevisao';
import { Button } from '@/components/ui/Button';
import { vehicleApi } from '@/services/vehicleApi';
import toast from 'react-hot-toast';

// Derive photo slots from section items that require a photo (dynamic from template)
function getPhotoSlotsForSection(section: ChecklistSection | null): PhotoSlot[] {
  if (!section?.items?.length) return [];
  return section.items
    .filter((item) => item.requiresPhoto)
    .map((item) => ({
      key: item.id,
      label: item.name,
      required: item.isRequired ?? false,
    }));
}

function initItems(sections: ChecklistSection[]): ChecklistItemResult[] {
  return sections.flatMap((section) =>
    section.items.map((item) => ({
      id: `item-${item.id}`,
      executionId: '',
      templateItemId: item.id,
      sectionId: section.id,
      sectionName: section.name,
      name: item.name,
      passed: null,
    }))
  );
}

interface ChecklistWizardProps {
  vehicle: Vehicle;
  driverId?: string;
  sections: ChecklistSection[];
  lastExecution?: ChecklistExecution | null;
  inspectionType?: ChecklistInspectionType;
  onClose: () => void;
  onComplete: () => void;
}

export const ChecklistWizard: React.FC<ChecklistWizardProps> = ({
  vehicle,
  driverId,
  sections,
  lastExecution,
  onClose,
  onComplete,
}) => {
  const totalSteps = sections.length + 1; // checklist steps + review
  const [currentStep, setCurrentStep] = useState(0);
  const [items, setItems] = useState<ChecklistItemResult[]>(() => initItems(sections));
  const [photos, setPhotos] = useState<Record<string, string | null>>({});
  const [photoFiles, setPhotoFiles] = useState<Record<string, File>>({});
  const [defectPhotoFiles, setDefectPhotoFiles] = useState<Record<string, File>>({});
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inlineInputs, setInlineInputs] = useState<Record<string, string>>({});

  // Geolocation state
  type LocationState = 'pre_prompt' | 'requesting' | 'granted' | 'denied';
  const [locationState, setLocationState] = useState<LocationState>('pre_prompt');
  const [startLocation, setStartLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [endLocation, setEndLocation] = useState<{ lat: number; lng: number } | null>(null);

  const requestLocation = useCallback(() => {
    setLocationState('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStartLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationState('granted');
      },
      () => {
        setLocationState('denied');
      },
      { timeout: 15000 }
    );
  }, []);

  // Se o browser já concedeu permissão, pula a tela de pré-prompt
  useEffect(() => {
    if (!navigator.permissions) return;
    navigator.permissions.query({ name: 'geolocation' as PermissionName }).then((result) => {
      if (result.state === 'granted') {
        requestLocation();
      } else if (result.state === 'denied') {
        setLocationState('denied');
      }
      // 'prompt' → mantém pre_prompt
    }).catch(() => { /* Permissions API indisponível */ });
  }, [requestLocation]);

  // Timer
  const startedAt = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const interval = setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)),
      1000
    );
    return () => clearInterval(interval);
  }, []);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => {
    return () => {
      Object.values(photosRef.current).forEach((url) => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const isReviewStep = currentStep === sections.length;
  const currentSection = !isReviewStep ? sections[currentStep] : null;
  const currentItems = currentSection
    ? items.filter((i) => i.sectionId === currentSection.id)
    : [];

  const currentPhotoSlots: PhotoSlot[] = getPhotoSlotsForSection(currentSection);

  const currentPhotoValues: Record<string, string | null> = {};
  if (currentSection) {
    for (const slot of currentPhotoSlots) {
      const key = `${currentSection.id}-${slot.key}`;
      currentPhotoValues[slot.key] = photos[key] ?? null;
    }
  }

  const requiredPhotosDone =
    currentSection === null ||
    currentPhotoSlots
      .filter((s) => s.required)
      .every((s) => !!photos[`${currentSection.id}-${s.key}`]);

  const updateItem = useCallback((updated: ChecklistItemResult) => {
    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  }, []);

  const handlePhotoChange = useCallback(
    (key: string, file: File) => {
      if (!currentSection) return;
      const fullKey = `${currentSection.id}-${key}`;
      const url = URL.createObjectURL(file);
      setPhotos((prev) => ({ ...prev, [fullKey]: url }));
      setPhotoFiles((prev) => ({ ...prev, [fullKey]: file }));
    },
    [currentSection]
  );

  const addInlineItem = (sectionId: string) => {
    const name = (inlineInputs[sectionId] ?? '').trim();
    if (!name) return;
    const sectionName = sections.find((s) => s.id === sectionId)?.name;
    const newItem: ChecklistItemResult = {
      id: `inline-${Date.now()}`,
      executionId: '',
      sectionId,
      ...(sectionName !== undefined ? { sectionName } : {}),
      name,
      passed: null,
    };
    setItems((prev) => [...prev, newItem]);
    setInlineInputs((prev) => ({ ...prev, [sectionId]: '' }));
  };

  const handleDefectPhotoFile = useCallback((itemId: string, file: File) => {
    setDefectPhotoFiles((prev) => ({ ...prev, [itemId]: file }));
  }, []);
  const handleClearDefectPhoto = useCallback((itemId: string) => {
    setDefectPhotoFiles((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Capture end location before submitting
      let finalEndLocation = endLocation;
      if (!finalEndLocation) {
        finalEndLocation = await new Promise<{ lat: number; lng: number } | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve(null),
            { timeout: 10000 }
          );
        });
        setEndLocation(finalEndLocation);
      }

      const execution = await vehicleApi.createChecklistExecution({
        vehicleId: vehicle.id,
        driverId,
        items: items.map((i) => ({
          sectionId: i.sectionId,
          sectionName: i.sectionName,
          name: i.name,
          templateItemId: i.templateItemId,
          passed: i.passed,
          description: i.description,
        })),
        notes: notes.trim() || undefined,
        durationSeconds: elapsed,
        ...(startLocation ? { startLatitude: startLocation.lat, startLongitude: startLocation.lng } : {}),
        ...(finalEndLocation ? { endLatitude: finalEndLocation.lat, endLongitude: finalEndLocation.lng } : {}),
      });

      const getPhotoLabel = (fullKey: string): string => {
        const dash = fullKey.indexOf('-');
        const sectionId = dash > 0 ? fullKey.slice(0, dash) : fullKey;
        const slotKey = dash > 0 ? fullKey.slice(dash + 1) : '';
        const section = sections.find((s) => s.id === sectionId);
        const slots = getPhotoSlotsForSection(section ?? null);
        const slot = slots.find((s) => s.key === slotKey);
        const sectionName = section?.name ?? sectionId;
        const slotLabel = slot?.label ?? slotKey;
        return slotLabel ? `${sectionName} – ${slotLabel}` : sectionName;
      };

      // Fotos obrigatórias por slot (legenda: Exterior – Frente, etc.)
      const requiredEntries = Object.entries(photoFiles);
      let failedCount = 0;
      if (requiredEntries.length > 0) {
        const results = await Promise.allSettled(
          requiredEntries.map(([fullKey, file]) =>
            vehicleApi.uploadFileForInspection(file, execution.id, getPhotoLabel(fullKey))
          )
        );
        failedCount += results.filter((r) => r.status === 'rejected').length;
      }

      // Fotos de itens (legenda: Obs. – [nome do item])
      const defectEntries = items
        .filter((i) => !!defectPhotoFiles[i.id])
        .map((i) => ({ item: i, file: defectPhotoFiles[i.id]! }));
      const defectFileIds: Record<string, string> = {};
      if (defectEntries.length > 0) {
        const defectResults = await Promise.allSettled(
          defectEntries.map(({ item, file }) =>
            vehicleApi.uploadFileForInspection(file, execution.id, `Obs. – ${item.name}`).then((r) => ({ itemId: item.id, fileId: r.id }))
          )
        );
        for (const r of defectResults) {
          if (r.status === 'fulfilled') defectFileIds[r.value.itemId] = r.value.fileId;
          else failedCount += 1;
        }
        if (Object.keys(defectFileIds).length > 0) {
          const stepsData = {
            items: items.map((i) => ({
              sectionId: i.sectionId,
              name: i.name,
              templateItemId: i.templateItemId,
              passed: i.passed,
              description: i.description,
              evidenceFileId: defectFileIds[i.id],
            })),
            requiredPhotos: {} as Record<string, string>,
          };
          await vehicleApi.updateChecklistExecutionStepsData(execution.id, stepsData);
        }
      }

      if (failedCount > 0) {
        toast.error(`${failedCount} foto(s) não puderam ser enviadas. O restante foi salvo.`);
      }
      toast.success('Checklist enviado com sucesso!');
      onComplete();
    } catch (e: unknown) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao enviar checklist');
    } finally {
      setSubmitting(false);
    }
  };

  const sectionStates: WizardSectionState[] = sections.map((section) => ({
    section,
    items: items.filter((i) => i.sectionId === section.id),
  }));

  const stepLabels = [...sections.map((s) => s.name), 'Revisão'];

  // Portal + lock scroll: evita wizard ser cortado pelo overflow do layout e cobre toda a tela
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Pre-permission screen
  if (locationState === 'pre_prompt') {
    return createPortal(
      <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white px-8"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-6">
          <MapPin className="w-8 h-8 text-blue-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 text-center mb-3">Localização necessária</h2>
        <p className="text-sm text-gray-500 text-center mb-8 max-w-xs">
          Precisamos registrar a localização onde o checklist foi realizado. A permissão é obrigatória para continuar.
        </p>
        <button
          type="button"
          onClick={requestLocation}
          className="w-full max-w-xs py-3 px-6 bg-gray-900 text-white font-semibold rounded-xl hover:bg-black transition-colors"
        >
          Permitir localização
        </button>
        <button type="button" onClick={onClose} className="mt-4 text-sm text-gray-400 hover:text-gray-600 transition-colors">
          Cancelar
        </button>
      </div>,
      document.body
    );
  }

  // Requesting screen
  if (locationState === 'requesting') {
    return createPortal(
      <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white px-8"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-6 animate-pulse">
          <MapPin className="w-8 h-8 text-blue-600" />
        </div>
        <p className="text-sm text-gray-500 text-center">Obtendo localização...</p>
      </div>,
      document.body
    );
  }

  // Denied screen
  if (locationState === 'denied') {
    return createPortal(
      <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white px-8"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-6">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 text-center mb-3">Permissão negada</h2>
        <p className="text-sm text-gray-500 text-center mb-8 max-w-xs">
          A localização é obrigatória para realizar o checklist. Habilite nas configurações do seu navegador e tente novamente.
        </p>
        <button
          type="button"
          onClick={requestLocation}
          className="w-full max-w-xs py-3 px-6 bg-gray-900 text-white font-semibold rounded-xl hover:bg-black transition-colors"
        >
          Tentar novamente
        </button>
        <button type="button" onClick={onClose} className="mt-4 text-sm text-gray-400 hover:text-gray-600 transition-colors">
          Cancelar
        </button>
      </div>,
      document.body
    );
  }

  const wizardContent = (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-white"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      {/* Header - padding extra no topo para não cortar; safe-area já aplicada no container */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 px-4 sm:px-6 pt-5 pb-4 sm:py-5 border-b border-gray-200 bg-white flex-shrink-0">
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-gray-900 text-lg sm:text-xl">Inspeção do veículo</h2>
          <p className="text-sm text-gray-500 truncate mt-0.5">
            {vehicle.plate} — {vehicle.brand} {vehicle.model}
          </p>
        </div>

        {/* Step tabs */}
        <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
          {stepLabels.map((label, idx) => (
            <React.Fragment key={label}>
              <button
                type="button"
                onClick={() => setCurrentStep(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  idx === currentStep
                    ? 'bg-gray-900 text-white'
                    : idx < currentStep
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {label}
              </button>
              {idx < stepLabels.length - 1 && (
                <ChevronRight className="w-3 h-3 text-gray-300 flex-shrink-0 hidden sm:block" />
              )}
            </React.Fragment>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors flex-shrink-0"
          title="Fechar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile step indicator */}
      <div className="sm:hidden px-4 py-2 bg-gray-50 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-700">
          Passo {currentStep + 1} de {totalSteps}: {stepLabels[currentStep]}
        </p>
        <div className="flex gap-1 mt-1.5">
          {stepLabels.map((_, idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx <= currentStep ? 'bg-gray-900' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
          {isReviewStep ? (
            <ChecklistStepRevisao
              sections={sectionStates}
              notes={notes}
              onNotesChange={setNotes}
              onEditStep={setCurrentStep}
              timer={elapsed}
            />
          ) : currentSection ? (
            <div className="flex gap-6 items-start">
              {/* Main content */}
              <div className="flex-1 space-y-5 min-w-0">
                {/* Photos */}
                {currentPhotoSlots.length > 0 && (
                  <ChecklistPhotoGrid
                    slots={currentPhotoSlots}
                    values={currentPhotoValues}
                    onChange={handlePhotoChange}
                  />
                )}

                {/* Items */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Itens de verificação
                  </p>
                  <div className="space-y-2">
                    {currentItems.map((item) => (
                      <ChecklistItemRow
                        key={item.id}
                        item={item}
                        onUpdate={updateItem}
                        onDefectPhotoFile={handleDefectPhotoFile}
                        onClearDefectPhoto={handleClearDefectPhoto}
                      />
                    ))}
                  </div>

                  {/* Add inline item */}
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                    <input
                      type="text"
                      placeholder="+ Adicionar item personalizado..."
                      value={inlineInputs[currentSection.id] ?? ''}
                      onChange={(e) =>
                        setInlineInputs((prev) => ({
                          ...prev,
                          [currentSection.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addInlineItem(currentSection.id);
                      }}
                      className="flex-1 text-sm px-3 py-2 border border-dashed border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark bg-transparent"
                    />
                    {(inlineInputs[currentSection.id] ?? '').trim() && (
                      <button
                        type="button"
                        onClick={() => addInlineItem(currentSection.id)}
                        className="flex-shrink-0 p-2 rounded-lg bg-gray-900 text-white hover:bg-black transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Sidebar (hidden on small screens) */}
              <div className="w-56 flex-shrink-0 hidden lg:block">
                <ChecklistSidebar lastExecution={lastExecution} />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Footer navigation */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white flex-shrink-0">
        <Button
          type="button"
          variant="outline"
          icon={ChevronLeft}
          onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
          disabled={currentStep === 0}
        >
          Anterior
        </Button>

        {!requiredPhotosDone && !isReviewStep && (
          <p className="text-xs text-amber-600 font-medium">
            Adicione as fotos obrigatórias para continuar
          </p>
        )}

        {isReviewStep ? (
          <Button
            type="button"
            variant="primary"
            icon={Send}
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Enviando...' : 'Finalizar e Enviar'}
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            icon={ChevronRight}
            iconPosition="right"
            onClick={() => setCurrentStep((s) => Math.min(totalSteps - 1, s + 1))}
            disabled={!requiredPhotosDone}
          >
            Próximo
          </Button>
        )}
      </div>
    </div>
  );

  return createPortal(wizardContent, document.body);
};

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Wrench, XCircle, CheckCircle, Clock,
  Car, ClipboardList, AlertTriangle, Camera, FileImage,
  BarChart2, Calendar, Printer, Eye, MapPin,
  ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { vehicleApi } from '../services/vehicleApi';
import type { ChecklistExecution, ChecklistItemResult } from '../types/vehicle';
import toast from 'react-hot-toast';

const SECTION_LABELS: Record<string, string> = {
  exterior: 'Exterior',
  mecanica: 'Mecânica',
  geral: 'Geral',
};

const SECTION_ICONS: Record<string, React.ElementType> = {
  exterior: Car,
  mecanica: Wrench,
  geral: ClipboardList,
};

function groupItemsBySection(items: ChecklistItemResult[]): Array<{ sectionId: string; label: string; items: ChecklistItemResult[] }> {
  const bySection = new Map<string, ChecklistItemResult[]>();
  for (const item of items) {
    const list = bySection.get(item.sectionId) ?? [];
    list.push(item);
    bySection.set(item.sectionId, list);
  }
  return Array.from(bySection.entries()).map(([sectionId, itemsList]) => ({
    sectionId,
    label: itemsList[0]?.sectionName ?? SECTION_LABELS[sectionId] ?? sectionId,
    items: itemsList,
  }));
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export const JapFleetChecklistDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ChecklistExecution | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingOs, setCreatingOs] = useState(false);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loadingViewId, setLoadingViewId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewItemMap, setReviewItemMap] = useState<Record<string, boolean | null>>({});

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    vehicleApi.getChecklistExecution(id).then((data) => {
      if (!cancelled) setExecution(data ?? null);
    }).catch(() => {
      if (!cancelled) setExecution(null);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    if (!execution) return;
    const attachmentIds = (execution.attachments ?? []).map((a) => a.id);
    const evidenceIds = (execution.items ?? []).map((i) => i.evidenceFileId).filter(Boolean) as string[];
    const allIds = Array.from(new Set([...attachmentIds, ...evidenceIds]));
    if (allIds.length === 0) return;
    let cancelled = false;
    const load = async () => {
      const next = await vehicleApi.getSignedUrls(allIds);
      if (!cancelled && Object.keys(next).length > 0) setPhotoUrls((prev) => ({ ...prev, ...next }));
    };
    load();
    return () => { cancelled = true; };
  }, [execution?.id, execution?.attachments, execution?.items]);

  const handleCreateMaintenance = async () => {
    if (!id) return;
    setCreatingOs(true);
    try {
      await vehicleApi.createMaintenanceFromChecklist(id);
      toast.success('Ordem de serviço criada com sucesso.');
      navigate('/japfleet/maintenance');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao criar ordem de serviço');
    } finally {
      setCreatingOs(false);
    }
  };

  const handleReview = async (action: 'approve' | 'reject') => {
    if (!id || !execution) return;
    setReviewSubmitting(true);
    try {
      const items = execution.items.map((item) => ({
        sectionId: item.sectionId,
        name: item.name,
        passed: reviewItemMap[item.id] ?? null,
        description: item.description,
      }));
      const updated = await vehicleApi.reviewChecklistExecution(id, {
        action,
        notes: reviewNotes.trim() || undefined,
        items,
      });
      setExecution(updated);
      setReviewNotes('');
      setReviewItemMap({});
      toast.success(action === 'approve' ? 'Inspeção aprovada.' : 'Inspeção reprovada.');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao revisar');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleViewFile = (fileId: string) => {
    setLoadingViewId(fileId);
    vehicleApi.viewFile(fileId).catch((err: Error) => toast.error(err?.message || 'Erro ao abrir arquivo')).finally(() => setLoadingViewId(null));
  };

  const sections = useMemo(() => (execution ? groupItemsBySection(execution.items) : []), [execution]);
  const total = execution?.items.length ?? 0;
  const passedCount = execution?.items.filter((i) => i.passed === true).length ?? 0;

  const isPendingReview = execution?.reviewStatus === 'PENDING_REVIEW';
  const reviewEvaluatedCount = Object.values(reviewItemMap).filter((v) => v !== null).length;
  const reviewPassedCount = Object.values(reviewItemMap).filter((v) => v === true).length;
  const reviewScore = total > 0 ? Math.round((reviewPassedCount / total) * 100) : 0;

  const failures = useMemo(() => {
    if (!execution) return [];
    if (isPendingReview) return execution.items.filter((i) => reviewItemMap[i.id] === false);
    return execution.items.filter((i) => i.passed === false);
  }, [execution, isPendingReview, reviewItemMap]);

  const defectPhotos = useMemo(() => {
    const atts = execution?.attachments ?? [];
    return failures
      .filter((f) => f.evidenceFileId)
      .map((f) => {
        const att = atts.find((a) => a.id === f.evidenceFileId);
        return { itemName: f.name, fileId: f.evidenceFileId!, originalName: att?.originalName ?? '' };
      });
  }, [execution?.attachments, failures]);

  const generalAttachmentIds = useMemo(() => new Set(failures.map((f) => f.evidenceFileId).filter(Boolean)), [failures]);
  const generalAttachments = useMemo(
    () => (execution?.attachments ?? []).filter((a) => !generalAttachmentIds.has(a.id)),
    [execution?.attachments, generalAttachmentIds]
  );

  // Combined list of all lightbox-eligible images (defect photos first, then gallery)
  const allImages = useMemo(() => {
    const result: { url: string; label: string }[] = [];
    for (const { itemName, fileId } of defectPhotos) {
      const url = photoUrls[fileId];
      if (url) result.push({ url, label: itemName });
    }
    for (const a of generalAttachments) {
      if (a.mimeType?.startsWith('image/') && photoUrls[a.id]) {
        result.push({ url: photoUrls[a.id]!, label: a.label || a.originalName });
      }
    }
    return result;
  }, [defectPhotos, generalAttachments, photoUrls]);

  const openLightbox = useCallback((url: string) => {
    const idx = allImages.findIndex((img) => img.url === url);
    if (idx >= 0) {
      setLightboxIndex(idx);
      setLightboxOpen(true);
    }
  }, [allImages]);

  const closeLightbox = useCallback(() => setLightboxOpen(false), []);

  const prevImage = useCallback(() => setLightboxIndex((i) => Math.max(0, i - 1)), []);
  const nextImage = useCallback(() => setLightboxIndex((i) => Math.min(allImages.length - 1, i + 1)), [allImages.length]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, closeLightbox, prevImage, nextImage]);

  const handlePrint = useCallback(() => {
    if (!execution) return;
    // Validate early — window.open happens after HTML is built
    let blobUrl = '';

    const colorHex = execution.score >= 90 ? '#16a34a' : execution.score >= 70 ? '#f97316' : '#dc2626';
    const isApp = failures.length === 0;
    const inspDate = new Date(execution.startedAt);
    const dShort = inspDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    const dTime = inspDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dur = execution.durationSeconds ?? 0;

    const sectionsHTML = sections.map(({ label, items: si }) => `
      <div class="section-card">
        <div class="section-header">
          <strong>${escapeHtml(label)}</strong>
          <span>${si.length} ${si.length === 1 ? 'item' : 'itens'}</span>
        </div>
        ${si.map((item) => `
          <div class="item-row${item.passed === false ? ' item-fail' : ''}">
            <span class="item-icon">${item.passed === true ? '✓' : item.passed === false ? '✗' : '○'}</span>
            <span class="item-name${item.passed === true ? ' ok' : item.passed === false ? ' fail' : ''}">${escapeHtml(item.name)}</span>
            ${item.passed === false ? '<span class="badge-fail">Falha</span>' : ''}
            ${item.description?.trim() && item.passed === false
              ? `<div class="item-desc">${escapeHtml(item.description.trim())}</div>`
              : ''}
          </div>
        `).join('')}
      </div>
    `).join('');

    const failuresHTML = failures.map((f) => `
      <div class="failure-item">
        <strong>${escapeHtml(f.name)}</strong>
        ${f.description?.trim() ? `<p>${escapeHtml(f.description.trim())}</p>` : ''}
      </div>
    `).join('');

    const defectPhotosHTML = defectPhotos.map(({ itemName, fileId }) => {
      const url = photoUrls[fileId];
      if (!url) return '';
      return `
        <div class="photo-item">
          <img src="${url}" alt="${escapeHtml(itemName)}" />
          <p>${escapeHtml(itemName)}</p>
        </div>
      `;
    }).join('');

    const galleryHTML = generalAttachments
      .filter((a) => a.mimeType?.startsWith('image/') && photoUrls[a.id])
      .map((a) => `
        <div class="photo-item">
          <img src="${photoUrls[a.id]}" alt="${escapeHtml(a.label || a.originalName)}" />
          <p>${escapeHtml(a.label || a.originalName)}</p>
        </div>
      `).join('');

    const notesHTML = execution.notes
      ? `<section><h2>Observações</h2><p class="notes">${escapeHtml(execution.notes)}</p></section>`
      : '';

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Relatório de Inspeção — ${escapeHtml(execution.vehicle?.plate ?? '')}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; font-size: 14px; color: #111; padding: 32px; background: #fff; }
    @media print { body { padding: 16px; } @page { margin: 1.5cm; } }
    h1 { font-size: 22px; font-weight: 700; }
    h2 { font-size: 15px; font-weight: 700; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px; }
    .header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
    .header-right { text-align: right; font-size: 13px; color: #555; }
    .header-right p { margin-top: 4px; }
    .badge { display: inline-block; margin-top: 6px; padding: 3px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid; }
    .badge-approved { background: #dcfce7; color: #15803d; border-color: #bbf7d0; }
    .badge-failed { background: #fee2e2; color: #b91c1c; border-color: #fca5a5; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
    .kpi-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 16px; }
    .kpi-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6b7280; letter-spacing: 0.06em; }
    .kpi-value { font-size: 22px; font-weight: 700; margin-top: 4px; color: #111; }
    .kpi-sub { font-size: 11px; color: #9ca3af; margin-top: 2px; }
    section { margin-top: 28px; }
    .section-card { border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; margin-bottom: 16px; }
    .section-header { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; background: #f9fafb; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
    .section-header span { font-size: 11px; color: #6b7280; }
    .item-row { padding: 9px 16px; border-bottom: 1px solid #f3f4f6; }
    .item-row:last-child { border-bottom: none; }
    .item-row.item-fail { background: #fff5f5; }
    .item-icon { margin-right: 8px; font-size: 13px; }
    .item-name.ok { color: #16a34a; }
    .item-name.fail { color: #dc2626; font-weight: 600; }
    .badge-fail { float: right; font-size: 11px; color: #dc2626; font-weight: 700; background: #fee2e2; padding: 1px 8px; border-radius: 4px; }
    .item-desc { margin: 6px 0 0 22px; padding: 8px 12px; background: #fff; border: 1px solid #fca5a5; border-radius: 4px; font-size: 12px; color: #555; }
    .failure-item { padding: 12px 16px; border-left: 3px solid #dc2626; background: #fff5f5; margin-bottom: 10px; border-radius: 4px; }
    .failure-item p { margin-top: 4px; color: #555; font-size: 13px; }
    .photos-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px; }
    .photo-item { text-align: center; }
    .photo-item img { width: 180px; height: 180px; object-fit: cover; border-radius: 8px; display: block; }
    .photo-item p { margin-top: 5px; font-size: 11px; color: #555; max-width: 180px; }
    .gallery-grid .photo-item img { width: 140px; height: 140px; }
    .notes { font-size: 13px; color: #374151; white-space: pre-wrap; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Relatório de Inspeção</h1>
      <span class="badge ${isApp ? 'badge-approved' : 'badge-failed'}">${isApp ? 'Aprovado' : 'Com falhas'}</span>
    </div>
    <div class="header-right">
      <p><strong>${escapeHtml(execution.vehicle?.plate ?? '')} — ${escapeHtml(execution.vehicle?.brand ?? '')} ${escapeHtml(execution.vehicle?.model ?? '')}</strong></p>
      ${execution.driverName ? `<p>${escapeHtml(execution.driverName)}</p>` : ''}
      <p>${escapeHtml(dShort)} às ${escapeHtml(dTime)}</p>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <p class="kpi-label">Pontuação</p>
      <p class="kpi-value" style="color:${colorHex}">${execution.score}%</p>
    </div>
    <div class="kpi-card">
      <p class="kpi-label">Itens Aprovados</p>
      <p class="kpi-value">${passedCount} <span style="font-size:15px;font-weight:400;color:#9ca3af;">/ ${total}</span></p>
    </div>
    <div class="kpi-card">
      <p class="kpi-label">Duração</p>
      <p class="kpi-value">${dur > 0 ? `${Math.floor(dur / 60)}m ${dur % 60}s` : '—'}</p>
    </div>
    <div class="kpi-card">
      <p class="kpi-label">Data da Inspeção</p>
      <p class="kpi-value" style="font-size:17px;">${escapeHtml(dShort)}</p>
      <p class="kpi-sub">${escapeHtml(dTime)}</p>
    </div>
  </div>

  <section>
    <h2>Itens Verificados</h2>
    ${sectionsHTML}
  </section>

  ${failures.length > 0 ? `
  <section>
    <h2 style="color:#dc2626;">Falhas Encontradas</h2>
    ${failuresHTML}
  </section>` : ''}

  ${defectPhotosHTML ? `
  <section>
    <h2>Fotos dos Defeitos</h2>
    <div class="photos-grid">${defectPhotosHTML}</div>
  </section>` : ''}

  ${galleryHTML ? `
  <section>
    <h2>Galeria da Inspeção</h2>
    <div class="photos-grid gallery-grid">${galleryHTML}</div>
  </section>` : ''}

  ${notesHTML}

  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { window.print(); }, 400);
    });
  </script>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    blobUrl = URL.createObjectURL(blob);
    const printWindow = window.open(blobUrl, '_blank');
    if (!printWindow) {
      URL.revokeObjectURL(blobUrl);
      toast.error('Pop-up bloqueado. Permita pop-ups para imprimir.');
      return;
    }
    // Revoke after enough time for the window to load and trigger print
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  }, [execution, failures, sections, defectPhotos, generalAttachments, photoUrls, passedCount, total]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-gray-300 border-t-gray-900" />
      </div>
    );
  }

  if (!execution) {
    return (
      <div className="space-y-4">
        <p className="text-gray-600">Inspeção não encontrada.</p>
        <Button variant="outline" icon={ArrowLeft} onClick={() => navigate('/japfleet/checklist')}>
          Voltar ao Checklist
        </Button>
      </div>
    );
  }

  const inspectionDate = new Date(execution.startedAt);
  const dateShort = inspectionDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeFormatted = inspectionDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const score = execution.score;
  const scoreColor = isPendingReview ? 'text-gray-400' : score >= 90 ? 'text-green-600' : score >= 70 ? 'text-orange-500' : 'text-red-600';
  const scoreIconBg = isPendingReview ? 'bg-gray-100' : score >= 90 ? 'bg-green-100' : score >= 70 ? 'bg-orange-100' : 'bg-red-100';
  const scoreIconColor = isPendingReview ? 'text-gray-400' : score >= 90 ? 'text-green-600' : score >= 70 ? 'text-orange-500' : 'text-red-600';

  const durationSecs = execution.durationSeconds ?? 0;
  const durationMin = Math.floor(durationSecs / 60);
  const durationSec = durationSecs % 60;

  const currentImage = allImages[lightboxIndex];

  return (
    <div className="space-y-6">

      {/* Lightbox */}
      {lightboxOpen && currentImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={closeLightbox}
        >
          {/* Close */}
          <button
            className="absolute top-4 right-4 text-white/70 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
            onClick={closeLightbox}
          >
            <X className="w-6 h-6" />
          </button>

          {/* Prev */}
          {lightboxIndex > 0 && (
            <button
              className="absolute left-4 text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              onClick={(e) => { e.stopPropagation(); prevImage(); }}
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
          )}

          {/* Image */}
          <div
            className="max-w-5xl w-full px-16 flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentImage.url}
              alt={currentImage.label}
              className="max-h-[80vh] max-w-full object-contain rounded-lg shadow-2xl"
            />
            <div className="mt-4 flex items-center gap-4 text-white/80 text-sm">
              <span className="font-medium">{currentImage.label}</span>
              {allImages.length > 1 && (
                <span className="text-white/40">{lightboxIndex + 1} / {allImages.length}</span>
              )}
            </div>
            {/* Dots */}
            {allImages.length > 1 && (
              <div className="mt-3 flex gap-1.5">
                {allImages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setLightboxIndex(i)}
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${i === lightboxIndex ? 'bg-white' : 'bg-white/30 hover:bg-white/60'}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Next */}
          {lightboxIndex < allImages.length - 1 && (
            <button
              className="absolute right-4 text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              onClick={(e) => { e.stopPropagation(); nextImage(); }}
            >
              <ChevronRight className="w-7 h-7" />
            </button>
          )}
        </div>
      )}

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
          <button
            onClick={() => navigate('/japfleet/checklist')}
            className="hover:text-gray-800 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            Voltar
          </button>
          <span>/</span>
          <span>Checklist</span>
          <span>/</span>
          <span className="text-gray-800 font-medium">Detalhes</span>
        </div>
        {execution.reviewStatus && (
          <span
            className={`inline-block px-2.5 py-0.5 rounded text-xs font-medium mb-2 ${
              execution.reviewStatus === 'APPROVED'
                ? 'bg-green-100 text-green-800'
                : execution.reviewStatus === 'REJECTED'
                ? 'bg-red-100 text-red-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {execution.reviewStatus === 'PENDING_REVIEW' && 'Pendente de revisão'}
            {execution.reviewStatus === 'APPROVED' && 'Aprovado'}
            {execution.reviewStatus === 'REJECTED' && 'Reprovado'}
          </span>
        )}
        {isPendingReview && (
          <div className="mt-4 mb-6 p-4 rounded-lg border border-neutral-200 bg-neutral-50 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-neutral-900">Revisar inspeção</h4>
              <span className="text-xs text-gray-500">
                {reviewEvaluatedCount}/{total} avaliados
                {reviewEvaluatedCount > 0 && (
                  <span className="ml-2 font-semibold text-gray-700">{reviewScore}%</span>
                )}
              </span>
            </div>
            {reviewEvaluatedCount < total && (
              <p className="text-xs text-amber-600">
                Avalie os itens abaixo antes de aprovar ou reprovar.
              </p>
            )}
            <textarea
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Observações (opcional)"
              className="w-full rounded border border-neutral-200 px-3 py-2 text-sm min-h-[80px]"
            />
            <div className="flex gap-2">
              <Button
                variant="success"
                onClick={() => handleReview('approve')}
                disabled={reviewSubmitting}
              >
                Aprovar
              </Button>
              <Button
                variant="outline"
                onClick={() => handleReview('reject')}
                disabled={reviewSubmitting}
                className="border-red-200 text-red-700 hover:bg-red-50"
              >
                Reprovar
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">Detalhe da Inspeção</h1>
              {!isPendingReview && (
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                failures.length === 0
                  ? 'bg-green-100 text-green-700 border-green-200'
                  : 'bg-red-100 text-red-700 border-red-200'
              }`}>
                {failures.length === 0 ? 'Sem falhas' : 'Com falhas'}
              </span>
            )}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              {execution.vehicle?.plate} — {execution.vehicle?.brand} {execution.vehicle?.model}
              {execution.driverName && ` • ${execution.driverName}`}
            </p>
          </div>
          <div className="flex-shrink-0">
            <Button variant="outline" icon={Printer} onClick={handlePrint}>
              Imprimir
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Pontuação</p>
            <p className={`text-2xl font-bold mt-1 ${scoreColor}`}>{isPendingReview ? '—' : `${score}%`}</p>
            {isPendingReview && <p className="text-xs text-gray-400 mt-0.5">Aguardando revisão</p>}
          </div>
          <div className={`w-10 h-10 rounded-full ${scoreIconBg} flex items-center justify-center`}>
            <BarChart2 className={`w-5 h-5 ${scoreIconColor}`} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Itens Aprovados</p>
            {isPendingReview ? (
              <>
                <p className="text-2xl font-bold text-gray-400 mt-1">—</p>
                <p className="text-xs text-gray-400 mt-0.5">Aguardando revisão</p>
              </>
            ) : (
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {passedCount} <span className="text-base font-normal text-gray-400">/ {total}</span>
              </p>
            )}
          </div>
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Duração</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {durationSecs > 0 ? `${durationMin}m ${durationSec}s` : '—'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <Clock className="w-5 h-5 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Data da Inspeção</p>
            <p className="text-lg font-bold text-gray-900 mt-1">{dateShort}</p>
            <p className="text-xs text-gray-400">{timeFormatted}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-gray-600" />
          </div>
        </div>
      </div>

      {/* Main content: 2-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: section cards */}
        <div className="lg:col-span-2 space-y-6">
          {sections.map(({ sectionId, label, items: sectionItems }) => {
            const SectionIcon = SECTION_ICONS[sectionId] ?? ClipboardList;
            return (
              <div key={sectionId} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                    <SectionIcon className="w-4 h-4 text-gray-400" />
                    {label}
                  </h3>
                  <span className="text-xs font-medium px-2 py-1 bg-gray-200 rounded text-gray-600">
                    {sectionItems.length} {sectionItems.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                <div className="divide-y divide-gray-100">
                  {sectionItems.map((item) => {
                    const reviewedPassed = reviewItemMap[item.id];
                    const effectivePassed = isPendingReview ? reviewedPassed : item.passed;

                    if (isPendingReview) {
                      const itemPhotoUrl = item.evidenceFileId ? photoUrls[item.evidenceFileId] : undefined;
                      return (
                        <div key={item.id} className={`px-4 py-3 transition-colors ${
                          reviewedPassed === false ? 'bg-red-50/50' : reviewedPassed === true ? 'bg-green-50/50' : ''
                        }`}>
                          <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <span className="text-sm font-medium text-gray-800">{item.name}</span>
                              {item.description?.trim() && (
                                <p className="text-xs text-gray-500 mt-0.5 italic">{item.description.trim()}</p>
                              )}
                              {itemPhotoUrl && (
                                <img
                                  src={itemPhotoUrl}
                                  alt={`Foto: ${item.name}`}
                                  className="mt-2 w-20 h-20 object-cover rounded-lg border border-gray-200 cursor-pointer"
                                  onClick={() => openLightbox(itemPhotoUrl)}
                                />
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => setReviewItemMap((prev) => ({ ...prev, [item.id]: true }))}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                  reviewedPassed === true
                                    ? 'bg-green-500 text-white'
                                    : 'bg-white border border-gray-300 text-gray-600 hover:bg-green-50 hover:border-green-300'
                                }`}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                PASSOU
                              </button>
                              <button
                                type="button"
                                onClick={() => setReviewItemMap((prev) => ({ ...prev, [item.id]: false }))}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                  reviewedPassed === false
                                    ? 'bg-red-500 text-white'
                                    : 'bg-white border border-gray-300 text-gray-600 hover:bg-red-50 hover:border-red-300'
                                }`}
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                FALHOU
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return effectivePassed === false ? (
                      <div key={item.id} className="px-6 py-4 bg-red-50/50">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                            <span className="text-sm font-bold text-gray-800">{item.name}</span>
                          </div>
                          <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded flex-shrink-0">
                            Falha
                          </span>
                        </div>
                        {item.description?.trim() && (
                          <div className="ml-8 p-3 bg-white rounded border border-gray-200 text-sm text-gray-600">
                            {item.description.trim()}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div key={item.id} className="px-6 py-4 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                        {effectivePassed === true
                          ? <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          : <span className="w-5 h-5 rounded-full border-2 border-gray-300 flex-shrink-0" />
                        }
                        <span className="text-sm font-medium text-gray-700">{item.name}</span>
                        {item.description?.trim() && (
                          <span className="text-xs text-gray-400 italic truncate">{item.description.trim()}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Observações */}
          {execution.notes && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Observações</p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{execution.notes}</p>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">

          {/* Localização */}
          {(execution.startLocation || execution.endLocation) && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-blue-500" />
                Localização
              </h3>
              <div className="space-y-3">
                {execution.startLocation && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Início</p>
                    <a
                      href={`https://www.google.com/maps?q=${execution.startLocation.lat},${execution.startLocation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-500" />
                      <span>{execution.startLocation.address || `${execution.startLocation.lat}, ${execution.startLocation.lng}`}</span>
                    </a>
                  </div>
                )}
                {execution.endLocation && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Fim</p>
                    <a
                      href={`https://www.google.com/maps?q=${execution.endLocation.lat},${execution.endLocation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                      <span>{execution.endLocation.address || `${execution.endLocation.lat}, ${execution.endLocation.lng}`}</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Falhas encontradas */}
          {failures.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 border-l-4 border-l-red-500 p-6">
              <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                {isPendingReview ? 'Falhas em avaliação' : 'Falhas Encontradas'}
              </h3>
              <ul className="space-y-3 mb-6">
                {failures.map((f) => (
                  <li key={f.id} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1.5 flex-shrink-0" />
                    <div>
                      <span className="font-medium block">{f.name}</span>
                      {f.description?.trim() && (
                        <span className="text-gray-500 text-xs">Observação: {f.description.trim()}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {isPendingReview ? (
                <p className="text-xs text-gray-400">Aprove ou reprove a inspeção para criar uma OS.</p>
              ) : (
                <Button
                  variant="success"
                  icon={Wrench}
                  className="w-full justify-center"
                  onClick={handleCreateMaintenance}
                  disabled={creatingOs}
                >
                  {creatingOs ? 'Criando...' : 'Criar Ordem de Serviço'}
                </Button>
              )}
            </div>
          )}

          {/* Fotos dos defeitos */}
          {defectPhotos.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
                <Camera className="w-5 h-5 text-red-500" />
                Fotos dos Defeitos
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {defectPhotos.map(({ itemName, fileId }) => {
                  const url = photoUrls[fileId];
                  return (
                    <div key={fileId} className="relative group">
                      <div
                        className={`aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-red-200 ${url ? 'cursor-pointer' : ''}`}
                        onClick={() => url && openLightbox(url)}
                      >
                        {url ? (
                          <img
                            src={url}
                            alt={`Defeito: ${itemName}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                            Carregando...
                          </div>
                        )}
                      </div>
                      {url && (
                        <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-sm pointer-events-none">
                          {itemName}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Galeria da inspeção */}
          {generalAttachments.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4">
                <FileImage className="w-5 h-5 text-gray-400" />
                Galeria da Inspeção
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {generalAttachments.slice(0, 5).map((a, idx) => {
                  const url = photoUrls[a.id];
                  const isImage = a.mimeType?.startsWith('image/');
                  const isOverlay = idx === 4 && generalAttachments.length > 5;
                  const remaining = generalAttachments.length - 5;
                  return (
                    <div
                      key={a.id}
                      className={`relative aspect-square rounded bg-gray-100 overflow-hidden ${isImage && url ? 'cursor-pointer' : ''}`}
                      onClick={() => { if (isImage && url) openLightbox(url); }}
                    >
                      {isImage && url ? (
                        <img
                          src={url}
                          alt={a.label || a.originalName}
                          className="w-full h-full object-cover hover:scale-110 transition duration-300"
                        />
                      ) : isImage ? (
                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                          Carregando...
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center">
                          <span className="text-[10px] text-gray-600 truncate w-full text-center" title={a.originalName}>
                            {a.label || a.originalName}
                          </span>
                          <button
                            type="button"
                            disabled={loadingViewId === a.id}
                            onClick={(e) => { e.stopPropagation(); handleViewFile(a.id); }}
                            className="mt-1 inline-flex items-center gap-1 text-[10px] text-blue-600 hover:underline"
                          >
                            {loadingViewId === a.id
                              ? <span className="inline-block w-3 h-3 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
                              : <Eye className="w-3 h-3" />
                            }
                            Abrir
                          </button>
                        </div>
                      )}
                      {isOverlay && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none">
                          <span className="text-white text-xs font-medium">+{remaining}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

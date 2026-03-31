/** Campos mínimos para o corpo do modal de detalhe de ligação GoTo (sem título JAP). */
export interface GoToHistoricoDetalheSource {
  id: string;
  peerLabel?: string;
  cliente: string;
  cobrador: string;
  dataUltimaAcao: string;
  valor: number;
  statusCobranca: string;
  durationHms?: string;
  directionLabel?: string;
  empresa: string;
  estabelecimento: string;
  ultimaAcao: string;
  fonteHistorico?: 'GOTO' | 'INTERNO';
  qualityLabel?: string;
  qualityScore?: number;
  extensionNumber?: string;
}

function eventIdFromHistoricoId(id: string): string {
  if (id.startsWith('goto-raw-')) return id.replace(/^goto-raw-/, '').replace(/-\d+$/, '');
  if (id.startsWith('goto-linha-')) return id.replace(/^goto-linha-/, '');
  return id;
}

/**
 * Conteúdo do modal de detalhes de uma ligação GoTo sem vínculo com título no JAP.
 * Mesmo padrão visual das caixas #F0EFEE do modal “Detalhes da Cobrança”.
 */
export function GoToHistoricoDetalheModalBody({
  h,
  formatDateTime,
  formatCurrency,
  statusLabel,
  statusChipClassName,
}: {
  h: GoToHistoricoDetalheSource;
  formatDateTime: (iso: string) => string;
  formatCurrency: (n: number) => string;
  /** Texto do status já humanizado (ex.: admin usa statusHistLabel). */
  statusLabel: string;
  /** Classes Tailwind do chip de status (ex.: getStatusColorHist no admin). */
  statusChipClassName?: string;
}) {
  const contato = h.peerLabel?.trim() || h.cliente || '—';
  const nomeAtendente = h.cobrador !== '—' ? h.cobrador : '—';
  const eventoId = eventIdFromHistoricoId(h.id);
  const statusChipClass =
    statusChipClassName ??
    'inline-flex items-center rounded-[12px] border border-[#F0EFEE] bg-white px-2 py-0.5 text-[12px] font-medium text-[#827F7F]';

  return (
    <div className="space-y-4">
      <p className="text-[12px] text-[#827F7F]">
        Ligação registrada na GoTo Connect. Sem título de cobrança vinculado no JAP — não há histórico de interações de cobrança para este evento.
      </p>

      <div className="grid grid-cols-1 gap-3 text-[14px] sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Contato / peer</span>
          <p className="break-words font-semibold text-black">{contato}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Atendente</span>
          <p className="font-semibold text-black">{nomeAtendente}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Ramal</span>
          <p className="font-semibold text-black">{h.extensionNumber ?? '—'}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Início</span>
          <p className="font-semibold text-black">{formatDateTime(h.dataUltimaAcao)}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Duração</span>
          <p className="font-semibold text-black">{h.durationHms ?? '—'}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Direção</span>
          <p className="font-semibold text-black">{h.directionLabel ?? h.statusCobranca ?? '—'}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Valor (título)</span>
          <p className="font-semibold text-black">{formatCurrency(h.valor)}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Status</span>
          <p className="mt-1">
            <span className={statusChipClass}>{statusLabel}</span>
          </p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Canal</span>
          <p className="font-semibold text-black">GoTo Connect</p>
        </div>
      </div>

      <div className="rounded-[12px] bg-[#F0EFEE] p-3">
        <span className="text-[12px] text-[#827F7F]">Empresa / contexto</span>
        <p className="font-semibold text-black">
          {h.empresa}
          {h.estabelecimento ? ` • ${h.estabelecimento}` : ''}
        </p>
      </div>

      <div className="rounded-[12px] bg-[#F0EFEE] p-3">
        <span className="text-[12px] text-[#827F7F]">Resumo da ligação</span>
        <p className="mt-1 text-[14px] text-black">{h.ultimaAcao}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">ID do evento</span>
          <p className="break-all font-sans tabular-nums text-xs font-medium text-black">{eventoId}</p>
        </div>
        <div className="rounded-[12px] bg-[#F0EFEE] p-3">
          <span className="text-[12px] text-[#827F7F]">Qualidade</span>
          <p className="font-semibold text-black">
            {h.qualityLabel ?? '—'}
            {typeof h.qualityScore === 'number' ? ` (${h.qualityScore})` : ''}
          </p>
        </div>
      </div>

      <div>
        <h4 className="mb-2 font-semibold text-black">Histórico de Cobrança (Interações)</h4>
        <p className="text-[#827F7F]">Sem interações registradas — não há título de cobrança vinculado a este evento.</p>
      </div>
    </div>
  );
}

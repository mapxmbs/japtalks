import { Building2, CheckCircle2, CircleDashed } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';

/**
 * Entrada única para a integração CobCloud / Solute no Painel do Admin (Cobrança).
 * Cartão horizontal — fica acima da grelha de 4 atalhos para não desalinhar o layout.
 * Só deve ser renderizado no painel admin (cobrador não vê).
 */
export function SoluteIntegrationCard({ onOpenPanel }: { onOpenPanel: () => void }) {
  const { config, loading } = useJapReceiveConfig();
  const solute = config?.integrations?.solute;
  const enabled = solute?.enabled === true;

  return (
    <div className="flex flex-col gap-4 rounded-[20px] border border-[#F0EFEE] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#F0EFEE] sm:h-12 sm:w-12">
          <Building2 className="h-5 w-5 text-[#3E3F40] sm:h-6 sm:w-6" aria-hidden />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[16px] font-semibold text-black sm:text-[18px]">CobCloud (Solute)</h3>
            {loading ? (
              <span className="rounded-full border border-[#F0EFEE] bg-[#F0EFEE] px-2 py-0.5 text-[11px] text-[#827F7F]">
                Carregando…
              </span>
            ) : enabled ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#F0EFEE] bg-[#F0EFEE] px-2 py-0.5 text-[11px] font-medium text-[#3E3F40]">
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
                API configurada
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#F0EFEE] px-2 py-0.5 text-[11px] text-[#827F7F]">
                <CircleDashed className="h-3 w-3 shrink-0" aria-hidden />
                Não configurada
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] leading-snug text-[#827F7F] sm:text-[14px]">
            Cobrança terceirizada na assessoria. Clique em Abrir painel para consultar títulos, devedores, ocorrências e devoluções na
            API CobCloud.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 justify-stretch sm:justify-start">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!enabled || loading}
          className="w-full rounded-[12px] border-[#F0EFEE] text-[#827F7F] sm:w-auto disabled:opacity-50"
          onClick={() => {
            if (!enabled || loading) return;
            onOpenPanel();
          }}
        >
          Abrir painel
        </Button>
      </div>
    </div>
  );
}

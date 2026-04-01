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
    <div className="flex flex-col gap-4 rounded-xl border border-japhub-gray-light bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light sm:h-12 sm:w-12">
          <Building2 className="h-5 w-5 text-japhub-gray-dark sm:h-6 sm:w-6" aria-hidden />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-japhub-gray-dark sm:text-xl">Solute</h3>
            {loading ? (
              <span className="rounded-full border border-japhub-gray-light bg-japhub-gray-light px-2 py-0.5 text-sm text-japhub-gray-medium">
                Carregando…
              </span>
            ) : enabled ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-japhub-gray-light bg-japhub-gray-light px-2 py-0.5 text-sm font-medium text-japhub-gray-dark">
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
                API configurada
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-japhub-gray-light px-2 py-0.5 text-sm text-japhub-gray-medium">
                <CircleDashed className="h-3 w-3 shrink-0" aria-hidden />
                Não configurada
              </span>
            )}
          </div>
          <p className="mt-1 text-sm leading-snug text-japhub-gray-medium sm:text-sm">
            Cobrança terceirizada na assessoria. Consulte títulos, devedores, ocorrências e devoluções.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 justify-stretch sm:justify-start">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!enabled || loading}
          className="w-full rounded-lg border-japhub-gray-light text-japhub-gray-medium sm:w-auto disabled:opacity-50"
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

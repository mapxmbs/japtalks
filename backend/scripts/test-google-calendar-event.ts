/**
 * Cria um evento de teste no calendário principal (primary) do e-mail informado,
 * com a mesma integração do JapDaily (service account + delegação de domínio).
 *
 * Uso (a partir da pasta backend):
 *   npx ts-node scripts/test-google-calendar-event.ts seu.email@seudominio.com
 *
 * Ou defina CALENDAR_TEST_EMAIL no .env e rode sem argumentos.
 *
 * O e-mail precisa ser de um usuário Google Workspace no domínio onde a delegação
 * da service account foi autorizada (escopo calendar.events).
 */
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { GoogleCalendarUserService } from '../src/services/integrations/googleCalendarUserService';

const TZ = 'America/Sao_Paulo';

async function main(): Promise<void> {
  const email = (process.argv[2] || process.env['CALENDAR_TEST_EMAIL'] || '').trim();
  if (!email) {
    console.error(
      'Informe o e-mail do Workspace, ex.:\n  npx ts-node scripts/test-google-calendar-event.ts voce@empresa.com.br\n',
    );
    process.exit(1);
  }

  if (!process.env['GOOGLE_SERVICE_ACCOUNT_KEY']?.trim()) {
    console.error('GOOGLE_SERVICE_ACCOUNT_KEY não está definida no .env (mesma do servidor).');
    process.exit(1);
  }

  const start = new Date(Date.now() + 10 * 60 * 1000);
  const end = new Date(start.getTime() + 30 * 60 * 1000);

  const startDateTime = start.toISOString();
  const endDateTime = end.toISOString();

  console.log(`Criando evento de teste para ${email} (${TZ})…`);
  console.log(`  Início: ${start.toLocaleString('pt-BR', { timeZone: TZ })}`);
  console.log(`  Fim:    ${end.toLocaleString('pt-BR', { timeZone: TZ })}`);

  const result = await GoogleCalendarUserService.createEvent({
    userEmail: email,
    summary: '[JAPHub teste] Evento de verificação Calendar',
    description:
      'Se você está vendo isto, a integração Google Calendar (delegação de domínio) está funcionando. Pode apagar este evento.',
    startDateTime,
    endDateTime,
    timeZone: TZ,
  });

  if (result.success) {
    console.log('\nOK — evento criado.');
    if (result.eventId) {
      console.log(`eventId: ${result.eventId}`);
    }
    console.log('\nConfira o Google Agenda (calendário principal) desse usuário.');
    process.exit(0);
  }

  console.error('\nFalha:', result.error);
  console.error(
    '\nDicas: domínio da service account precisa ter delegação ampla; o e-mail deve ser do Workspace; User no JAPHub costuma ser o mesmo e-mail.',
  );
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

/**
 * Templates HTML fixos para disparo automático da régua de cobrança (Fase 1).
 * Etapas: D-7, D-3, D0, D+1, D+5 — somente e-mail via Resend.
 */

export interface TemplateVariables {
  nome: string;
  valor: string;
  vencimento: string;
  diasAtraso: string;
  numeroTitulo: string;
  nomeEmpresa: string;
  linkPagamento: string;
}

interface RenderedTemplate {
  subject: string;
  html: string;
}

type TemplateDefinition = {
  subject: string;
  heading: string;
  body: string;
  cta: string;
  ctaLabel: string;
};

const TEMPLATES: Record<string, TemplateDefinition> = {
  'D-7': {
    subject: 'Lembrete: seu título vence em 7 dias — {{nomeEmpresa}}',
    heading: 'Seu título vence em breve',
    body: `
      <p>Olá, <strong>{{nome}}</strong>!</p>
      <p>Gostaríamos de lembrá-lo que o título <strong>{{numeroTitulo}}</strong> no valor de
      <strong>{{valor}}</strong>, referente a <strong>{{nomeEmpresa}}</strong>,
      tem vencimento previsto para <strong>{{vencimento}}</strong>.</p>
      <p>Antecipe seu pagamento e evite contratempos. Caso já tenha efetuado o pagamento, por favor desconsidere este aviso.</p>
    `,
    cta: '{{linkPagamento}}',
    ctaLabel: 'Efetuar Pagamento',
  },
  'D-3': {
    subject: 'Atenção: vencimento em 3 dias — {{nomeEmpresa}}',
    heading: 'Faltam apenas 3 dias',
    body: `
      <p>Olá, <strong>{{nome}}</strong>!</p>
      <p>O título <strong>{{numeroTitulo}}</strong> no valor de <strong>{{valor}}</strong>,
      referente a <strong>{{nomeEmpresa}}</strong>, vence em <strong>{{vencimento}}</strong> — faltam apenas 3 dias.</p>
      <p>Garanta seu pagamento dentro do prazo para evitar juros e encargos. Se já pagou, desconsidere este e-mail.</p>
    `,
    cta: '{{linkPagamento}}',
    ctaLabel: 'Efetuar Pagamento',
  },
  'D0': {
    subject: 'Hoje é o dia do vencimento — título {{numeroTitulo}}',
    heading: 'Vencimento hoje',
    body: `
      <p>Olá, <strong>{{nome}}</strong>!</p>
      <p>Informamos que o título <strong>{{numeroTitulo}}</strong> no valor de <strong>{{valor}}</strong>,
      referente a <strong>{{nomeEmpresa}}</strong>, <strong>vence hoje ({{vencimento}})</strong>.</p>
      <p>Evite juros e encargos realizando o pagamento ainda hoje. Caso já tenha efetuado, desconsidere.</p>
    `,
    cta: '{{linkPagamento}}',
    ctaLabel: 'Pagar Agora',
  },
  'D+1': {
    subject: 'Seu título venceu ontem — {{nomeEmpresa}}',
    heading: 'Título vencido',
    body: `
      <p>Olá, <strong>{{nome}}</strong>!</p>
      <p>O título <strong>{{numeroTitulo}}</strong> no valor de <strong>{{valor}}</strong>,
      referente a <strong>{{nomeEmpresa}}</strong>, venceu em <strong>{{vencimento}}</strong>.</p>
      <p>Regularize sua situação o quanto antes para evitar encargos adicionais.
      Se houver alguma dificuldade, entre em contato conosco — estamos aqui para ajudar.</p>
    `,
    cta: '{{linkPagamento}}',
    ctaLabel: 'Regularizar Pagamento',
  },
  'D+5': {
    subject: 'Título vencido há 5 dias — podemos ajudar | {{nomeEmpresa}}',
    heading: 'Podemos ajudar?',
    body: `
      <p>Olá, <strong>{{nome}}</strong>!</p>
      <p>O título <strong>{{numeroTitulo}}</strong> no valor de <strong>{{valor}}</strong>,
      referente a <strong>{{nomeEmpresa}}</strong>, encontra-se vencido desde <strong>{{vencimento}}</strong>
      ({{diasAtraso}} dias em atraso).</p>
      <p>Sabemos que imprevistos acontecem. Se precisa de suporte ou deseja negociar,
      nossa equipe está à disposição. Regularize sua pendência e mantenha seu crédito em dia.</p>
    `,
    cta: '{{linkPagamento}}',
    ctaLabel: 'Regularizar Agora',
  },
};

function baseLayout(heading: string, bodyHtml: string, ctaUrl: string, ctaLabel: string): string {
  const showCta = ctaUrl && ctaUrl !== '--' && ctaUrl.startsWith('http');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0"
    style="background-color:#ffffff;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">
    <!-- Header -->
    <tr>
      <td style="background-color:#1e293b;padding:24px 32px;">
        <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:600;">JAPReceive</h1>
      </td>
    </tr>
    <!-- Heading -->
    <tr>
      <td style="padding:32px 32px 8px 32px;">
        <h2 style="margin:0;color:#1e293b;font-size:22px;font-weight:600;">${heading}</h2>
      </td>
    </tr>
    <!-- Body -->
    <tr>
      <td style="padding:8px 32px 24px 32px;color:#334155;font-size:15px;line-height:1.6;">
        ${bodyHtml}
      </td>
    </tr>
    ${showCta ? `
    <!-- CTA -->
    <tr>
      <td align="center" style="padding:0 32px 32px 32px;">
        <a href="${ctaUrl}" target="_blank"
          style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;
                 padding:12px 32px;border-radius:6px;font-size:15px;font-weight:600;">
          ${ctaLabel}
        </a>
      </td>
    </tr>` : ''}
    <!-- Footer -->
    <tr>
      <td style="padding:24px 32px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;line-height:1.5;">
        <p style="margin:0;">Este é um e-mail automático do sistema JAPReceive. Caso já tenha efetuado o pagamento, por favor desconsidere.</p>
        <p style="margin:8px 0 0 0;">Em caso de dúvidas, entre em contato com nosso departamento financeiro.</p>
      </td>
    </tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

function interpolate(text: string, vars: TemplateVariables): string {
  return text
    .replace(/\{\{nome\}\}/g, vars.nome)
    .replace(/\{\{valor\}\}/g, vars.valor)
    .replace(/\{\{vencimento\}\}/g, vars.vencimento)
    .replace(/\{\{diasAtraso\}\}/g, vars.diasAtraso)
    .replace(/\{\{numeroTitulo\}\}/g, vars.numeroTitulo)
    .replace(/\{\{nomeEmpresa\}\}/g, vars.nomeEmpresa)
    .replace(/\{\{linkPagamento\}\}/g, vars.linkPagamento || '--');
}

/**
 * Retorna subject + HTML interpolados para a etapa informada.
 * Lança erro se etapaCode não possuir template (apenas D-7, D-3, D0, D+1, D+5).
 */
export function getTemplateByEtapa(etapaCode: string, variaveis: TemplateVariables): RenderedTemplate {
  const def = TEMPLATES[etapaCode];
  if (!def) {
    throw new Error(`Template não encontrado para etapa "${etapaCode}". Etapas disponíveis: ${Object.keys(TEMPLATES).join(', ')}`);
  }
  const subject = interpolate(def.subject, variaveis);
  const body = interpolate(def.body, variaveis);
  const cta = interpolate(def.cta, variaveis);
  const heading = interpolate(def.heading, variaveis);
  const html = baseLayout(heading, body, cta, def.ctaLabel);
  return { subject, html };
}

export function hasTemplate(etapaCode: string): boolean {
  return etapaCode in TEMPLATES;
}

export const AVAILABLE_TEMPLATE_CODES = Object.keys(TEMPLATES);

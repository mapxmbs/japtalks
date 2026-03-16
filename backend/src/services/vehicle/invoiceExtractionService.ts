import { logger } from '../../utils/logger';

export interface ExtractedInvoiceItem {
  name: string;
  quantity: number;
  unitPrice: number;
  itemType: 'part' | 'service';
}

export interface ExtractedMaintenanceData {
  serviceProvider?: string;
  serviceProviderCnpj?: string;
  completedDate?: string; // YYYY-MM-DD
  totalCost?: number;
  laborCost?: number;
  description?: string;
  maintenanceType?: 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'OTHER';
  items?: ExtractedInvoiceItem[];
}

// ── Regex helpers ────────────────────────────────────────────────────────────

function extractCnpj(text: string): string | undefined {
  const match = text.match(/\d{2}[\.\s]?\d{3}[\.\s]?\d{3}[\/\s]?\d{4}[\-\s]?\d{2}/);
  if (!match) return undefined;
  const digits = match[0].replace(/[^\d]/g, '');
  if (digits.length !== 14) return undefined;
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

function extractDate(text: string): string | undefined {
  const match = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (!match) return undefined;
  const [, day, month, year] = match;
  return `${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`;
}

function extractCurrency(text: string): number | undefined {
  const matches = [...text.matchAll(/R?\$?\s*([\d\.]+,\d{2})/g)];
  if (!matches.length) return undefined;
  const values = matches.map((m) => {
    const raw = m[1]!.replace(/\./g, '').replace(',', '.');
    return parseFloat(raw);
  });
  const valid = values.filter((v) => !isNaN(v) && v > 0);
  return valid.length > 0 ? Math.max(...valid) : undefined;
}

function extractCompanyName(text: string): string | undefined {
  const patterns = [
    /raz[aã]o\s*social[:\s]+([^\n\r]+)/i,
    /nome\s*empresa[:\s]+([^\n\r]+)/i,
    /emitente[:\s]+([^\n\r]+)/i,
    /fornecedor[:\s]+([^\n\r]+)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m?.[1]) return m[1].trim().substring(0, 100);
  }
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 3 && l.length < 100);
  const company = lines.find((l) => /^[A-ZÁÊÉÃÍÓÚÂÔÇ]/.test(l) && !/^\d/.test(l));
  return company !== undefined ? company.substring(0, 100) : undefined;
}

function inferMaintenanceType(text: string): 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'OTHER' {
  const t = text.toLowerCase();
  if (/revisão|revisao|preventiv|troca de óleo|troca de oleo/.test(t)) return 'PREVENTIVE';
  if (/corretiv|reparo|conserto|quebra/.test(t)) return 'CORRECTIVE';
  if (/inspeção|inspecao|vistoria|laudo/.test(t)) return 'INSPECTION';
  return 'OTHER';
}

// ── Regex-only extraction ────────────────────────────────────────────────────

function extractWithRegex(text: string): ExtractedMaintenanceData {
  const result: ExtractedMaintenanceData = {};
  const company = extractCompanyName(text);
  if (company !== undefined) result.serviceProvider = company;
  const cnpj = extractCnpj(text);
  if (cnpj !== undefined) result.serviceProviderCnpj = cnpj;
  const date = extractDate(text);
  if (date !== undefined) result.completedDate = date;
  const cost = extractCurrency(text);
  if (cost !== undefined) result.totalCost = cost;
  result.maintenanceType = inferMaintenanceType(text);
  return result;
}

// ── Gemini extraction ────────────────────────────────────────────────────────

async function extractWithGemini(
  content: { type: 'text'; text: string } | { type: 'image'; base64: string; mimeType: string }
): Promise<ExtractedMaintenanceData> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(process.env['GOOGLE_AI_KEY']!);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const systemPrompt = `Você é um assistente especializado em extrair dados de notas fiscais de serviços automotivos brasileiras.
Extraia os dados e retorne APENAS um objeto JSON (sem markdown) com esta estrutura:
{"serviceProvider":"string ou null","serviceProviderCnpj":"XX.XXX.XXX/XXXX-XX ou null","completedDate":"YYYY-MM-DD ou null","totalCost":número ou null,"laborCost":número ou null,"description":"string ou null","maintenanceType":"PREVENTIVE|CORRECTIVE|INSPECTION|OTHER","items":[{"name":"string","quantity":número,"unitPrice":número,"itemType":"part|service"}]}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const messageParts: any[] =
    content.type === 'text'
      ? [{ text: `${systemPrompt}\n\nTexto da nota fiscal:\n${content.text}` }]
      : [
          { text: systemPrompt },
          { inlineData: { mimeType: content.mimeType, data: content.base64 } },
          { text: 'Extraia os dados desta nota fiscal.' },
        ];

  const geminiResult = await model.generateContent(messageParts);
  const responseText = geminiResult.response.text().trim();
  const jsonStr = responseText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = JSON.parse(jsonStr) as Record<string, any>;

  const extracted: ExtractedMaintenanceData = {};
  if (raw['serviceProvider']) extracted.serviceProvider = String(raw['serviceProvider']);
  if (raw['serviceProviderCnpj']) extracted.serviceProviderCnpj = String(raw['serviceProviderCnpj']);
  if (raw['completedDate']) extracted.completedDate = String(raw['completedDate']);
  if (raw['totalCost'] != null) extracted.totalCost = Number(raw['totalCost']);
  if (raw['laborCost'] != null) extracted.laborCost = Number(raw['laborCost']);
  if (raw['description']) extracted.description = String(raw['description']);
  const mt = raw['maintenanceType'] as string | undefined;
  if (mt && (['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'OTHER'] as const).includes(mt as 'PREVENTIVE')) {
    extracted.maintenanceType = mt as 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'OTHER';
  }
  if (Array.isArray(raw['items'])) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    extracted.items = (raw['items'] as any[])
      .filter((i) => i?.name && i?.unitPrice != null)
      .map((i): ExtractedInvoiceItem => ({
        name: String(i.name),
        quantity: Number(i.quantity) || 1,
        unitPrice: Number(i.unitPrice),
        itemType: i.itemType === 'part' ? 'part' : 'service',
      }));
  }
  return extracted;
}

// ── Main entry point ─────────────────────────────────────────────────────────

export async function extractMaintenanceFromInvoice(
  buffer: Buffer,
  mimeType: string
): Promise<ExtractedMaintenanceData> {
  const isPdf = mimeType === 'application/pdf';
  const isImage = mimeType.startsWith('image/');

  if (!isPdf && !isImage) {
    throw new Error('Formato não suportado. Use PDF ou imagem (JPG, PNG, WebP).');
  }

  const hasGeminiKey = Boolean(process.env['GOOGLE_AI_KEY']);

  try {
    if (isPdf) {
      // pdf-parse v2.x uses class-based API: new PDFParse({ data: buffer }).getText()
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PDFParse } = require('pdf-parse') as { PDFParse: new (opts: { data: Buffer }) => { getText(): Promise<{ text: string }> } };
      const parser = new PDFParse({ data: buffer });
      const { text } = await parser.getText();

      if (hasGeminiKey && text.trim().length > 50) {
        logger.info('Extraindo dados da nota fiscal via Gemini (PDF texto)');
        return await extractWithGemini({ type: 'text', text });
      }

      logger.info('Extraindo dados da nota fiscal via regex (PDF texto)');
      return extractWithRegex(text);
    }

    if (hasGeminiKey) {
      logger.info('Extraindo dados da nota fiscal via Gemini (imagem)');
      return await extractWithGemini({ type: 'image', base64: buffer.toString('base64'), mimeType });
    }

    logger.warn('GOOGLE_AI_KEY não configurado — extração de imagem sem IA não é possível');
    return {};
  } catch (err) {
    logger.error('Erro ao extrair dados da nota fiscal', { error: (err as Error).message });
    return {};
  }
}

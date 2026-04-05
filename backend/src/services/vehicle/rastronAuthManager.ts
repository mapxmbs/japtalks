/**
 * Gerenciador de autenticação para API Rastron/eTrac.
 * Usa Basic Auth (email + API key) — sem necessidade de refresh de token.
 */
export class RastronAuthManager {
  static isConfigured(): boolean {
    return !!(process.env['RASTRON_EMAIL'] && process.env['RASTRON_API_KEY']);
  }

  static getHeaders(): Record<string, string> {
    const email = process.env['RASTRON_EMAIL'];
    const apiKey = process.env['RASTRON_API_KEY'];

    if (!email || !apiKey) {
      throw new Error('Rastron não configurado. Defina RASTRON_EMAIL e RASTRON_API_KEY no .env.');
    }

    const encoded = Buffer.from(`${email}:${apiKey}`).toString('base64');
    return {
      'Authorization': `Basic ${encoded}`,
      'Content-Type': 'application/json',
    };
  }

  static get baseUrl(): string {
    return 'https://api.etrac.com.br/monitoramento';
  }
}

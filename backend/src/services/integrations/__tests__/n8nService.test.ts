import { N8NService } from '../n8nService';

// Mock dos módulos
jest.mock('../../../lib/prisma', () => ({
  prisma: {
    file: {
      findUnique: jest.fn()
    }
  }
}));

jest.mock('../../../lib/supabase', () => {
  const storage = {
    from: jest.fn(() => ({ createSignedUrl: jest.fn() }))
  };
  return {
    supabase: { storage },
    getSupabase: () => ({ storage }),
    FILES_BUCKET: 'test-files'
  };
});

jest.mock('../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  }
}));

import { prisma } from '../../../lib/prisma';
import { supabase } from '../../../lib/supabase';

describe('N8NService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('sendWebhook', () => {
    it('deve converter IDs de arquivo em signed URLs para campos de upload', async () => {
      // Mock do arquivo no banco
      (prisma.file.findUnique as jest.Mock).mockResolvedValue({
        path: 'test-file.pdf',
        filename: 'test-file.pdf'
      });

      // Mock do signed URL
      const mockStorage = {
        createSignedUrl: jest.fn().mockResolvedValue({
          data: { signedUrl: 'https://storage.example.com/signed-url' },
          error: null
        })
      };
      (supabase.storage.from as jest.Mock).mockReturnValue(mockStorage);

      // Mock do fetch
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        text: async () => 'OK'
      });

      const config = {
        webhookUrl: 'https://n8n.example.com/webhook',
        method: 'POST',
        headers: {},
        bodyTemplate: undefined
      };

      const data = {
        submission: {
          id: 'sub-123',
          formId: 'form-456',
          submissionData: {
            nome: 'Teste',
            arquivo: 'file-id-123'
          },
          status: 'pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        form: {
          id: 'form-456',
          title: 'Formulário de Teste',
          formSchema: {
            fields: [],
            metadata: {
              jotformFieldMapping: {
                '1': {
                  uniqueName: 'nome',
                  jotformOriginalName: 'nome',
                  type: 'control_textbox'
                },
                '2': {
                  uniqueName: 'arquivo',
                  jotformOriginalName: 'arquivo',
                  type: 'control_fileupload'
                }
              }
            }
          }
        },
        submitter: {
          name: 'Usuário Teste',
          email: 'teste@example.com'
        }
      };

      const result = await N8NService.sendWebhook(config, 'submission', data);

      expect(result).toBe(true);
      expect(prisma.file.findUnique).toHaveBeenCalledWith({
        where: { id: 'file-id-123' },
        select: { path: true, filename: true }
      });
      expect(mockStorage.createSignedUrl).toHaveBeenCalledWith('test-file.pdf', 604800);
      
      // Verificar que o fetch foi chamado com URLs em vez de IDs
      expect(global.fetch).toHaveBeenCalled();
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const bodyPayload = JSON.parse(fetchCall[1].body);
      
      // O campo de arquivo deve ter signed URL, não ID
      expect(bodyPayload.q2_arquivo).toEqual(['https://storage.example.com/signed-url']);
      expect(bodyPayload.arquivo).toEqual(['https://storage.example.com/signed-url']);
    });

    it('deve processar checkbox multi-select corretamente', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        text: async () => 'OK'
      });

      const config = {
        webhookUrl: 'https://n8n.example.com/webhook',
        method: 'POST',
        headers: {},
        bodyTemplate: undefined
      };

      const data = {
        submission: {
          id: 'sub-123',
          formId: 'form-456',
          submissionData: {
            opcoes: ['Opção 1', 'Opção 2', 'Opção 3']
          },
          status: 'pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        form: {
          id: 'form-456',
          title: 'Formulário de Teste',
          formSchema: {
            fields: [],
            metadata: {
              jotformFieldMapping: {
                '1': {
                  uniqueName: 'opcoes',
                  jotformOriginalName: 'opcoes',
                  type: 'control_checkbox'
                }
              }
            }
          }
        },
        submitter: {
          name: 'Usuário Teste',
          email: 'teste@example.com'
        }
      };

      const result = await N8NService.sendWebhook(config, 'submission', data);

      expect(result).toBe(true);
      expect(global.fetch).toHaveBeenCalled();
      
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const bodyPayload = JSON.parse(fetchCall[1].body);
      
      // Checkbox deve enviar array
      expect(bodyPayload.q1_opcoes).toEqual(['Opção 1', 'Opção 2', 'Opção 3']);
    });

    it('deve retornar false se o webhook falhar', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: async () => 'Erro no webhook'
      });

      const config = {
        webhookUrl: 'https://n8n.example.com/webhook',
        method: 'POST'
      };

      const data = {
        submission: {
          id: 'sub-123',
          formId: 'form-456',
          submissionData: {},
          status: 'pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        form: {
          id: 'form-456',
          title: 'Formulário de Teste',
          formSchema: {
            fields: [],
            metadata: {}
          }
        },
        submitter: {}
      };

      const result = await N8NService.sendWebhook(config, 'submission', data);

      expect(result).toBe(false);
    });
  });

  describe('testConnection', () => {
    it('deve retornar true para conexão bem-sucedida', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true
      });

      const result = await N8NService.testConnection('https://n8n.example.com/webhook');

      expect(result).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://n8n.example.com/webhook',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });

    it('deve retornar false para conexão falha', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false
      });

      const result = await N8NService.testConnection('https://n8n.example.com/webhook');

      expect(result).toBe(false);
    });

    it('deve retornar false se URL estiver vazia', async () => {
      const result = await N8NService.testConnection('');

      expect(result).toBe(false);
    });
  });
});

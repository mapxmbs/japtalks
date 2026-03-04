import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./sharedApiClient', () => ({
  sharedApiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { formService } from './formService';
import { sharedApiClient } from './sharedApiClient';
import { Form, FormCreateRequest } from '../types/form';

const mockGet = vi.mocked(sharedApiClient.get);
const mockPost = vi.mocked(sharedApiClient.post);
const mockPut = vi.mocked(sharedApiClient.put);
const mockDelete = vi.mocked(sharedApiClient.delete);

const MOCK_FORM: Form = {
  id: 'form-abc',
  title: 'Formulário Teste',
  description: 'Descrição',
  formSchema: {
    fields: [],
    settings: {
      allowMultipleSubmissions: true,
      requireAuthentication: false,
      showProgressBar: false,
      submitButtonText: 'Enviar',
      successMessage: 'Obrigado!',
    },
  },
  isPublished: false,
  isActive: true,
  createdBy: 'user-1',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

describe('FormService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ── getForms ──────────────────────────────────────────────────────────
  describe('getForms', () => {
    it('retorna lista de formulários', async () => {
      mockGet.mockResolvedValueOnce([MOCK_FORM]);

      const result = await formService.getForms();

      expect(mockGet).toHaveBeenCalledWith('/forms');
      expect(result).toEqual([MOCK_FORM]);
    });

    it('retorna array vazio quando a API retorna null', async () => {
      mockGet.mockResolvedValueOnce(null);

      const result = await formService.getForms();

      expect(result).toEqual([]);
    });

    it('inclui ?include=stats quando solicitado', async () => {
      mockGet.mockResolvedValueOnce([]);

      await formService.getForms(true);

      expect(mockGet).toHaveBeenCalledWith('/forms?include=stats');
    });
  });

  // ── getForm ───────────────────────────────────────────────────────────
  describe('getForm', () => {
    it('busca formulário por id', async () => {
      mockGet.mockResolvedValueOnce(MOCK_FORM);

      const result = await formService.getForm('form-abc');

      expect(mockGet).toHaveBeenCalledWith('/forms/form-abc');
      expect(result).toEqual(MOCK_FORM);
    });
  });

  // ── createForm ────────────────────────────────────────────────────────
  describe('createForm', () => {
    it('cria e retorna o novo formulário', async () => {
      const payload: FormCreateRequest = {
        title: 'Novo Form',
        formSchema: MOCK_FORM.formSchema,
      };
      mockPost.mockResolvedValueOnce({ ...MOCK_FORM, id: 'new-id', title: 'Novo Form' });

      const result = await formService.createForm(payload);

      expect(mockPost).toHaveBeenCalledWith('/forms', payload);
      expect(result.title).toBe('Novo Form');
    });
  });

  // ── updateForm ────────────────────────────────────────────────────────
  describe('updateForm', () => {
    it('atualiza e retorna o formulário', async () => {
      const updated = { ...MOCK_FORM, title: 'Atualizado' };
      mockPut.mockResolvedValueOnce(updated);

      const result = await formService.updateForm('form-abc', { title: 'Atualizado' });

      expect(mockPut).toHaveBeenCalledWith('/forms/form-abc', { title: 'Atualizado' });
      expect(result.title).toBe('Atualizado');
    });
  });

  // ── deleteForm ────────────────────────────────────────────────────────
  describe('deleteForm', () => {
    it('chama delete no endpoint correto', async () => {
      mockDelete.mockResolvedValueOnce(undefined);

      await formService.deleteForm('form-abc');

      expect(mockDelete).toHaveBeenCalledWith('/forms/form-abc');
    });
  });

  // ── publishForm / unpublishForm ───────────────────────────────────────
  describe('publishForm', () => {
    it('faz POST no endpoint de publicação', async () => {
      const published = { ...MOCK_FORM, isPublished: true };
      mockPost.mockResolvedValueOnce(published);

      const result = await formService.publishForm('form-abc');

      expect(mockPost).toHaveBeenCalledWith('/forms/form-abc/publish');
      expect(result.isPublished).toBe(true);
    });
  });

  describe('unpublishForm', () => {
    it('faz POST no endpoint de despublicação', async () => {
      const unpublished = { ...MOCK_FORM, isPublished: false };
      mockPost.mockResolvedValueOnce(unpublished);

      const result = await formService.unpublishForm('form-abc');

      expect(mockPost).toHaveBeenCalledWith('/forms/form-abc/unpublish');
      expect(result.isPublished).toBe(false);
    });
  });

  // ── validateSubmissionData ────────────────────────────────────────────
  describe('validateSubmissionData', () => {
    const formWithField: Form = {
      ...MOCK_FORM,
      formSchema: {
        ...MOCK_FORM.formSchema,
        fields: [
          {
            id: 'name',
            type: 'text',
            label: 'Nome',
            required: true,
          },
          {
            id: 'age',
            type: 'number',
            label: 'Idade',
            required: false,
            validation: { min: 18, max: 120 },
          },
        ],
      },
    };

    it('retorna erro quando campo obrigatório está vazio', () => {
      const errors = formService.validateSubmissionData(formWithField, {});
      expect(errors['name']).toBeDefined();
    });

    it('não retorna erro quando campo obrigatório está preenchido', () => {
      const errors = formService.validateSubmissionData(formWithField, { name: 'João' });
      expect(errors['name']).toBeUndefined();
    });

    it('retorna erro quando valor numérico está abaixo do mínimo', () => {
      const errors = formService.validateSubmissionData(formWithField, {
        name: 'João',
        age: 10,
      });
      expect(errors['age']).toBeDefined();
    });

    it('não retorna erro quando valor numérico é válido', () => {
      const errors = formService.validateSubmissionData(formWithField, {
        name: 'João',
        age: 25,
      });
      expect(errors['age']).toBeUndefined();
    });
  });
});

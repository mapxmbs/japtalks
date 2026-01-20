import { 
  Form, 
  FormCreateRequest, 
  FormUpdateRequest, 
  FormSubmission, 
  FormSubmissionCreateRequest, 
  FormSubmissionUpdateRequest 
} from '../types/form';
import { sharedApiClient } from './sharedApiClient';

class FormService {
  // ===== FORMULÁRIOS =====
  
  async getForms(includeStats: boolean = false): Promise<Form[]> {
    const url = includeStats ? '/forms?include=stats' : '/forms';
    const response = await sharedApiClient.get<Form[]>(url);
    return response || [];
  }

  async getForm(id: string): Promise<Form> {
    const response = await sharedApiClient.get<Form>(`/forms/${id}`);
    return response;
  }

  async createForm(formData: FormCreateRequest): Promise<Form> {
    const response = await sharedApiClient.post<Form>('/forms', formData);
    return response;
  }

  async updateForm(id: string, formData: FormUpdateRequest): Promise<Form> {
    const response = await sharedApiClient.put<Form>(`/forms/${id}`, formData);
    return response;
  }

  async deleteForm(id: string): Promise<void> {
    await sharedApiClient.delete(`/forms/${id}`);
  }

  async publishForm(id: string): Promise<Form> {
    const response = await sharedApiClient.post<Form>(`/forms/${id}/publish`);
    return response;
  }

  async unpublishForm(id: string): Promise<Form> {
    const response = await sharedApiClient.post<Form>(`/forms/${id}/unpublish`);
    return response;
  }

  async getPublishedForms(): Promise<Form[]> {
    const response = await sharedApiClient.get<Form[]>('/forms?isPublished=true');
    return response || [];
  }

  async getDraftForms(): Promise<Form[]> {
    const response = await sharedApiClient.get<Form[]>('/forms?isPublished=false');
    return response || [];
  }

  // ===== SUBMISSÕES =====

  async getSubmissions(): Promise<FormSubmission[]> {
    const response = await sharedApiClient.get<FormSubmission[]>('/submissions');
    return response || [];
  }

  async getSubmission(id: string): Promise<FormSubmission> {
    const response = await sharedApiClient.get<FormSubmission>(`/submissions/${id}`);
    return response;
  }

  async getSubmissionsByForm(formId: string): Promise<FormSubmission[]> {
    const response = await sharedApiClient.get<FormSubmission[]>(`/submissions?formId=${formId}`);
    return response || [];
  }

  async createSubmission(submissionData: FormSubmissionCreateRequest): Promise<FormSubmission> {
    const response = await sharedApiClient.post<FormSubmission>('/submissions', submissionData);
    return response;
  }

  async updateSubmission(id: string, updates: FormSubmissionUpdateRequest): Promise<FormSubmission> {
    const response = await sharedApiClient.put<FormSubmission>(`/submissions/${id}`, updates);
    return response;
  }

  async deleteSubmission(id: string): Promise<void> {
    await sharedApiClient.delete(`/submissions/${id}`);
  }

  // ===== AÇÕES DE APROVAÇÃO =====

  async approveSubmission(id: string, comments?: string): Promise<FormSubmission> {
    const response = await sharedApiClient.post<FormSubmission>(`/submissions/${id}/approve`, { comments });
    return response;
  }

  async rejectSubmission(id: string, comments?: string): Promise<FormSubmission> {
    const response = await sharedApiClient.post<FormSubmission>(`/submissions/${id}/reject`, { comments });
    return response;
  }

  // ===== MÉTODOS ESPECÍFICOS PARA PÁGINA DE SUBMISSÃO =====

  /**
   * Submete um formulário com validação
   * @param formId ID do formulário
   * @param submissionData Dados da submissão
   * @returns Promise<FormSubmission>
   */
  async submitForm(formId: string, submissionData: Record<string, any>): Promise<FormSubmission> {
    try {
      const response = await this.createSubmission({
        formId,
        submissionData
      });
      
      return response;
    } catch (error) {
      console.error('Erro ao submeter formulário:', error);
      throw error;
    }
  }

  /**
   * Valida os dados da submissão antes de enviar
   * @param form Formulário com schema de validação
   * @param submissionData Dados a serem validados
   * @returns Object com erros de validação
   */
  validateSubmissionData(form: Form, submissionData: Record<string, any>): Record<string, string> {
    const errors: Record<string, string> = {};
    
    form.formSchema.fields.forEach(field => {
      const value = submissionData[field.id];
      
      // Validação de campo obrigatório
      if (field.required && (!value || (Array.isArray(value) && value.length === 0))) {
        errors[field.id] = `${field.label} é obrigatório`;
        return;
      }
      
      // Validação de tipo específico
      if (value && field.validation) {
        // Validação de tamanho mínimo
        if (field.validation.min && typeof value === 'number' && value < field.validation.min) {
          errors[field.id] = `${field.label} deve ser maior que ${field.validation.min}`;
        }
        
        // Validação de tamanho máximo
        if (field.validation.max && typeof value === 'number' && value > field.validation.max) {
          errors[field.id] = `${field.label} deve ser menor que ${field.validation.max}`;
        }
        
        // Validação de padrão (regex)
        if (field.validation.pattern && typeof value === 'string') {
          const regex = new RegExp(field.validation.pattern);
          if (!regex.test(value)) {
            errors[field.id] = field.validation.message || `${field.label} tem formato inválido`;
          }
        }
      }
    });
    
    return errors;
  }
}

export const formService = new FormService();

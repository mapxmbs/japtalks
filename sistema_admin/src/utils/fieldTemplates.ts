import { FormField, FormFieldType } from '../types/form';

/**
 * Templates de grupos de campos pré-configurados
 */

/**
 * Template: Endereço Completo
 * CEP + Rua + Número + Complemento + Bairro + Cidade + Estado
 */
export const createAddressFields = (idPrefix: string = 'address'): FormField[] => {
  return [
    {
      id: `${idPrefix}_cep_${Date.now()}`,
      type: 'cep',
      label: 'CEP',
      placeholder: '00000-000',
      required: true,
      properties: {
        helpText: 'Digite o CEP para preenchimento automático',
        mask: 'cep'
      }
    },
    {
      id: `${idPrefix}_street_${Date.now() + 1}`,
      type: 'text',
      label: 'Logradouro',
      placeholder: 'Rua, Avenida, etc.',
      required: true,
      properties: {}
    },
    {
      id: `${idPrefix}_number_${Date.now() + 2}`,
      type: 'text',
      label: 'Número',
      placeholder: 'Número',
      required: true,
      properties: {}
    },
    {
      id: `${idPrefix}_complement_${Date.now() + 3}`,
      type: 'text',
      label: 'Complemento',
      placeholder: 'Apto, Bloco, etc.',
      required: false,
      properties: {}
    },
    {
      id: `${idPrefix}_neighborhood_${Date.now() + 4}`,
      type: 'text',
      label: 'Bairro',
      placeholder: 'Bairro',
      required: true,
      properties: {}
    },
    {
      id: `${idPrefix}_city_${Date.now() + 5}`,
      type: 'text',
      label: 'Cidade',
      placeholder: 'Cidade',
      required: true,
      properties: {}
    },
    {
      id: `${idPrefix}_state_${Date.now() + 6}`,
      type: 'select',
      label: 'Estado',
      placeholder: 'Selecione',
      required: true,
      options: [
        'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
        'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
        'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
      ],
      properties: {}
    }
  ];
};

/**
 * Template: Dados de Contato
 * Nome + Email + Telefone
 */
export const createContactFields = (idPrefix: string = 'contact'): FormField[] => {
  return [
    {
      id: `${idPrefix}_name_${Date.now()}`,
      type: 'text',
      label: 'Nome Completo',
      placeholder: 'Digite seu nome completo',
      required: true,
      validation: {
        minLength: 3,
        message: 'Nome deve ter pelo menos 3 caracteres'
      },
      properties: {}
    },
    {
      id: `${idPrefix}_email_${Date.now() + 1}`,
      type: 'email',
      label: 'E-mail',
      placeholder: 'seu@email.com',
      required: true,
      properties: {
        helpText: 'Enviaremos confirmação para este e-mail'
      }
    },
    {
      id: `${idPrefix}_phone_${Date.now() + 2}`,
      type: 'phone',
      label: 'Telefone',
      placeholder: '(00) 00000-0000',
      required: true,
      properties: {
        mask: 'phone'
      }
    }
  ];
};

/**
 * Template: Dados Pessoais
 * Nome + CPF + Data de Nascimento + Sexo
 */
export const createPersonalDataFields = (idPrefix: string = 'personal'): FormField[] => {
  return [
    {
      id: `${idPrefix}_name_${Date.now()}`,
      type: 'text',
      label: 'Nome Completo',
      placeholder: 'Digite seu nome completo',
      required: true,
      validation: {
        minLength: 3,
        message: 'Nome deve ter pelo menos 3 caracteres'
      },
      properties: {}
    },
    {
      id: `${idPrefix}_cpf_${Date.now() + 1}`,
      type: 'cpf',
      label: 'CPF',
      placeholder: '000.000.000-00',
      required: true,
      properties: {
        mask: 'cpf',
        helpText: 'Digite apenas os números'
      }
    },
    {
      id: `${idPrefix}_birthdate_${Date.now() + 2}`,
      type: 'date',
      label: 'Data de Nascimento',
      placeholder: 'DD/MM/AAAA',
      required: true,
      properties: {
        maxDate: new Date().toISOString().split('T')[0] // Data atual
      }
    },
    {
      id: `${idPrefix}_gender_${Date.now() + 3}`,
      type: 'radio',
      label: 'Sexo',
      placeholder: '',
      required: true,
      options: ['Masculino', 'Feminino', 'Outro', 'Prefiro não informar'],
      properties: {}
    }
  ];
};

/**
 * Template: Dados da Empresa
 * Razão Social + Nome Fantasia + CNPJ + Telefone + Email
 */
export const createCompanyDataFields = (idPrefix: string = 'company'): FormField[] => {
  return [
    {
      id: `${idPrefix}_legal_name_${Date.now()}`,
      type: 'text',
      label: 'Razão Social',
      placeholder: 'Razão Social da Empresa',
      required: true,
      properties: {}
    },
    {
      id: `${idPrefix}_trade_name_${Date.now() + 1}`,
      type: 'text',
      label: 'Nome Fantasia',
      placeholder: 'Nome Fantasia',
      required: false,
      properties: {
        helpText: 'Nome comercial da empresa'
      }
    },
    {
      id: `${idPrefix}_cnpj_${Date.now() + 2}`,
      type: 'cnpj',
      label: 'CNPJ',
      placeholder: '00.000.000/0000-00',
      required: true,
      properties: {
        mask: 'cnpj'
      }
    },
    {
      id: `${idPrefix}_phone_${Date.now() + 3}`,
      type: 'phone',
      label: 'Telefone Comercial',
      placeholder: '(00) 0000-0000',
      required: true,
      properties: {
        mask: 'phone'
      }
    },
    {
      id: `${idPrefix}_email_${Date.now() + 4}`,
      type: 'email',
      label: 'E-mail Comercial',
      placeholder: 'contato@empresa.com',
      required: true,
      properties: {}
    }
  ];
};

/**
 * Template: Avaliação/Feedback
 * Rating + Comentários
 */
export const createFeedbackFields = (idPrefix: string = 'feedback'): FormField[] => {
  return [
    {
      id: `${idPrefix}_rating_${Date.now()}`,
      type: 'rating',
      label: 'Como você avalia nosso serviço?',
      placeholder: '',
      required: true,
      validation: {
        min: 1,
        max: 5,
        message: 'Por favor, selecione uma nota'
      },
      properties: {}
    },
    {
      id: `${idPrefix}_would_recommend_${Date.now() + 1}`,
      type: 'radio',
      label: 'Você recomendaria nosso serviço?',
      placeholder: '',
      required: true,
      options: ['Sim', 'Não', 'Talvez'],
      properties: {}
    },
    {
      id: `${idPrefix}_comments_${Date.now() + 2}`,
      type: 'textarea',
      label: 'Comentários Adicionais',
      placeholder: 'Conte-nos mais sobre sua experiência...',
      required: false,
      properties: {
        rows: 4,
        helpText: 'Seus comentários nos ajudam a melhorar'
      }
    }
  ];
};

/**
 * Template: Cadastro de Evento
 * Nome + Email + Tipo de Ingresso + Quantidade
 */
export const createEventRegistrationFields = (idPrefix: string = 'event'): FormField[] => {
  return [
    {
      id: `${idPrefix}_name_${Date.now()}`,
      type: 'text',
      label: 'Nome Completo',
      placeholder: 'Digite seu nome',
      required: true,
      properties: {}
    },
    {
      id: `${idPrefix}_email_${Date.now() + 1}`,
      type: 'email',
      label: 'E-mail',
      placeholder: 'seu@email.com',
      required: true,
      properties: {
        helpText: 'Enviaremos o ingresso para este e-mail'
      }
    },
    {
      id: `${idPrefix}_ticket_type_${Date.now() + 2}`,
      type: 'select',
      label: 'Tipo de Ingresso',
      placeholder: 'Selecione',
      required: true,
      options: ['Gratuito', 'Inteira', 'Meia-Entrada', 'VIP'],
      properties: {}
    },
    {
      id: `${idPrefix}_quantity_${Date.now() + 3}`,
      type: 'number',
      label: 'Quantidade de Ingressos',
      placeholder: '1',
      required: true,
      validation: {
        min: 1,
        max: 10,
        message: 'Máximo de 10 ingressos por pessoa'
      },
      properties: {
        step: 1,
        defaultValue: '1'
      }
    }
  ];
};

/**
 * Definição de todos os templates disponíveis
 */
export interface FieldTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'personal' | 'business' | 'contact' | 'feedback' | 'event';
  fields: () => FormField[];
}

export const FIELD_TEMPLATES: FieldTemplate[] = [
  {
    id: 'contact',
    name: 'Dados de Contato',
    description: 'Nome, e-mail e telefone',
    icon: '📞',
    category: 'contact',
    fields: () => createContactFields()
  },
  {
    id: 'personal',
    name: 'Dados Pessoais',
    description: 'Nome, CPF, data de nascimento e sexo',
    icon: '👤',
    category: 'personal',
    fields: () => createPersonalDataFields()
  },
  {
    id: 'address',
    name: 'Endereço Completo',
    description: 'CEP, rua, número, bairro, cidade e estado',
    icon: '📍',
    category: 'contact',
    fields: () => createAddressFields()
  },
  {
    id: 'company',
    name: 'Dados da Empresa',
    description: 'Razão social, CNPJ e contatos',
    icon: '🏢',
    category: 'business',
    fields: () => createCompanyDataFields()
  },
  {
    id: 'feedback',
    name: 'Avaliação/Feedback',
    description: 'Rating e comentários',
    icon: '⭐',
    category: 'feedback',
    fields: () => createFeedbackFields()
  },
  {
    id: 'event',
    name: 'Cadastro de Evento',
    description: 'Nome, e-mail, tipo e quantidade de ingressos',
    icon: '🎫',
    category: 'event',
    fields: () => createEventRegistrationFields()
  }
];


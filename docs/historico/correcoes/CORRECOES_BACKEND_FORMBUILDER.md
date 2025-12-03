# 🔧 Correções do Backend - FormBuilder

**Data:** 2025-01-08  
**Prioridade:** 🔴 CRÍTICA  
**Tempo Estimado:** 2-3 horas

---

## 📋 Checklist de Implementação

### Fase 1: Atualizar Schemas (30 min)
- [ ] Modificar `backend/src/validation/schemas.ts`
- [ ] Adicionar 6 novos tipos de campo
- [ ] Adicionar validação de properties
- [ ] Adicionar validação de conditional

### Fase 2: Implementar Validadores (1.5h)
- [ ] Modificar `backend/src/services/submissionValidator.ts`
- [ ] Adicionar validações para novos tipos
- [ ] Criar utilitários brasileiros (CPF, CNPJ, CEP, Phone)
- [ ] Adicionar validação de URL e Rating

### Fase 3: Testes (1h)
- [ ] Criar formulário com todos os tipos
- [ ] Testar submissões com valores válidos
- [ ] Testar submissões com valores inválidos
- [ ] Validar mensagens de erro

---

## 🔧 CORREÇÃO 1: Atualizar Schema de Validação

**Arquivo:** `backend/src/validation/schemas.ts`

### Encontre (linha ~6):
```typescript
type: z.enum(['text', 'email', 'number', 'radio', 'select', 'checkbox', 'textarea', 'date', 'file', 'signature', 'table'], {
  errorMap: () => ({ message: 'Tipo de campo inválido' })
}),
```

### Substitua por:
```typescript
type: z.enum([
  'text', 'email', 'number', 'radio', 'select', 'checkbox', 
  'textarea', 'date', 'file', 'signature', 'table',
  'rating', 'url', 'phone', 'cep', 'cpf', 'cnpj'  // ← NOVOS TIPOS
], {
  errorMap: () => ({ message: 'Tipo de campo inválido' })
}),
```

### Adicione após a linha 12 (validation):
```typescript
validation: z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  minLength: z.number().optional(),  // ← ADICIONAR
  maxLength: z.number().optional(),  // ← ADICIONAR
  pattern: z.string().optional(),
  message: z.string().optional()
}).optional(),
```

### Adicione após a linha 19 (options):
```typescript
properties: z.object({
  rows: z.number().min(1).max(20).optional(),
  columns: z.number().min(1).max(10).optional(),
  multiple: z.boolean().optional(),
  accept: z.string().optional(),
  maxSize: z.number().optional(),
  helpText: z.string().max(200).optional(),
  hidden: z.boolean().optional(),
  readOnly: z.boolean().optional(),
  className: z.string().max(100).optional()
}).optional(),
conditional: z.object({
  field: z.string().min(1, 'Campo de referência é obrigatório'),
  operator: z.enum(['equals', 'not_equals', 'contains', 'not_contains']),
  value: z.string()
}).optional(),
```

---

## 🔧 CORREÇÃO 2: Adicionar Validações Específicas

**Arquivo:** `backend/src/services/submissionValidator.ts`

### Encontre (linha ~204 - após o case 'table'):
```typescript
      case 'table':
        // Validação básica de tabela (pode ser expandida)
        if (!Array.isArray(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma tabela`,
            code: 'INVALID_TABLE'
          });
        }
        break;
    }
    
    return errors;
  }
```

### Adicione ANTES do "return errors;" (após case 'table'):
```typescript
      case 'rating':
        if (typeof value !== 'number' || value < 1 || value > 5) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma avaliação entre 1 e 5`,
            code: 'INVALID_RATING'
          });
        }
        break;

      case 'url':
        if (typeof value !== 'string' || !this.isValidUrl(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma URL válida`,
            code: 'INVALID_URL'
          });
        }
        break;

      case 'phone':
        if (typeof value !== 'string' || !this.isValidBrazilianPhone(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um telefone válido no formato (XX) XXXXX-XXXX`,
            code: 'INVALID_PHONE'
          });
        }
        break;

      case 'cep':
        if (typeof value !== 'string' || !this.isValidCEP(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um CEP válido no formato 00000-000`,
            code: 'INVALID_CEP'
          });
        }
        break;

      case 'cpf':
        if (typeof value !== 'string' || !this.isValidCPF(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um CPF válido`,
            code: 'INVALID_CPF'
          });
        }
        break;

      case 'cnpj':
        if (typeof value !== 'string' || !this.isValidCNPJ(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um CNPJ válido`,
            code: 'INVALID_CNPJ'
          });
        }
        break;
```

---

## 🔧 CORREÇÃO 3: Adicionar Métodos Utilitários

**Arquivo:** `backend/src/services/submissionValidator.ts`

### Encontre (linha ~284 - após isValidDate):
```typescript
  private static isValidDate(value: any): boolean {
    const date = new Date(value);
    return date instanceof Date && !isNaN(date.getTime());
  }
}
```

### Adicione ANTES do fechamento da classe "}" (após isValidDate):
```typescript
  /**
   * Valida URL
   */
  private static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Valida telefone brasileiro
   * Aceita: (11) 99999-9999, 11999999999, +55 11 99999-9999
   */
  private static isValidBrazilianPhone(phone: string): boolean {
    // Remove espaços, parênteses, traços e +
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    
    // Remove +55 se existir
    const phoneWithoutCountryCode = cleanPhone.replace(/^\+?55/, '');
    
    // Verifica se tem 10 ou 11 dígitos (fixo ou celular)
    if (phoneWithoutCountryCode.length !== 10 && phoneWithoutCountryCode.length !== 11) {
      return false;
    }
    
    // Verifica se todos são números
    if (!/^\d+$/.test(phoneWithoutCountryCode)) {
      return false;
    }
    
    // Verifica DDD válido (11 a 99)
    const ddd = parseInt(phoneWithoutCountryCode.substring(0, 2));
    if (ddd < 11 || ddd > 99) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CEP brasileiro
   * Formato: 00000-000 ou 00000000
   */
  private static isValidCEP(cep: string): boolean {
    const cleanCEP = cep.replace(/\D/g, '');
    
    // Verifica se tem exatamente 8 dígitos
    if (cleanCEP.length !== 8) {
      return false;
    }
    
    // Verifica se não são todos números iguais
    if (/^(\d)\1{7}$/.test(cleanCEP)) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CPF brasileiro (com dígitos verificadores)
   */
  private static isValidCPF(cpf: string): boolean {
    // Remove caracteres não numéricos
    const cleanCPF = cpf.replace(/\D/g, '');
    
    // Verifica se tem 11 dígitos
    if (cleanCPF.length !== 11) {
      return false;
    }
    
    // Verifica se todos os dígitos são iguais (CPFs inválidos conhecidos)
    if (/^(\d)\1{10}$/.test(cleanCPF)) {
      return false;
    }
    
    // Validação do primeiro dígito verificador
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(9))) {
      return false;
    }
    
    // Validação do segundo dígito verificador
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(10))) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CNPJ brasileiro (com dígitos verificadores)
   */
  private static isValidCNPJ(cnpj: string): boolean {
    // Remove caracteres não numéricos
    const cleanCNPJ = cnpj.replace(/\D/g, '');
    
    // Verifica se tem 14 dígitos
    if (cleanCNPJ.length !== 14) {
      return false;
    }
    
    // Verifica se todos os dígitos são iguais (CNPJs inválidos conhecidos)
    if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
      return false;
    }
    
    // Validação dos dígitos verificadores
    let length = 12;
    let numbers = cleanCNPJ.substring(0, length);
    const digits = cleanCNPJ.substring(length);
    let sum = 0;
    let pos = length - 7;
    
    // Primeiro dígito verificador
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) {
      return false;
    }
    
    // Segundo dígito verificador
    length = 13;
    numbers = cleanCNPJ.substring(0, length);
    sum = 0;
    pos = length - 7;
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(1))) {
      return false;
    }
    
    return true;
  }
}
```

---

## 🧪 Código de Teste

### **Arquivo:** `backend/test-new-field-types.js`

```javascript
const axios = require('axios');

const API_URL = 'http://localhost:3001/api';
const TOKEN = 'seu-token-jwt-aqui';

async function testNewFieldTypes() {
  console.log('🧪 Testando novos tipos de campo...\n');
  
  // 1. Criar formulário com todos os tipos
  try {
    const form = await axios.post(`${API_URL}/forms`, {
      title: 'Teste - Todos os Tipos',
      description: 'Formulário para testar novos tipos de campo',
      formSchema: {
        fields: [
          {
            id: 'field_rating',
            type: 'rating',
            label: 'Avalie nosso serviço',
            required: true
          },
          {
            id: 'field_url',
            type: 'url',
            label: 'Site da empresa',
            required: false
          },
          {
            id: 'field_phone',
            type: 'phone',
            label: 'Telefone',
            required: true
          },
          {
            id: 'field_cep',
            type: 'cep',
            label: 'CEP',
            required: true
          },
          {
            id: 'field_cpf',
            type: 'cpf',
            label: 'CPF',
            required: true
          },
          {
            id: 'field_cnpj',
            type: 'cnpj',
            label: 'CNPJ',
            required: false
          }
        ],
        settings: {
          allowMultipleSubmissions: true,
          requireAuthentication: false,
          submitButtonText: 'Enviar'
        }
      },
      isPublished: true
    }, {
      headers: { Authorization: `Bearer ${TOKEN}` }
    });
    
    console.log('✅ Formulário criado:', form.data.data.id);
    return form.data.data.id;
  } catch (error) {
    console.error('❌ Erro ao criar formulário:', error.response?.data);
    return null;
  }
}

async function testValidSubmission(formId) {
  console.log('\n🧪 Testando submissão VÁLIDA...\n');
  
  try {
    const submission = await axios.post(`${API_URL}/submissions`, {
      formId: formId,
      submissionData: {
        field_rating: 5,
        field_url: 'https://exemplo.com.br',
        field_phone: '(11) 98765-4321',
        field_cep: '01310-100',
        field_cpf: '123.456.789-09',
        field_cnpj: '11.222.333/0001-81'
      }
    }, {
      headers: { Authorization: `Bearer ${TOKEN}` }
    });
    
    console.log('✅ Submissão VÁLIDA aceita:', submission.data.data.id);
  } catch (error) {
    console.error('❌ Erro (não esperado):', error.response?.data);
  }
}

async function testInvalidSubmission(formId) {
  console.log('\n🧪 Testando submissão INVÁLIDA...\n');
  
  const testCases = [
    {
      name: 'Rating inválido (maior que 5)',
      data: { field_rating: 10 }
    },
    {
      name: 'URL inválida',
      data: { field_rating: 5, field_url: 'nao-e-url', field_phone: '(11) 98765-4321', field_cep: '01310-100', field_cpf: '123.456.789-09' }
    },
    {
      name: 'Telefone inválido',
      data: { field_rating: 5, field_phone: '123', field_cep: '01310-100', field_cpf: '123.456.789-09' }
    },
    {
      name: 'CEP inválido',
      data: { field_rating: 5, field_phone: '(11) 98765-4321', field_cep: '123', field_cpf: '123.456.789-09' }
    },
    {
      name: 'CPF inválido (todos iguais)',
      data: { field_rating: 5, field_phone: '(11) 98765-4321', field_cep: '01310-100', field_cpf: '111.111.111-11' }
    },
    {
      name: 'CNPJ inválido',
      data: { field_rating: 5, field_phone: '(11) 98765-4321', field_cep: '01310-100', field_cpf: '123.456.789-09', field_cnpj: '11.111.111/1111-11' }
    }
  ];
  
  for (const testCase of testCases) {
    try {
      await axios.post(`${API_URL}/submissions`, {
        formId: formId,
        submissionData: testCase.data
      }, {
        headers: { Authorization: `Bearer ${TOKEN}` }
      });
      
      console.log(`❌ ${testCase.name}: ACEITO (deveria rejeitar!)`);
    } catch (error) {
      console.log(`✅ ${testCase.name}: REJEITADO corretamente`);
      console.log(`   Erro: ${error.response?.data.message}`);
    }
  }
}

// Executar testes
(async () => {
  const formId = await testNewFieldTypes();
  if (formId) {
    await testValidSubmission(formId);
    await testInvalidSubmission(formId);
  }
})();
```

---

## 🔧 CORREÇÃO 3: Adicionar Métodos Utilitários

**Arquivo:** `backend/src/services/submissionValidator.ts`

### Encontre (linha ~284):
```typescript
  private static isValidDate(value: any): boolean {
    const date = new Date(value);
    return date instanceof Date && !isNaN(date.getTime());
  }
}  // ← Fechar classe AQUI está
```

### Adicione ANTES do fechamento da classe (substituir apenas a última linha):
```typescript
  private static isValidDate(value: any): boolean {
    const date = new Date(value);
    return date instanceof Date && !isNaN(date.getTime());
  }
  
  /**
   * Valida URL
   */
  private static isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      // Verifica se tem protocolo válido
      return ['http:', 'https:'].includes(urlObj.protocol);
    } catch {
      return false;
    }
  }

  /**
   * Valida telefone brasileiro
   * Aceita: (11) 99999-9999, 11999999999, +55 11 99999-9999
   */
  private static isValidBrazilianPhone(phone: string): boolean {
    // Remove espaços, parênteses, traços e +
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    
    // Remove código do país +55 se existir
    const phoneWithoutCountryCode = cleanPhone.replace(/^\+?55/, '');
    
    // Verifica se tem 10 ou 11 dígitos (fixo ou celular)
    if (phoneWithoutCountryCode.length !== 10 && phoneWithoutCountryCode.length !== 11) {
      return false;
    }
    
    // Verifica se todos são números
    if (!/^\d+$/.test(phoneWithoutCountryCode)) {
      return false;
    }
    
    // Verifica DDD válido (11 a 99)
    const ddd = parseInt(phoneWithoutCountryCode.substring(0, 2));
    if (ddd < 11 || ddd > 99) {
      return false;
    }
    
    // Se for celular (11 dígitos), verifica se começa com 9
    if (phoneWithoutCountryCode.length === 11) {
      const firstDigit = phoneWithoutCountryCode.charAt(2);
      if (firstDigit !== '9') {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Valida CEP brasileiro
   * Formato: 00000-000 ou 00000000
   */
  private static isValidCEP(cep: string): boolean {
    const cleanCEP = cep.replace(/\D/g, '');
    
    // Verifica se tem exatamente 8 dígitos
    if (cleanCEP.length !== 8) {
      return false;
    }
    
    // Verifica se não são todos números iguais
    if (/^(\d)\1{7}$/.test(cleanCEP)) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CPF brasileiro (com dígitos verificadores)
   */
  private static isValidCPF(cpf: string): boolean {
    // Remove caracteres não numéricos
    const cleanCPF = cpf.replace(/\D/g, '');
    
    // Verifica se tem 11 dígitos
    if (cleanCPF.length !== 11) {
      return false;
    }
    
    // Verifica se todos os dígitos são iguais (CPFs inválidos conhecidos)
    // Ex: 111.111.111-11, 222.222.222-22, etc.
    if (/^(\d)\1{10}$/.test(cleanCPF)) {
      return false;
    }
    
    // Validação do primeiro dígito verificador
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(9))) {
      return false;
    }
    
    // Validação do segundo dígito verificador
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(10))) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CNPJ brasileiro (com dígitos verificadores)
   */
  private static isValidCNPJ(cnpj: string): boolean {
    // Remove caracteres não numéricos
    const cleanCNPJ = cnpj.replace(/\D/g, '');
    
    // Verifica se tem 14 dígitos
    if (cleanCNPJ.length !== 14) {
      return false;
    }
    
    // Verifica se todos os dígitos são iguais (CNPJs inválidos conhecidos)
    if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
      return false;
    }
    
    // Validação dos dígitos verificadores
    let length = 12;
    let numbers = cleanCNPJ.substring(0, length);
    const digits = cleanCNPJ.substring(length);
    let sum = 0;
    let pos = length - 7;
    
    // Primeiro dígito verificador
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) {
      return false;
    }
    
    // Segundo dígito verificador
    length = 13;
    numbers = cleanCNPJ.substring(0, length);
    sum = 0;
    pos = length - 7;
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(1))) {
      return false;
    }
    
    return true;
  }
}
```

---

## 📝 Ordem de Implementação

### Passo 1: Backup
```bash
cd backend
git checkout -b fix/formbuilder-field-types
```

### Passo 2: Atualizar schemas.ts
- Copiar código da CORREÇÃO 1
- Aplicar no arquivo
- Salvar

### Passo 3: Atualizar submissionValidator.ts
- Copiar código da CORREÇÃO 2 (cases)
- Copiar código da CORREÇÃO 3 (métodos)
- Aplicar no arquivo
- Salvar

### Passo 4: Reiniciar servidor
```bash
npm run dev
```

### Passo 5: Testar
```bash
node test-new-field-types.js
```

---

## ✅ Verificação Pós-Implementação

Após implementar as correções, verificar:

- [ ] Formulário com rating é criado sem erro
- [ ] Formulário com url é criado sem erro
- [ ] Formulário com phone é criado sem erro
- [ ] Formulário com cep é criado sem erro
- [ ] Formulário com cpf é criado sem erro
- [ ] Formulário com cnpj é criado sem erro
- [ ] Submissão com CPF válido é aceita
- [ ] Submissão com CPF inválido é rejeitada (111.111.111-11)
- [ ] Submissão com CNPJ válido é aceita
- [ ] Submissão com CNPJ inválido é rejeitada
- [ ] Submissão com telefone válido é aceita
- [ ] Submissão com telefone inválido é rejeitada
- [ ] Submissão com CEP válido é aceita
- [ ] Submissão com URL válida é aceita
- [ ] Submissão com rating entre 1-5 é aceita
- [ ] Submissão com rating fora de 1-5 é rejeitada

---

## 🎯 Resultado Esperado

Após implementar estas correções:

✅ **100% de compatibilidade** entre frontend e backend  
✅ **Validações brasileiras** funcionando (CPF, CNPJ, CEP, Phone)  
✅ **Todos os 16 tipos de campo** suportados  
✅ **Mensagens de erro** claras e específicas  
✅ **Sistema robusto** e confiável  

---

**IMPORTANTE:** Execute estas correções o quanto antes para evitar problemas em produção!

🔴 **Status Atual:** CRÍTICO - Sistema parcialmente quebrado
🟢 **Status Após Correção:** FUNCIONAL - Todos os tipos suportados

---

**Tempo Total Estimado:** 2-3 horas  
**Complexidade:** Média  
**Risco:** Baixo (apenas adições, sem quebras)

---

Boa implementação! 🚀

# 🧪 **GUIA DE TESTES - JAPHub**

Este guia fornece informações detalhadas sobre como testar o sistema JAPHub.

---

## 🎯 **Visão Geral dos Testes**

O JAPHub possui uma estratégia de testes abrangente que inclui:
- **Testes Unitários:** Componentes e funções individuais
- **Testes de Integração:** Interação entre componentes
- **Testes E2E:** Fluxos completos do usuário
- **Testes de Acessibilidade:** Conformidade com WCAG

---

## 🚀 **Como Executar os Testes**

### **Pré-requisitos**
```bash
# Instalar dependências
npm run install:all

# Configurar banco de dados de teste
cd database
npm run setup:test
```

### **Comandos de Teste**
```bash
# Testes unitários - Frontend
cd frontend
npm test

# Testes unitários - Backend
cd backend
npm test

# Testes com coverage
npm run test:coverage

# Testes em modo watch
npm run test:watch

# Testes E2E
npm run test:e2e

# Testes de acessibilidade
npm run test:a11y

# Todos os testes
npm run test:all
```

---

## 🧪 **Testes Unitários**

### **Estrutura de Testes**
```
src/
├── components/
│   └── __tests__/
│       ├── Button.test.tsx
│       ├── Form.test.tsx
│       ├── Table.test.tsx
│       └── Modal.test.tsx
├── hooks/
│   └── __tests__/
│       ├── useAuth.test.ts
│       ├── useForms.test.ts
│       └── useSubmissions.test.ts
├── utils/
│   └── __tests__/
│       ├── validation.test.ts
│       ├── formatting.test.ts
│       └── constants.test.ts
└── services/
    └── __tests__/
        ├── authService.test.ts
        ├── formService.test.ts
        └── submissionService.test.ts
```

### **Testando Componentes React**
```typescript
// Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button Component', () => {
  it('renders with correct text', () => {
    render(<Button variant="primary">Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('applies correct variant classes', () => {
    render(<Button variant="secondary">Click me</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('btn-secondary');
  });

  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button variant="primary" onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button variant="primary" disabled>Click me</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows loading state correctly', () => {
    render(<Button variant="primary" loading>Click me</Button>);
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });
});
```

### **Testando Hooks Customizados**
```typescript
// useAuth.test.ts
import { renderHook, act } from '@testing-library/react';
import { useAuth } from '../useAuth';
import { AuthProvider } from '../AuthProvider';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('useAuth Hook', () => {
  it('should return initial state', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(true);
  });

  it('should login user successfully', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    await act(async () => {
      await result.current.login('test-token');
    });
    
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toBeDefined();
  });

  it('should logout user', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    // First login
    await act(async () => {
      await result.current.login('test-token');
    });
    
    // Then logout
    act(() => {
      result.current.logout();
    });
    
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });
});
```

### **Testando Utilitários**
```typescript
// validation.test.ts
import { validateEmail, validateCPF, validatePhone } from '../validation';

describe('Validation Utils', () => {
  describe('validateEmail', () => {
    it('should validate correct email addresses', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name@domain.co.uk')).toBe(true);
      expect(validateEmail('test+tag@example.org')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(validateEmail('invalid-email')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('')).toBe(false);
    });
  });

  describe('validateCPF', () => {
    it('should validate correct CPF numbers', () => {
      expect(validateCPF('11144477735')).toBe(true);
      expect(validateCPF('12345678909')).toBe(true);
    });

    it('should reject invalid CPF numbers', () => {
      expect(validateCPF('12345678901')).toBe(false);
      expect(validateCPF('00000000000')).toBe(false);
      expect(validateCPF('11111111111')).toBe(false);
    });
  });
});
```

---

## 🔗 **Testes de Integração**

### **Testando Fluxos de Formulário**
```typescript
// FormIntegration.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Form } from '../Form';
import { FormProvider } from '../../contexts/FormContext';
import { MockedProvider } from '@apollo/client/testing';

const renderForm = (props = {}) => {
  return render(
    <MockedProvider mocks={[]} addTypename={false}>
      <FormProvider>
        <Form {...props} />
      </FormProvider>
    </MockedProvider>
  );
};

describe('Form Integration', () => {
  it('should submit form with valid data', async () => {
    const onSubmit = jest.fn();
    renderForm({ onSubmit });
    
    // Fill form fields
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'João Silva' }
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'joao@email.com' }
    });
    fireEvent.change(screen.getByLabelText('Telefone'), {
      target: { value: '(11) 99999-9999' }
    });
    
    // Submit form
    fireEvent.click(screen.getByText('Enviar'));
    
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'João Silva',
        email: 'joao@email.com',
        phone: '(11) 99999-9999'
      });
    });
  });

  it('should show validation errors for invalid data', async () => {
    renderForm();
    
    // Submit empty form
    fireEvent.click(screen.getByText('Enviar'));
    
    await waitFor(() => {
      expect(screen.getByText('Nome é obrigatório')).toBeInTheDocument();
      expect(screen.getByText('Email é obrigatório')).toBeInTheDocument();
    });
  });

  it('should save draft automatically', async () => {
    renderForm();
    
    // Fill some fields
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'João Silva' }
    });
    
    // Wait for auto-save
    await waitFor(() => {
      expect(screen.getByText('Rascunho salvo')).toBeInTheDocument();
    });
  });
});
```

### **Testando API Integration**
```typescript
// apiIntegration.test.ts
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import { render, screen, waitFor } from '@testing-library/react';
import { FormList } from '../FormList';
import { formService } from '../services/formService';

const server = setupServer(
  rest.get('/api/forms', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: [
          {
            id: '1',
            title: 'Formulário de Teste',
            description: 'Descrição do teste',
            isPublished: true
          }
        ]
      })
    );
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('API Integration', () => {
  it('should fetch and display forms', async () => {
    render(<FormList />);
    
    await waitFor(() => {
      expect(screen.getByText('Formulário de Teste')).toBeInTheDocument();
    });
  });

  it('should handle API errors gracefully', async () => {
    server.use(
      rest.get('/api/forms', (req, res, ctx) => {
        return res(ctx.status(500));
      })
    );
    
    render(<FormList />);
    
    await waitFor(() => {
      expect(screen.getByText('Erro ao carregar formulários')).toBeInTheDocument();
    });
  });
});
```

---

## 🎭 **Testes E2E**

### **Configuração do Cypress**
```typescript
// cypress/e2e/form-submission.cy.ts
describe('Form Submission Flow', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.login('admin@japura.com.br', 'admin123');
  });

  it('should complete form submission flow', () => {
    // Navigate to forms
    cy.get('[data-testid="forms-link"]').click();
    
    // Select a form
    cy.get('[data-testid="form-card"]').first().click();
    
    // Fill form fields
    cy.get('[data-testid="field-name"]').type('João Silva');
    cy.get('[data-testid="field-email"]').type('joao@email.com');
    cy.get('[data-testid="field-phone"]').type('(11) 99999-9999');
    
    // Submit form
    cy.get('[data-testid="submit-button"]').click();
    
    // Verify success message
    cy.get('[data-testid="success-message"]').should('be.visible');
    cy.get('[data-testid="success-message"]').should('contain', 'Formulário enviado com sucesso');
  });

  it('should validate required fields', () => {
    cy.get('[data-testid="forms-link"]').click();
    cy.get('[data-testid="form-card"]').first().click();
    
    // Try to submit empty form
    cy.get('[data-testid="submit-button"]').click();
    
    // Verify validation errors
    cy.get('[data-testid="field-name-error"]').should('contain', 'Nome é obrigatório');
    cy.get('[data-testid="field-email-error"]').should('contain', 'Email é obrigatório');
  });

  it('should save draft automatically', () => {
    cy.get('[data-testid="forms-link"]').click();
    cy.get('[data-testid="form-card"]').first().click();
    
    // Fill some fields
    cy.get('[data-testid="field-name"]').type('João Silva');
    
    // Wait for auto-save
    cy.get('[data-testid="draft-saved"]').should('be.visible');
  });
});
```

### **Testes de Autenticação**
```typescript
// cypress/e2e/auth.cy.ts
describe('Authentication Flow', () => {
  it('should login with valid credentials', () => {
    cy.visit('/login');
    
    cy.get('[data-testid="email-input"]').type('admin@japura.com.br');
    cy.get('[data-testid="password-input"]').type('admin123');
    cy.get('[data-testid="login-button"]').click();
    
    cy.url().should('include', '/dashboard');
    cy.get('[data-testid="user-menu"]').should('contain', 'Admin');
  });

  it('should show error for invalid credentials', () => {
    cy.visit('/login');
    
    cy.get('[data-testid="email-input"]').type('invalid@email.com');
    cy.get('[data-testid="password-input"]').type('wrongpassword');
    cy.get('[data-testid="login-button"]').click();
    
    cy.get('[data-testid="error-message"]').should('contain', 'Credenciais inválidas');
  });

  it('should logout successfully', () => {
    cy.login('admin@japura.com.br', 'admin123');
    
    cy.get('[data-testid="user-menu"]').click();
    cy.get('[data-testid="logout-button"]').click();
    
    cy.url().should('include', '/login');
  });
});
```

---

## ♿ **Testes de Acessibilidade**

### **Configuração do Jest Axe**
```typescript
// setupTests.ts
import { toHaveNoViolations } from 'jest-axe';
import '@testing-library/jest-dom';

expect.extend(toHaveNoViolations);
```

### **Testando Acessibilidade**
```typescript
// accessibility.test.tsx
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { Button } from '../Button';
import { Form } from '../Form';

expect.extend(toHaveNoViolations);

describe('Accessibility Tests', () => {
  it('should not have accessibility violations in Button', async () => {
    const { container } = render(<Button variant="primary">Click me</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('should not have accessibility violations in Form', async () => {
    const { container } = render(
      <Form>
        <input type="text" aria-label="Nome" />
        <input type="email" aria-label="Email" />
        <button type="submit">Enviar</button>
      </Form>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('should have proper ARIA labels', () => {
    render(<Button variant="primary" aria-label="Salvar formulário">Salvar</Button>);
    expect(screen.getByLabelText('Salvar formulário')).toBeInTheDocument();
  });
});
```

---

## 📊 **Cobertura de Testes**

### **Configuração do Coverage**
```json
// jest.config.js
module.exports = {
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/index.tsx',
    '!src/setupTests.ts'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
```

### **Relatórios de Coverage**
```bash
# Gerar relatório de coverage
npm run test:coverage

# Abrir relatório no navegador
npm run test:coverage:open

# Gerar relatório em diferentes formatos
npm run test:coverage:json
npm run test:coverage:lcov
```

---

## 🚀 **Testes de Performance**

### **Testes de Performance de Componentes**
```typescript
// performance.test.tsx
import { render } from '@testing-library/react';
import { FormList } from '../FormList';

describe('Performance Tests', () => {
  it('should render large form list efficiently', () => {
    const startTime = performance.now();
    
    render(<FormList forms={generateLargeFormList(1000)} />);
    
    const endTime = performance.now();
    const renderTime = endTime - startTime;
    
    // Should render in less than 100ms
    expect(renderTime).toBeLessThan(100);
  });

  it('should handle rapid state updates', () => {
    const { rerender } = render(<FormList forms={[]} />);
    
    const startTime = performance.now();
    
    // Simulate rapid updates
    for (let i = 0; i < 100; i++) {
      rerender(<FormList forms={generateFormList(i)} />);
    }
    
    const endTime = performance.now();
    const updateTime = endTime - startTime;
    
    // Should handle updates efficiently
    expect(updateTime).toBeLessThan(500);
  });
});
```

---

## 🔧 **Mocks e Fixtures**

### **Mock de APIs**
```typescript
// mocks/apiMocks.ts
export const mockFormData = {
  id: '1',
  title: 'Formulário de Teste',
  description: 'Descrição do teste',
  isPublished: true,
  formSchema: {
    fields: [
      {
        id: 'name',
        type: 'text',
        label: 'Nome',
        required: true
      },
      {
        id: 'email',
        type: 'email',
        label: 'Email',
        required: true
      }
    ]
  }
};

export const mockSubmissionData = {
  id: '1',
  formId: '1',
  submissionData: {
    name: 'João Silva',
    email: 'joao@email.com'
  },
  status: 'pending',
  createdAt: '2024-01-15T10:30:00Z'
};
```

### **Mock de Contexts**
```typescript
// mocks/contextMocks.tsx
import React from 'react';
import { AuthContext } from '../contexts/AuthContext';

export const MockAuthProvider = ({ children, user = null, isLoading = false }) => (
  <AuthContext.Provider value={{
    user,
    isAuthenticated: !!user,
    isLoading,
    login: jest.fn(),
    logout: jest.fn(),
    refreshToken: jest.fn()
  }}>
    {children}
  </AuthContext.Provider>
);
```

---

## 📝 **Escrevendo Testes Eficazes**

### **Boas Práticas**
```typescript
// ✅ Bons testes
describe('Button Component', () => {
  it('should call onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByRole('button'));
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});

// ❌ Testes ruins
describe('Button', () => {
  it('works', () => {
    render(<Button>Click me</Button>);
    // Não testa nada específico
  });
});
```

### **Dicas para Testes**
1. **Teste comportamento, não implementação**
2. **Use dados de teste realistas**
3. **Mantenha testes independentes**
4. **Use nomes descritivos**
5. **Teste casos de erro**
6. **Mantenha testes simples**

---

## 🎯 **Cenários de Teste**

### **Cenários Principais**
```typescript
// Cenário 1: Criação de Formulário
describe('Form Creation Scenario', () => {
  it('should create form with all field types', () => {
    // Test creation with all 18 field types
  });
  
  it('should validate form schema', () => {
    // Test schema validation
  });
  
  it('should save form successfully', () => {
    // Test form saving
  });
});

// Cenário 2: Submissão de Formulário
describe('Form Submission Scenario', () => {
  it('should submit form with valid data', () => {
    // Test successful submission
  });
  
  it('should validate required fields', () => {
    // Test validation
  });
  
  it('should handle submission errors', () => {
    // Test error handling
  });
});

// Cenário 3: Aprovação de Submissão
describe('Submission Approval Scenario', () => {
  it('should approve submission', () => {
    // Test approval flow
  });
  
  it('should reject submission with comments', () => {
    // Test rejection flow
  });
  
  it('should notify user of status change', () => {
    // Test notifications
  });
});
```

---

## 📚 **Recursos Adicionais**

### **Documentação de Testes**
- [Testing Library Documentation](https://testing-library.com/docs/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Cypress Documentation](https://docs.cypress.io/)
- [Jest Axe Documentation](https://github.com/nickcolley/jest-axe)

### **Ferramentas Úteis**
- **MSW (Mock Service Worker):** Para mock de APIs
- **Faker.js:** Para geração de dados de teste
- **React Testing Library:** Para testes de componentes
- **Cypress:** Para testes E2E

---

**🧪 Testes são essenciais para manter a qualidade e confiabilidade do JAPHub. Siga este guia para escrever testes eficazes e manter a cobertura adequada.**

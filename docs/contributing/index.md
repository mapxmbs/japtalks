# 🤝 **GUIA DE CONTRIBUIÇÃO - JAPHub**

Este guia fornece informações essenciais para contribuir com o projeto JAPHub.

---

## 🎯 **Como Contribuir**

### **1. Reportar Bugs**
- Use o sistema de Issues do GitHub
- Inclua informações detalhadas sobre o bug
- Anexe logs e screenshots quando relevante
- Verifique se o bug já foi reportado

### **2. Sugerir Funcionalidades**
- Abra uma Issue com a tag `enhancement`
- Descreva a funcionalidade proposta
- Explique o caso de uso e benefícios
- Considere a complexidade de implementação

### **3. Contribuir com Código**
- Faça um Fork do repositório
- Crie uma branch para sua feature
- Siga os padrões de código estabelecidos
- Submeta um Pull Request

---

## 📋 **Processo de Desenvolvimento**

### **Fluxo de Branches**
```bash
# Branch principal
main                    # Produção estável

# Branches de desenvolvimento
develop                 # Desenvolvimento principal
feature/feature-name    # Novas funcionalidades
bugfix/bug-description  # Correções de bugs
hotfix/urgent-fix       # Correções urgentes

# Branches de release
release/version-number  # Preparação de releases
```

### **Convenção de Nomes**
```bash
# Features
feature/form-validation
feature/user-dashboard
feature/api-integration

# Bug fixes
bugfix/login-error
bugfix/form-submission
bugfix/ui-layout

# Hotfixes
hotfix/security-patch
hotfix/critical-bug
```

---

## 🛠️ **Configuração do Ambiente**

### **Pré-requisitos**
- Node.js 18+
- PostgreSQL 14+
- Git
- Editor de código (VS Code recomendado)

### **Setup Inicial**
```bash
# 1. Fork e clone o repositório
git clone https://github.com/seu-usuario/japhub.git
cd japhub

# 2. Instalar dependências
npm run install:all

# 3. Configurar banco de dados
cd database
npm run setup

# 4. Configurar variáveis de ambiente
cp backend/env.example backend/.env
cp frontend/env.example frontend/.env

# 5. Iniciar em desenvolvimento
npm run dev
```

### **Configuração do Editor**
```json
// .vscode/settings.json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.preferences.importModuleSpecifier": "relative"
}
```

---

## 📝 **Padrões de Código**

### **TypeScript**
```typescript
// ✅ Bom
interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
}

const createUser = async (userData: CreateUserData): Promise<User> => {
  try {
    const user = await userService.create(userData);
    return user;
  } catch (error) {
    logger.error('Erro ao criar usuário:', error);
    throw new Error('Falha na criação do usuário');
  }
};

// ❌ Ruim
const createUser = async (userData: any) => {
  const user = await userService.create(userData);
  return user;
};
```

### **React Components**
```typescript
// ✅ Bom
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'danger';
  size: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}

export const Button: React.FC<ButtonProps> = ({
  variant,
  size,
  disabled = false,
  children,
  onClick
}) => {
  const baseClasses = 'btn';
  const variantClasses = `btn-${variant}`;
  const sizeClasses = `btn-${size}`;
  
  const className = clsx(baseClasses, variantClasses, sizeClasses, {
    'btn-disabled': disabled
  });
  
  return (
    <button
      className={className}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

// ❌ Ruim
export const Button = ({ variant, children, onClick }) => {
  return (
    <button className={`btn btn-${variant}`} onClick={onClick}>
      {children}
    </button>
  );
};
```

### **API Routes**
```typescript
// ✅ Bom
router.get('/users', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const users = await userService.getUsers({
      page: Number(page),
      limit: Number(limit)
    });
    
    res.json({
      success: true,
      data: users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: users.length
      }
    });
  } catch (error) {
    logger.error('Erro ao buscar usuários:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// ❌ Ruim
router.get('/users', async (req, res) => {
  const users = await userService.getUsers();
  res.json(users);
});
```

---

## 🧪 **Testes**

### **Estrutura de Testes**
```
src/
├── components/
│   └── __tests__/
│       ├── Button.test.tsx
│       ├── Form.test.tsx
│       └── Table.test.tsx
├── hooks/
│   └── __tests__/
│       ├── useAuth.test.ts
│       └── useForms.test.ts
├── utils/
│   └── __tests__/
│       ├── validation.test.ts
│       └── formatting.test.ts
└── pages/
    └── __tests__/
        ├── Dashboard.test.tsx
        └── Forms.test.tsx
```

### **Testes Unitários**
```typescript
// Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('renders with correct text', () => {
    render(<Button variant="primary">Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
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
});
```

### **Testes de Integração**
```typescript
// Form.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Form } from '../Form';
import { FormProvider } from '../../contexts/FormContext';

const renderForm = (props = {}) => {
  return render(
    <FormProvider>
      <Form {...props} />
    </FormProvider>
  );
};

describe('Form Integration', () => {
  it('submits form with valid data', async () => {
    const onSubmit = jest.fn();
    renderForm({ onSubmit });
    
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'João Silva' }
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'joao@email.com' }
    });
    
    fireEvent.click(screen.getByText('Enviar'));
    
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'João Silva',
        email: 'joao@email.com'
      });
    });
  });
});
```

### **Comandos de Teste**
```bash
# Executar todos os testes
npm test

# Executar testes em modo watch
npm run test:watch

# Executar testes com coverage
npm run test:coverage

# Executar testes E2E
npm run test:e2e

# Executar testes de acessibilidade
npm run test:a11y
```

---

## 📦 **Commits**

### **Convenção de Commits**
Usamos o padrão [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### **Tipos de Commit**
- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `docs`: Documentação
- `style`: Formatação, sem mudanças de código
- `refactor`: Refatoração de código
- `test`: Adição ou correção de testes
- `chore`: Mudanças em build, dependências, etc.

### **Exemplos**
```bash
# ✅ Bons commits
feat(auth): add Google OAuth integration
fix(forms): resolve validation error on date fields
docs(api): update authentication endpoints
refactor(components): extract common button logic
test(utils): add validation tests

# ❌ Maus commits
fix bug
update code
changes
wip
```

---

## 🔄 **Pull Requests**

### **Template de PR**
```markdown
## Descrição
Breve descrição das mudanças realizadas.

## Tipo de Mudança
- [ ] Bug fix (mudança que corrige um problema)
- [ ] Nova funcionalidade (mudança que adiciona funcionalidade)
- [ ] Breaking change (mudança que quebra compatibilidade)
- [ ] Documentação (mudanças apenas na documentação)

## Como Testar
1. Passo 1
2. Passo 2
3. Passo 3

## Checklist
- [ ] Meu código segue os padrões estabelecidos
- [ ] Realizei auto-review do meu código
- [ ] Adicionei testes que provam que minha correção é eficaz
- [ ] Novos e antigos testes passam localmente
- [ ] Atualizei a documentação necessária

## Screenshots (se aplicável)
Adicione screenshots para ajudar a explicar sua mudança.

## Issues Relacionadas
Closes #123
```

### **Processo de Review**
1. **Auto-review:** Revise seu próprio código antes de submeter
2. **Testes:** Certifique-se de que todos os testes passam
3. **Documentação:** Atualize documentação se necessário
4. **Review:** Aguarde review de pelo menos 1 mantenedor
5. **Aprovação:** Após aprovação, merge será realizado

---

## 🐛 **Debugging**

### **Logs e Debugging**
```typescript
// ✅ Uso correto de logs
import { logger } from '../utils/logger';

const processSubmission = async (submission: Submission) => {
  logger.info('Processando submissão', { submissionId: submission.id });
  
  try {
    const result = await submissionService.process(submission);
    logger.info('Submissão processada com sucesso', { 
      submissionId: submission.id,
      resultId: result.id 
    });
    return result;
  } catch (error) {
    logger.error('Erro ao processar submissão', { 
      submissionId: submission.id,
      error: error.message 
    });
    throw error;
  }
};

// ❌ Uso incorreto
console.log('Debug:', submission);
console.error('Erro:', error);
```

### **Ferramentas de Debug**
- **React DevTools:** Para debugging de componentes
- **Redux DevTools:** Para debugging de estado
- **Network Tab:** Para debugging de requisições
- **Console:** Para logs e debugging

---

## 📚 **Recursos Úteis**

### **Documentação**
- [React Documentation](https://reactjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [Node.js Documentation](https://nodejs.org/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs)

### **Ferramentas**
- [ESLint](https://eslint.org/) - Linting de código
- [Prettier](https://prettier.io/) - Formatação de código
- [Jest](https://jestjs.io/) - Framework de testes
- [Testing Library](https://testing-library.com/) - Testes de componentes

### **Guias**
- [Git Flow](https://nvie.com/posts/a-successful-git-branching-model/)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Semantic Versioning](https://semver.org/)

---

## ❓ **Dúvidas Frequentes**

### **Como reportar um bug?**
1. Verifique se o bug já foi reportado
2. Crie uma nova issue com a tag `bug`
3. Inclua informações detalhadas
4. Anexe logs e screenshots

### **Como sugerir uma nova funcionalidade?**
1. Crie uma issue com a tag `enhancement`
2. Descreva o caso de uso
3. Explique os benefícios
4. Considere a complexidade

### **Como contribuir com código?**
1. Fork o repositório
2. Crie uma branch para sua feature
3. Siga os padrões de código
4. Submeta um Pull Request

### **Como obter ajuda?**
- Abra uma issue no GitHub
- Entre em contato com a equipe
- Consulte a documentação

---

## 🎯 **Expectativas**

### **Código de Conduta**
- Seja respeitoso e construtivo
- Ajude outros contribuidores
- Mantenha discussões focadas
- Respeite decisões da equipe

### **Qualidade**
- Código limpo e bem documentado
- Testes adequados
- Performance considerada
- Acessibilidade mantida

### **Comunicação**
- Seja claro e objetivo
- Use português brasileiro
- Inclua contexto relevante
- Responda em tempo hábil

---

**🤝 Obrigado por contribuir com o JAPHub! Sua contribuição é muito importante para o sucesso do projeto.**

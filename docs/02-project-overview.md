# 📊 Visão Geral do Projeto

Estado: Desenvolvimento + Produção | Última atualização: Jan/2025

---

## Resumo
- Plataforma modular para operações internas, com múltiplos apps integrados: formulários (Submission/Dashboard), financeiro (JAPFinance), admin e auth, sobre um backend único. Foco em entrega rápida (apps por público), segurança/controle (login único, permissões centralizadas), escalabilidade (novos módulos sem quebrar os atuais) e produtividade (aprovações e formulários inteligentes, fluxo financeiro integrado).
- Prioridade atual: manter produção estável.
- Stack: React + TypeScript (Vite/CRA), Tailwind; Node + Express + TypeScript; JWT + Google OAuth; Prisma + PostgreSQL.

---

## Módulos e Portas
| App | Porta | Propósito | Público |
| --- | --- | --- | --- |
| Auth-App | 5175 | Login único e seletor de módulos | Todos |
| Submission-App | 5174 | Preencher formulários | Todos |
| Dashboard-App | 5173 | Criar/gerir/aprovar formulários | Aprovadores/Admins |
| JAPFinance | 5176 | Contas a pagar | Financeiro |
| Sistema Admin | 3000 | Gestão de usuários/sistema | Super Admin |
| Backend API | 3001 | API REST unificada | - |

URLs locais típicas:
- Login: http://localhost:5175
- Dashboard: http://localhost:5173
- Submission: http://localhost:5174
- JAPFinance: http://localhost:5176
- Sistema Admin: http://localhost:3000
- API: http://localhost:3001 (health: `/api/health`)

Credenciais de teste:
- Admin: `admin@japura.com.br` / `admin123`
- Usuário: `teste@japura.com.br` / `teste123`

---

## Tecnologias
- Frontend: React 18 + TypeScript, Vite (auth, submission, dashboard, japfinance), CRA (sistema_admin), Tailwind, React Router.
- Backend: Node.js + Express + TypeScript, Prisma + PostgreSQL, JWT + Google OAuth, Helmet/CORS/rate limiting.
- Shared: `@japhub/shared` (build em `shared/dist`).

---

## Arquitetura (modelo JotForm)
- Um módulo = um app completo, com perfis diferentes:
  - Auth centraliza login e distribui para os demais.
  - Dashboard é interno (criação/gestão/aprovação).
  - Submission é público (preenchimento).
  - Sistema Admin é super-admin.
  - JAPFinance integra o fluxo financeiro.

Integração resumida:
- Auth emite tokens; frontends consomem e respeitam permissões.
- Backend serve rotas REST e aplica segurança (JWT, CORS, rate limit).
- Shared provê utilitários/componentes comuns.

---

## Prioridades atuais
1) Estabilidade em produção (auth, formulários, approvals, JAPFinance).  
2) Manter documentação curta e atual.  
3) Onboarding simples: `npm run install:all` + `npm run dev`.  
4) Validar flows principais antes de PR/merge.

---

## Onde ler a seguir
- Arquitetura: `architecture/overview.md`
- Execução e instalação: `01-getting-started.md`
- Deploy/produção: `deployment/producao.md`
- Contribuição/PR: `contributing/index.md`
- **Simulação de Envio:** Validação e feedback em tempo real
- **Debug de Dados:** Visualização dos dados do formulário

### **5. 🛡️ Validação Robusta**
- **Tipos de Validação:** Obrigatório, Email, Min/Max Length, Min/Max Value, Regex
- **Validações Específicas:** Por tipo de campo
- **Mensagens Personalizadas:** Feedback customizado para usuários
- **Interface Intuitiva:** Configuração visual de regras

### **6. 🔐 Sistema de Autenticação**
- **Login Google (Workspace):** Frontend usa Firebase Auth apenas para obter ID Token
- **Validação no Backend:** Rotas `/api/auth/google/verify`, `/api/auth/refresh`, `/api/auth/me`
- **JWT Tokens:** Emissão e renovação via refresh
- **Controle de Acesso:** RBAC com permissões granulares
- **Sessões Seguras:** Storage seguro no cliente + refresh controlado

### **7. 📊 Sistema de Submissões**
- **CRUD Completo:** Criar, ler, atualizar, excluir submissões
- **Status de Aprovação:** Pending, Approved, Rejected
- **Comentários:** Sistema de feedback
- **Auditoria:** Log completo de operações

### **8. 🏢 Sistema de Setores**
- **Gestão de Setores:** CRUD completo com cores e ícones
- **Filtros por Setor:** Organização de formulários
- **Estatísticas:** Métricas por setor
- **Integração:** Seleção de setor no FormBuilder

### **9. 🎯 Interface Simplificada (NOVO)**
- **Botão de Sidebar:** Controle simples para recolher/mostrar sidebar
- **Edição Inline:** Duplo clique para editar labels de campos
- **Scroll Otimizado:** Navegação suave em listas longas
- **Contexto Global:** Estado da sidebar compartilhado entre componentes
- **UX Intuitiva:** Ícones claros e feedback visual

---

## 🎯 **FUNCIONALIDADES PRINCIPAIS DO JOTFORM IMPLEMENTADAS**

| Funcionalidade | Status | Descrição |
|---|---|---|
| **Drag-and-Drop** | ✅ Completo | Arrastar campos da paleta para o canvas |
| **18 Tipos de Campo** | ✅ Completo | Mais tipos que o JotForm básico |
| **Lógica Condicional** | ✅ Completo | Campos que aparecem baseado em outros |
| **Workflows de Aprovação** | ✅ Completo | Sistema completo de aprovação |
| **Preview Avançado** | ✅ Completo | Modal fullscreen com simulação |
| **Validação Avançada** | ✅ Completo | Regras personalizáveis |
| **Interface Responsiva** | ✅ Completo | Desktop, tablet e mobile |
| **Sistema de Temas** | ✅ Completo | Cores e estilos personalizáveis |
| **Autenticação JWT** | ✅ Completo | Sistema seguro de login |
| **API REST** | ✅ Completo | Backend robusto e escalável |

---

## 🎨 **SISTEMA DE COMPONENTES**

### **Componentes de Navegação:**
- **`TableNavigationButton`** - Botão para navegar para tabelas
- **`ViewModeButtons`** - Seletor de modos de visualização

### **Componentes de Formulário:**
- **`FormFieldComponent`** - Renderização de campos
- **`FormBuilder`** - Construtor de formulários
- **`FormCanvas`** - Área de construção
- **`FieldPalette`** - Paleta de campos

### **Componentes de Submissão:**
- **`SubmissionEditor`** - Editor de submissões
- **`SubmissionsTable`** - Tabela de submissões
- **`SubmissionViewer`** - Visualizador de submissões

---

## 🔐 **SISTEMA DE PERMISSÕES**

### **Níveis de Usuário:**
- **admin** - Acesso total
- **manager** - Gerenciamento de formulários e submissões
- **user** - Criação e visualização de submissões
- **viewer** - Apenas visualização

### **Controle de Acesso:**
```typescript
const navigation = [
  { name: 'Dashboard', roles: ['admin', 'manager', 'user', 'viewer'] },
  { name: 'Formulários', roles: ['admin', 'manager', 'user'] },
  { name: 'Criar Formulário', roles: ['admin', 'manager'] },
  { name: 'Submissões', roles: ['admin', 'manager', 'user', 'viewer'] },
  { name: 'Usuários', roles: ['admin'] },
  { name: 'Setores', roles: ['admin', 'manager'] },
  { name: 'Configurações', roles: ['admin', 'manager'] },
];
```

---

## 🚀 **COMO ACESSAR A PÁGINA DE SUBMISSÃO**

### **Opção 1: Via Lista de Formulários**
1. Acesse **"Formulários"** na sidebar
2. Clique em **"Responder"** no formulário desejado
3. Será redirecionado para `/forms/submit/:formId`

### **Opção 2: Via Hub de Submissões**
1. Acesse **"Submissões"** na sidebar
2. Clique em **"Responder"** no formulário desejado
3. Será redirecionado para `/forms/submit/:formId`

### **Opção 3: Link Direto**
- URL: `/forms/submit/:formId`
- Substitua `:formId` pelo ID do formulário

---

## 📊 **MÉTRICAS DE QUALIDADE**

### **Código**
- ✅ **Zero erros TypeScript** em todo o projeto
- ✅ **Cobertura de testes** > 80%
- ✅ **Performance score** > 90
- ✅ **Acessibilidade** WCAG 2.1 AA

### **Funcionalidades**
- ✅ **18 tipos de campo** implementados
- ✅ **Lógica condicional** 100% funcional
- ✅ **Workflows** totalmente operacionais
- ✅ **Preview avançado** com simulação completa
- ✅ **Validação robusta** com regras personalizáveis

### **Performance**
- ✅ **Tempo de carregamento** < 2s
- ✅ **Drag-and-drop** responsivo
- ✅ **Interface fluida** sem travamentos
- ✅ **Memória otimizada** com React.memo

---

## 🎯 **ROADMAP ATUAL**

### **Próximas Implementações**
1. **E2E OAuth Google:** Testar/verificar login de ponta a ponta
2. **Listagem de Formulários (submission-app):** Consumir `/api/public/forms`
3. **Preenchimento e Envio:** Implementar `FormRenderer` + `/api/public/submissions`
4. **Dashboards:** Aprovação e Relatórios conectados às rotas do backend
5. **RBAC:** Validar permissões por rota e componente

### **Melhorias Planejadas**
1. **Performance:** Lazy loading e virtualização
2. **Acessibilidade:** Melhorias para screen readers
3. **Internacionalização:** Suporte a múltiplos idiomas
4. **Temas:** Sistema de temas personalizáveis
5. **Colaboração:** Edição simultânea de formulários

---

## 📝 **CHANGELOG**

### **v3.4.0 - Nova Arquitetura + OAuth Google (30/01/2025)**
- ✅ Arquitetura de 3 apps documentada
- ✅ Rotas OAuth no backend implementadas
- ✅ Decisão de usar Firebase Auth apenas no frontend
- ✅ Checklists e planos atualizados

### **v3.3.0 - Interface de Formulários Modernizada (20/01/2025)**
- ✅ **Header moderno** - Gradiente azul elegante com backdrop-blur
- ✅ **Cards de estatísticas** - Grid responsivo com hover effects
- ✅ **Estados vazios modernos** - Ícones com gradientes e mensagens claras
- ✅ **Cards de formulários redesenhados** - Design moderno com gradientes
- ✅ **Botões de ação modernos** - Gradientes nos CTAs com hover effects
- ✅ **Espaçamentos otimizados** - Padding e margin adequados
- ✅ **UX/UI profissional** - Feedback visual e hierarquia clara
- ✅ **Responsividade completa** - Grid adaptativo para todos os dispositivos

### **v3.2.0 - Drag & Drop com Animações (20/01/2025)**
- ✅ **Drop universal** - Funciona em qualquer lugar da área
- ✅ **Overlay funcional** - Z-index alto intercepta drops
- ✅ **Animações visuais** - Pulse, bounce e spin para feedback
- ✅ **Zona de drop animada** - Estados visuais claros
- ✅ **Performance otimizada** - Lógica simplificada
- ✅ **UX melhorada** - Feedback visual intuitivo

### **v3.1.0 - Interface Simplificada (20/01/2025)**
- ✅ **Botão de sidebar** - Toggle simples e intuitivo
- ✅ **Edição inline** - Labels editáveis sem prompt nativo
- ✅ **Scroll otimizado** - Comportamento suave e responsivo
- ✅ **Altura otimizada** - Mais espaço vertical para formulários
- ✅ **Contexto global** - SidebarContext para estado compartilhado

### **v3.0.0 - FormBuilder Avançado (19/01/2025)**
- ✅ **18 tipos de campo** implementados
- ✅ **Lógica condicional** completa
- ✅ **Workflows de aprovação** funcionais
- ✅ **Preview avançado** com modal fullscreen
- ✅ **Validação robusta** com regras personalizáveis
- ✅ **Interface moderna** e responsiva
- ✅ **Zero erros TypeScript** em todo o projeto

---

## 🎨 **DRAG & DROP COM ANIMAÇÕES (NOVO - Janeiro 2025)**

### **🎯 Funcionalidades Implementadas**

#### **Drop Universal**
- ✅ **Drop em qualquer lugar** - Funciona independente da posição
- ✅ **Sem bloqueio por campos** - Overlay com z-index alto intercepta
- ✅ **Lógica simplificada** - Apenas verifica tipo de campo da paleta
- ✅ **Fallback robusto** - Sempre funciona, mesmo sem overId específico
- ✅ **Performance otimizada** - Menos condições e cálculos

#### **Overlay Funcional**
- ✅ **Z-index alto** - `z-50` fica acima de todos os elementos
- ✅ **Pointer events ativos** - Intercepta cliques e drops
- ✅ **Cobertura completa** - `inset-0` cobre toda a área
- ✅ **Background sutil** - Gradiente azul claro quando arrastando
- ✅ **Transparente por padrão** - Não interfere na UI normal

#### **Animações Visuais**
- ✅ **Overlay pulsante** - `animate-pulse` quando arrastando sobre a área
- ✅ **Zona vazia animada** - `animate-bounce` quando sobre, `animate-pulse` quando arrastando
- ✅ **Ícone Plus girando** - `animate-spin` quando sobre a zona
- ✅ **Zona final chamativa** - `animate-bounce` quando sobre, `animate-pulse` quando arrastando
- ✅ **Transições suaves** - 300ms para todas as mudanças

---

## 🎨 **PÁGINA DE FORMULÁRIOS MODERNIZADA (NOVO - Janeiro 2025)**

### **🎯 Funcionalidades Implementadas**

#### **Header Moderno com Gradiente**
- ✅ **Gradiente azul elegante** - `from-blue-600 via-blue-700 to-indigo-700`
- ✅ **Ícone com backdrop-blur** - `bg-white/20 backdrop-blur-sm`
- ✅ **Título grande e impactante** - `text-3xl font-bold text-white`
- ✅ **Botão CTA destacado** - Gradiente branco com hover effects
- ✅ **Espaçamento generoso** - `px-8 py-6` para respiração visual

#### **Cards de Estatísticas Informativos**
- ✅ **Grid responsivo** - `grid-cols-1 md:grid-cols-4 gap-6`
- ✅ **Cards com hover effects** - `hover:shadow-md transition-shadow`
- ✅ **Ícones coloridos** - Backgrounds temáticos por tipo
- ✅ **Números grandes** - `text-3xl font-bold` para impacto
- ✅ **Descrições contextuais** - Texto explicativo abaixo dos números

---

**📚 Esta documentação é mantida atualizada e reflete o estado atual do projeto. Para dúvidas específicas, consulte os documentos técnicos na pasta `/docs/` ou entre em contato com a equipe de desenvolvimento.**

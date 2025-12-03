# JAPForm Interno - Gerenciamento Completo de Formulários

**Versão:** 2.0  
**Data de Atualização:** 20 de Outubro de 2025

Este é o **JAPForm Interno**, o módulo completo de gerenciamento de formulários do ecossistema JAPHub. Aqui administradores criam formulários e aprovadores gerenciam submissões.

## 🎯 Propósito

Sistema completo para:
- ✅ **Criar formulários** com FormBuilder drag-and-drop
- ✅ **Gerenciar formulários** (editar, publicar, deletar)
- ✅ **Aprovar/Rejeitar** submissões no Inbox
- ✅ **Visualizar respostas** em tabelas interativas
- ✅ **Organizar por setores**
- ✅ **Configurar workflows** de aprovação

## 👥 Público

- **Aprovadores:** Podem aprovar/rejeitar e visualizar
- **Admins:** Podem fazer tudo (criar, gerenciar, aprovar)

## 🚀 Tecnologias

- **React 18** + TypeScript
- **Vite** (build tool)
- **Tailwind CSS** (estilização)
- **React Router** (navegação)
- **Recharts** (gráficos)
- **Google Identity Services** (autenticação)
- **Axios** (API calls)
- **Lucide React** (ícones)

## 📁 Estrutura do Projeto

```
dashboard-app/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── auth/          # Componentes de autenticação
│   │   ├── dashboard/     # Componentes do dashboard principal
│   │   ├── approval/      # Componentes de aprovação
│   │   ├── reports/       # Componentes de relatórios
│   │   └── ui/            # Componentes de UI reutilizáveis
│   ├── contexts/          # Contextos React
│   ├── hooks/             # Hooks customizados
│   ├── pages/             # Páginas da aplicação
│   ├── services/          # Serviços de API
│   ├── types/             # Tipos TypeScript
│   ├── utils/             # Utilitários
│   ├── styles/            # Estilos globais
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## 🛠️ Instalação

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Configurar variáveis de ambiente:**
   ```bash
   cp env.example .env
   ```
   
   Edite o arquivo `.env` com suas configurações:
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
   VITE_GOOGLE_REDIRECT_URI=http://localhost:3001/auth/callback
   VITE_API_BASE_URL=http://localhost:3001
   ```

3. **Executar em desenvolvimento:**
   ```bash
   npm run dev
   ```

4. **Build para produção:**
   ```bash
   npm run build
   ```

## 🔐 Sistema de Permissões

A plataforma utiliza um sistema de permissões granular baseado em roles:

### Roles Disponíveis

- **👨‍💼 Administrador** - Acesso total ao sistema
- **✅ Aprovador** - Pode aprovar submissões e visualizar relatórios
- **👁️ Visualizador** - Pode visualizar dados e relatórios
- **✍️ Usuário** - Acesso limitado

### Permissões por Role

| Funcionalidade | Admin | Aprovador | Visualizador | Usuário |
|----------------|-------|-----------|--------------|---------|
| **Visualizar Formulários** | ✅ | ✅ | ✅ | ❌ |
| **Aprovar Submissões** | ✅ | ✅ | ❌ | ❌ |
| **Visualizar Relatórios** | ✅ | ✅ | ✅ | ❌ |
| **Exportar Dados** | ✅ | ✅ | ❌ | ❌ |
| **Gerenciar Usuários** | ✅ | ❌ | ❌ | ❌ |

## 📱 Funcionalidades

### ✅ Implementadas
- [x] Estrutura base do projeto
- [x] Sistema de permissões granular
- [x] Autenticação Google OAuth
- [x] Dashboard principal com estatísticas
- [x] Interface de aprovação de submissões
- [x] Dashboard de relatórios
- [x] Menu lateral adaptativo
- [x] Sistema de tipos TypeScript

### 🚧 Em Desenvolvimento
- [ ] Componentes de dashboard específicos
- [ ] Componentes de aprovação
- [ ] Componentes de relatórios
- [ ] Gráficos interativos
- [ ] Exportação de dados
- [ ] Filtros avançados

## 🎨 Design System

### Cores
- **Primary:** Azul (#3b82f6)
- **Success:** Verde (#22c55e)
- **Warning:** Amarelo (#f59e0b)
- **Danger:** Vermelho (#ef4444)
- **Gray:** Escala de cinzas completa

### Componentes
- **Botões:** `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`
- **Cards:** `.card`, `.card-hover`
- **Sidebar:** `.sidebar`, `.sidebar-item`, `.sidebar-item-active`
- **Tabelas:** `.table`, `.table-header`, `.table-cell`
- **Badges:** `.badge`, `.badge-success`, `.badge-warning`

## 🔧 Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build de produção
- `npm run lint` - Executa linter

## 📊 API Endpoints

### Dashboard
- `GET /api/dashboard/stats` - Estatísticas gerais
- `GET /api/dashboard/activity` - Atividades recentes

### Aprovação
- `GET /api/dashboard/submissions` - Lista de submissões
- `POST /api/dashboard/approve` - Aprovar submissão
- `POST /api/dashboard/reject` - Rejeitar submissão

### Relatórios
- `GET /api/dashboard/reports` - Dados para relatórios
- `POST /api/dashboard/export` - Exportar dados

## 🚀 Deploy

### Desenvolvimento
```bash
npm run dev
# Acesse http://localhost:3001
```

### Produção
```bash
npm run build
# Servir arquivos da pasta dist/
```

## 📝 Notas de Desenvolvimento

- O app é otimizado para desktop e tablet
- Utiliza Recharts para gráficos interativos
- Implementa sistema de permissões granular
- Menu lateral responsivo e adaptativo
- Sistema de tipos TypeScript completo

## 🤝 Contribuição

1. Faça fork do projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📞 Suporte

Para dúvidas ou problemas, entre em contato:
- **Email:** dev@japura.com.br
- **Equipe:** Desenvolvimento JAPHub

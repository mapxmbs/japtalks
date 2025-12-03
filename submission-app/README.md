# JAPForm - Formulários Inteligentes

**Versão:** 2.0  
**Data de Atualização:** 20 de Outubro de 2025

Este é o **JAPForm**, a interface pública para usuários preencherem e enviarem formulários. Interface limpa, rápida e focada na experiência do usuário final.

## 🎯 Propósito

- ✅ **Listar formulários** disponíveis organizados por setores
- ✅ **Preencher formulários** com validação em tempo real
- ✅ **Enviar submissões** de forma segura
- ✅ **Ver histórico** de submissões próprias
- ✅ **Interface limpa** sem complexidade administrativa

## 👥 Público

**Todos os usuários** (com ou sem login, dependendo da configuração do formulário)

## 🚀 Tecnologias

- **React 18** + TypeScript
- **Vite** (build tool)
- **Tailwind CSS** (estilização)
- **React Router** (navegação)
- **React Hook Form** (formulários)
- **Google Identity Services** (autenticação)
- **Axios** (API calls)
- **Lucide React** (ícones)

## 📁 Estrutura do Projeto

```
submission-app/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── auth/          # Componentes de autenticação
│   │   ├── forms/         # Componentes de formulários
│   │   ├── layout/        # Componentes de layout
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
   VITE_GOOGLE_REDIRECT_URI=http://localhost:3000/auth/callback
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

## 🔐 Autenticação

O app utiliza Google OAuth 2.0 para autenticação. Apenas usuários com domínio `@japura.com.br` são autorizados.

### Configuração Google Cloud Console

1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um novo projeto ou selecione existente
3. Habilite Google+ API
4. Configure OAuth 2.0 credentials
5. Adicione domínios autorizados
6. Configure redirect URIs

## 📱 Funcionalidades

### ✅ Implementadas
- [x] Estrutura base do projeto
- [x] Autenticação Google OAuth
- [x] Listagem de formulários públicos
- [x] Renderização dinâmica de formulários
- [x] Validação de formulários
- [x] Submissão de formulários
- [x] Página de confirmação
- [x] Interface responsiva
- [x] Sistema de tipos TypeScript

### 🚧 Em Desenvolvimento
- [ ] Sistema de permissões granular
- [ ] Notificações por email
- [ ] Salvamento automático de rascunho
- [ ] Upload de arquivos
- [ ] Assinatura digital
- [ ] Tabelas dinâmicas

## 🎨 Design System

### Cores
- **Primary:** Azul (#3b82f6)
- **Success:** Verde (#22c55e)
- **Warning:** Amarelo (#f59e0b)
- **Danger:** Vermelho (#ef4444)

### Componentes
- **Botões:** `.btn`, `.btn-primary`, `.btn-secondary`
- **Inputs:** `.input`
- **Cards:** `.card`
- **Formulários:** `.form-field`, `.form-label`, `.form-error`

## 🔧 Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build de produção
- `npm run lint` - Executa linter

## 📊 API Endpoints

### Formulários
- `GET /api/public/forms` - Lista formulários públicos
- `GET /api/public/forms/:id` - Busca formulário específico

### Submissões
- `POST /api/public/submissions` - Envia formulário
- `GET /api/public/submissions/:id` - Busca submissão
- `GET /api/public/submissions/user/:userId` - Lista submissões do usuário

## 🚀 Deploy

### Desenvolvimento
```bash
npm run dev
# Acesse http://localhost:3000
```

### Produção
```bash
npm run build
# Servir arquivos da pasta dist/
```

## 📝 Notas de Desenvolvimento

- O app é otimizado para dispositivos móveis
- Utiliza React Hook Form para validação
- Implementa lazy loading para performance
- Suporte a lógica condicional em formulários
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

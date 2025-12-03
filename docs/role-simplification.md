# Simplificação do Sistema de Roles

## 📋 Resumo das Mudanças

Este documento descreve a simplificação do sistema de roles, removendo usos desnecessários e mantendo apenas o essencial.

## ✅ Onde o Role AINDA é Necessário

### 1. **System Admin - Controle de Menu (Sidebar)**
- **Localização**: `sistema_admin/src/components/layout/Sidebar.tsx`
- **Finalidade**: Filtrar itens do menu por role
- **Roles usados**: `admin`, `controller`
- **Exemplo**:
  ```typescript
  roles: ['admin'] // Só admin vê "Usuários"
  roles: ['admin', 'controller'] // Admin e controller veem "Acesso aos Módulos"
  ```
- **Por que manter**: Controle visual básico de acesso ao System Admin

### 2. **Backend - Rotas Administrativas Críticas**
- **Localização**: `backend/src/routes/users.ts`, `backend/src/routes/permissions.ts`
- **Finalidade**: Proteção de rotas sensíveis (criar/editar/deletar usuários)
- **Verificação**: `if (req.user?.role !== 'admin')`
- **Por que manter**: Segurança crítica - apenas admins podem gerenciar usuários

### 3. **Backend - Middleware de Autenticação**
- **Localização**: `backend/src/middleware/auth.ts`
- **Finalidade**: Atribuir permissões baseadas no role
- **Como funciona**: Role → Mapeia para permissões → Adiciona ao `req.user.permissions`
- **Por que manter**: Base para o sistema de permissões

## 🔄 Onde o Role foi SUBSTITUÍDO por Permissões

### 1. **Rotas de Submissões**
- **Antes**: Verificava `userRole === 'admin'` diretamente
- **Depois**: Usa `requirePermission(Permission.APPROVE_SUBMISSIONS)`
- **Mudanças**:
  - ✅ Aprovar: `requirePermission(Permission.APPROVE_SUBMISSIONS)`
  - ✅ Rejeitar: `requirePermission(Permission.REJECT_SUBMISSIONS)`
  - ✅ Ver/Editar/Deletar: Verifica permissões + propriedade (criador pode gerenciar)

### 2. **Middleware de Autenticação**
- **Antes**: Apenas role no `req.user`
- **Depois**: Role + permissões no `req.user`
- **Benefício**: Permissões disponíveis em todas as rotas

## 📊 Estrutura Final

### Role (Hierarquia Básica)
```
admin       → Acesso total ao System Admin + todas as permissões
controller  → Acesso ao System Admin (limitado) + permissões específicas
manager     → Acesso ao Dashboard + permissões de gerenciamento
user        → Usuário comum (sem permissões especiais)
viewer      → Apenas visualizar
```

### Permissões (Granulares)
```
Permissões Gerais (Sistema Principal)
├── VIEW_FORMS
├── CREATE_FORMS
├── EDIT_FORMS
├── DELETE_FORMS
├── VIEW_SUBMISSIONS
├── EDIT_SUBMISSIONS
├── APPROVE_SUBMISSIONS
├── REJECT_SUBMISSIONS
└── ...

Permissões de Módulos (JAPFinance/JAPPay)
├── canAccess
├── canCreateRequests
├── canViewAllCostCenters
├── canApprove
└── canExecutePayments
```

## 🎯 Benefícios da Simplificação

1. **Menos dependência de role**: Lógica de negócio usa permissões
2. **Mais flexível**: Permissões podem ser configuradas por usuário
3. **Mais seguro**: Verificações específicas ao invés de "admin pode tudo"
4. **Mais claro**: Separação entre hierarquia (role) e capacidades (permissões)

## 📝 Notas Importantes

- **Role ainda é necessário** para:
  - Controle básico de acesso ao System Admin
  - Proteção de rotas administrativas críticas
  - Mapeamento inicial de permissões

- **Permissões são usadas para**:
  - Lógica de negócio específica
  - Controle granular de acesso
  - Configuração por usuário/módulo

## 🔍 Verificações Mantidas

### Rotas que AINDA verificam role diretamente:
- `backend/src/routes/users.ts` - Apenas admin pode gerenciar usuários
- `backend/src/routes/permissions.ts` - Apenas admin pode gerenciar permissões

### Rotas que usam PERMISSÕES:
- `backend/src/routes/submissions.ts` - Todas as operações usam permissões
- `backend/src/services/japfinance/costCenterService.ts` - Usa ModulePermissions


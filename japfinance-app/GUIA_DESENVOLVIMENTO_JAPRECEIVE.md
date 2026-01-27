# 📘 Guia de Desenvolvimento - Módulo JAPReceive

## 🎯 Objetivo

Este guia orienta você a criar o novo módulo **JAPReceive** no japfinance-app. Aqui você encontrará os **conceitos, padrões e referências** necessários, mas terá **liberdade para implementar** da forma que fizer mais sentido para o seu caso.

---

## 🧭 Como Usar Este Guia

- **Não é um tutorial passo-a-passo** - Use como referência e orientação
- **Explore o código existente** - O módulo `jappay` é sua melhor referência
- **Faça suas próprias escolhas** - Adapte conforme necessário
- **Pergunte quando tiver dúvidas** - Não hesite em consultar a equipe

---

## 🏗️ Entendendo a Arquitetura

### O que é um módulo?

Um módulo no japfinance-app é uma funcionalidade completa que:
- Tem suas próprias páginas e rotas
- Possui sistema de permissões
- Aparece no seletor de módulos (`/modules`)
- Tem navegação própria na sidebar

### Módulos Existentes (Suas Referências)

- **`jappay`** → Módulo de contas a pagar (sua referência principal)
- **`cost-centers`** → Módulo de centros de custo (exemplo mais simples)

**💡 Dica:** Explore esses módulos para entender os padrões. Cada arquivo é uma lição.

---

## 📁 Estrutura do Projeto

### Onde tudo fica

```
japfinance-app/src/
├── modules/              # Módulos da aplicação
│   ├── jappay/          # ⭐ ESTUDE ESTE MÓDULO
│   │   ├── index.ts     # Exporta páginas do módulo
│   │   └── pages/       # Páginas do módulo
│   └── japreceive/      # 🎯 SEU NOVO MÓDULO AQUI
│
├── components/           # Componentes compartilhados
│   ├── ui/              # Componentes genéricos (reutilize!)
│   ├── filters/         # Componentes de filtro (reutilize!)
│   ├── layout/          # Componentes de layout (reutilize!)
│   ├── requests/        # Componentes específicos do jappay
│   └── receipts/        # 🎯 Componentes específicos do japreceive (se precisar)
│
├── services/            # APIs e serviços
├── hooks/               # Hooks customizados
├── contexts/            # Contextos React
├── utils/               # Funções utilitárias
└── App.tsx              # Configuração de rotas
```

### Conceitos Importantes

1. **Módulos ficam em `src/modules/`** - Cada módulo tem sua pasta
2. **Páginas ficam em `pages/`** - Dentro da pasta do módulo
3. **Componentes genéricos em `components/ui/`** - Reutilize sempre que possível
4. **Componentes específicos em `components/[nome]/`** - Crie quando necessário

---

## 🗺️ O Caminho a Seguir

### 1. Entenda o Módulo JAPPay

**Antes de começar, explore:**

- `src/modules/jappay/index.ts` - Como exportar páginas
- `src/modules/jappay/pages/PaymentRequestsPage.tsx` - Exemplo de página completa
- `src/components/requests/` - Componentes específicos do módulo

**Perguntas para se fazer:**
- Como as páginas são estruturadas?
- Quais componentes são reutilizados?
- Como funciona o sistema de permissões?
- Como as rotas são configuradas?

### 2. Crie a Estrutura Básica

Crie a estrutura do seu módulo seguindo o padrão do `jappay`:

- Pasta do módulo: `src/modules/japreceive/`
- Arquivo `index.ts` para exportar páginas
- Pasta `pages/` para suas páginas

**💡 Dica:** Não precisa criar tudo de uma vez. Comece simples e vá evoluindo.

### 3. Integre o Módulo na Aplicação

Para o módulo aparecer e funcionar, você precisará tocar em alguns arquivos:

#### **Arquivos que provavelmente precisarão de alterações:**

- `src/App.tsx` - Adicionar rotas e `ModulePermissionProvider`
- `src/hooks/useModuleSidebar.ts` - Registrar o módulo na sidebar
- `src/pages/ModuleSelectorPage.tsx` - Adicionar no seletor de módulos
- `src/contexts/ModulePermissionContext.tsx` - Suporte a permissões
- `src/components/layout/FinanceLayout.tsx` - Títulos das páginas
- `src/components/layout/ModuleDropdown.tsx` - Ícone do módulo

**💡 Dica:** Explore cada um desses arquivos para entender o que fazem. Não precisa alterar tudo de uma vez.

### 4. Decida: Reutilizar ou Criar?

#### **Reutilize componentes genéricos:**

Explore `src/components/ui/` - lá você encontrará:
- Botões, inputs, modais
- Cards, badges, skeletons
- Filtros, paginação
- E muito mais!

**Regra de ouro:** Se já existe e serve para seu caso, use!

#### **Crie componentes específicos quando:**

- A lógica de negócio é diferente
- A estrutura de dados é diferente
- O fluxo é específico do japreceive

**Onde criar:** `src/components/receipts/` (ou outro nome que fizer sentido)

**💡 Dica:** Use `src/components/requests/` como referência para criar componentes específicos.

---

## 🔍 Onde Encontrar o Que Precisa

### Para entender rotas e navegação:

- `src/App.tsx` - Como rotas são configuradas
- `src/hooks/useModuleSidebar.ts` - Como sidebar funciona
- `src/pages/ModuleSelectorPage.tsx` - Como módulos aparecem no seletor

### Para entender permissões:

- `src/contexts/ModulePermissionContext.tsx` - Sistema de permissões
- `src/components/auth/ModulePermissionGuard.tsx` - Como proteger rotas

### Para entender componentes:

- `src/components/ui/` - Biblioteca de componentes genéricos
- `src/components/requests/` - Exemplos de componentes específicos
- `src/modules/jappay/pages/` - Como componentes são usados nas páginas

### Para entender APIs:

- `src/services/japFinanceApi.ts` - Como fazer chamadas à API
- `src/services/types.ts` - Tipos TypeScript

### Para entender utilitários:

- `src/utils/` - Funções auxiliares (formatação, validação, etc.)

---

## 🎨 Padrões e Convenções

### Nomenclatura

- **Módulos:** `japreceive`, `jappay`, `cost-centers` (kebab-case)
- **Páginas:** `ReceiptsPage.tsx`, `DashboardPage.tsx` (PascalCase)
- **Componentes:** `ReceiptCard.tsx`, `ReceiptDetailsModal.tsx` (PascalCase)
- **Rotas:** `/japreceive/receipts`, `/japreceive/dashboard` (kebab-case)

### Estrutura de Páginas

Páginas geralmente seguem este padrão:

```typescript
// 1. Imports
// 2. Tipos/interfaces (se necessário)
// 3. Componente da página
// 4. Export
```

**💡 Dica:** Veja `PaymentRequestsPage.tsx` para um exemplo completo.

### Gerenciamento de Estado

- Use `useState` para estado local
- Use `useSearchParams` para filtros/query params
- Use hooks customizados para lógica complexa
- Considere contextos para estado compartilhado

### Tratamento de Erros

Sempre trate erros adequadamente:

```typescript
try {
  // sua lógica
} catch (error) {
  toast.error('Mensagem amigável para o usuário');
  console.error('Detalhes do erro:', error);
}
```

---

## 🧩 Componentes: Guia de Decisão

### Quando Reutilizar?

✅ **Reutilize quando:**
- O componente já existe em `src/components/ui/`
- Serve para seu caso de uso
- Não precisa de lógica específica de recebimentos

**Exemplos:** `Button`, `SearchBar`, `EmptyState`, `StatusBadge`, `Modal`, etc.

### Quando Criar Novo?

⚠️ **Crie quando:**
- Precisa de lógica específica de recebimentos
- A estrutura de dados é diferente
- O comportamento é único do japreceive

**Exemplos:** `ReceiptCard`, `ReceiptDetailsModal`, `CreateReceiptForm`, etc.

### Onde Colocar Componentes?

- **Genéricos/reutilizáveis:** `src/components/ui/`
- **Específicos do japreceive:** `src/components/receipts/` (ou nome apropriado)
- **Específicos de outros módulos:** `src/components/[nome-do-modulo]/`

---

## 🚀 Começando o Desenvolvimento

### Abordagem Sugerida

1. **Explore primeiro** - Entenda o módulo `jappay` antes de começar
2. **Comece simples** - Crie uma página básica primeiro
3. **Teste frequentemente** - Veja se aparece no seletor, se as rotas funcionam
4. **Evolua gradualmente** - Adicione funcionalidades uma de cada vez
5. **Peça ajuda** - Não hesite em consultar a equipe

### Primeiros Passos

1. Crie a estrutura básica do módulo
2. Crie uma página simples (pode ser só um "Hello World" inicialmente)
3. Integre na aplicação (rotas, sidebar, seletor)
4. Teste se aparece e funciona
5. Depois, adicione funcionalidades reais

**💡 Dica:** Não tente fazer tudo de uma vez. Construa incrementalmente.

---

## 📚 Referências Essenciais

### Arquivos para Estudar

1. **`src/modules/jappay/index.ts`**
   - Como exportar páginas do módulo

2. **`src/modules/jappay/pages/PaymentRequestsPage.tsx`**
   - Exemplo completo de página
   - Como usar componentes
   - Como gerenciar estado
   - Como fazer chamadas à API

3. **`src/App.tsx`**
   - Como rotas são configuradas
   - Como `ModulePermissionProvider` funciona
   - Como proteger rotas

4. **`src/hooks/useModuleSidebar.ts`**
   - Como módulos são registrados
   - Como sidebar funciona
   - Como permissões afetam a navegação

5. **`src/components/requests/PaymentRequestCard.tsx`**
   - Exemplo de componente específico de módulo
   - Como estruturar componentes complexos

### Componentes para Explorar

- `src/components/ui/` - Veja o que está disponível
- `src/components/filters/` - Componentes de filtro
- `src/components/layout/` - Componentes de layout

---

## 🎯 Decisões de Design

### Você Decide:

- **Quantas páginas criar?** - Depende das necessidades do módulo
- **Quais componentes criar?** - Depende do que não pode ser reutilizado
- **Como estruturar os dados?** - Depende da API e requisitos
- **Quais permissões usar?** - Depende das regras de negócio

**💡 Dica:** Não existe uma única forma certa. Escolha o que fizer mais sentido para seu caso.

---

## ✨ Boas Práticas

### Código

- **Siga os padrões existentes** - Mas adapte quando necessário
- **Reutilize componentes** - Não recrie o que já existe
- **Use TypeScript** - Defina tipos, evite `any`
- **Organize bem** - Separe responsabilidades

### Desenvolvimento

- **Teste frequentemente** - Não deixe para o final
- **Peça code review** - Compartilhe seu progresso
- **Documente decisões** - Comente código complexo
- **Mantenha simples** - Não complique desnecessariamente

### Comunicação

- **Pergunte quando tiver dúvidas** - É melhor perguntar do que errar
- **Compartilhe progresso** - Mostre o que está fazendo
- **Peça feedback** - Aprenda com a equipe

---

## 🆘 Quando Precisar de Ajuda

### Consulte a Equipe Quando:

- Não souber qual decisão tomar
- Encontrar um padrão que não entende
- Precisar de ajuda com permissões
- Tiver dúvidas sobre a arquitetura
- Encontrar bugs ou comportamentos estranhos

### Recursos Disponíveis:

- **Código existente** - Sua melhor referência
- **Equipe** - Não hesite em perguntar
- **Este guia** - Volte aqui quando precisar

---

## 🎓 Pensamento Final

Este guia não é um manual rígido. É um **mapa** para você navegar pelo código e entender os padrões. 

**O melhor desenvolvedor é aquele que:**
- Entende o código existente
- Faz escolhas informadas
- Adapta padrões quando necessário
- Pede ajuda quando precisa
- Aprende continuamente

**Boa sorte no desenvolvimento! 🚀**

Lembre-se: não existe uma única forma certa. Explore, experimente, aprenda e construa algo que faça sentido.

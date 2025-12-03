# 🎨 EXEMPLOS DE USO - VISUAL

## 📋 Página de Formulários

### Layout da Página

```
┌─────────────────────────────────────────────────────────────┐
│ Sidebar │  Meus Formulários                    [+ Novo]     │
│         │  ────────────────────────────────────────────────│
│ 🏠 Dash │  ┌───────────┐  ┌───────────┐  ┌───────────┐   │
│ 📋 Form │  │ Total: 12 │  │ Total: 156│  │ Pend: 8  │   │
│ 📥 Inbox│  │ Formulár. │  │ Submissões│  │ Aprovação │   │
│         │  └───────────┘  └───────────┘  └───────────┘   │
│         │                                                   │
│         │  [🔍 Buscar...] [Filtros ▼] [Ordenar ▼] [⊞][≡] │
│         │                                                   │
│         │  Exibindo 12 de 12 formulário(s)                │
│         │                                                   │
│         │  ┌──────────────────────────────────┐           │
│         │  │ 📋 Formulário de Solicitação     │           │
│         │  │ ⏰ Requer Aprovação               │           │
│         │  │                                   │           │
│         │  │ Total: 45  Pendentes: 8          │           │
│         │  │ Aprovadas: 32  Rejeitadas: 5    │           │
│         │  │                                   │           │
│         │  │ [👁️ Tabela] [📥 Inbox 8] [📊]    │           │
│         │  └──────────────────────────────────┘           │
│         │                                                   │
│         │  ┌──────────────────────────────────┐           │
│         │  │ 📋 Feedback de Clientes          │           │
│         │  │ ✅ Sem Aprovação                  │           │
│         │  │                                   │           │
│         │  │ Total: 123  Hoje: 15             │           │
│         │  │                                   │           │
│         │  │ [👁️ Tabela] [📊]                 │           │
│         │  └──────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

### Interações no Card

**Hover:** Card com sombra mais pronunciada
**Click no Card:** Navega para dashboard do formulário
**Click em "Tabela":** Abre tabela de submissões
**Click em "Inbox":** Abre inbox (apenas se houver pendentes)
**Click em "📊":** Abre dashboard detalhado

---

## 📥 Página Inbox

### Layout da Página

```
┌─────────────────────────────────────────────────────────────┐
│ Sidebar │  Inbox - Aprovações                  [🔄 Atualizar]│
│         │  ────────────────────────────────────────────────│
│ 🏠 Dash │  ┌────────┐ ┌─────────┐ ┌─────────┐ ┌────────┐ │
│ 📋 Form │  │Total:15│ │Pend: 8 │ │Aprov: 5│ │Rejet:2│ │
│ 📥 Inbox│  └────────┘ └─────────┘ └─────────┘ └────────┘ │
│         │                                                   │
│         │  [🔍 Buscar...] [Form: Todos▼] [Status▼] [Ord▼] │
│         │                                                   │
│         │  Exibindo 8 de 8 submissão(ões)                 │
│         │                                                   │
│         │  ┌─────────────────────────────────────────┐ ▼  │
│         │  │ 📋 ⏰ Formulário de Solicitação         │    │
│         │  │                                         │    │
│         │  │ 👤 João Silva • joao@email.com          │    │
│         │  │ 📅 há 2 horas                            │    │
│         │  │                                         │    │
│         │  │ [Ver Detalhes] [✅ Aprovar] [❌ Rejeitar]│    │
│         │  └─────────────────────────────────────────┘    │
│         │                                                   │
│         │  ┌─────────────────────────────────────────┐ ▼  │
│         │  │ 📋 ⏰ Pedido de Compra                   │    │
│         │  │                                         │    │
│         │  │ 👤 Maria Santos • maria@email.com       │    │
│         │  │ 📅 há 5 horas                            │    │
│         │  │                                         │    │
│         │  │ [Ver Detalhes] [✅ Aprovar] [❌ Rejeitar]│    │
│         │  └─────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### Fluxo de Aprovação

**Estado 1: Item Normal**
```
┌─────────────────────────────────────────────┐
│ 📋 ⏰ Formulário de Solicitação             │
│ 👤 João Silva • joao@email.com              │
│ 📅 há 2 horas                                │
│                                             │
│ [Ver Detalhes] [✅ Aprovar] [❌ Rejeitar]   │
└─────────────────────────────────────────────┘
```

**Estado 2: Clicou em "Aprovar"**
```
┌─────────────────────────────────────────────┐
│ 📋 ⏰ Formulário de Solicitação             │
│ 👤 João Silva • joao@email.com              │
│ 📅 há 2 horas                                │
│                                             │
│ Comentário (opcional)                       │
│ ┌─────────────────────────────────────────┐ │
│ │ Adicione um comentário...               │ │
│ │                                         │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ [Ver Detalhes] [❌ Cancelar]                │
│                [✅ Confirmar Aprovação]     │
└─────────────────────────────────────────────┘
```

**Estado 3: Item Expandido**
```
┌─────────────────────────────────────────────┐ ▲
│ 📋 ⏰ Formulário de Solicitação             │
│ 👤 João Silva • joao@email.com              │
│ 📅 há 2 horas                                │
│ ─────────────────────────────────────────── │
│ Dados da Submissão:                         │
│ ┌─────────────┐  ┌─────────────┐           │
│ │ Nome        │  │ Departamento│           │
│ │ João Silva  │  │ Vendas      │           │
│ └─────────────┘  └─────────────┘           │
│ ┌─────────────┐  ┌─────────────┐           │
│ │ Valor       │  │ Motivo      │           │
│ │ R$ 5.000,00 │  │ Equipamento │           │
│ └─────────────┘  └─────────────┘           │
│                                             │
│ [Ver Detalhes] [✅ Aprovar] [❌ Rejeitar]   │
└─────────────────────────────────────────────┘
```

---

## 📊 Tabela de Submissões

### Layout da Página

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Sidebar │ ← Voltar   Formulário de Solicitação                          │
│         │                                     [📥 Inbox 8] [📊] [⬇️ Exp.]│
│         │ ──────────────────────────────────────────────────────────────│
│ 🏠 Dash │ ┌─────┐ ┌────────┐ ┌────────┐ ┌────────┐                    │
│ 📋 Form │ │Total│ │Pend: 8 │ │Aprov:32│ │Rejet:5│                    │
│ 📥 Inbox│ │ 45  │ └────────┘ └────────┘ └────────┘                    │
│         │ └─────┘                                                       │
│         │                                                               │
│         │ [🔍 Buscar...] [Status: Todos ▼]                             │
│         │ Exibindo 10 de 45 submissão(ões)                             │
│         │                                                               │
│         │ ┌──────────────────────────────────────────────────────────┐│
│         │ │ ☐ ID       Enviado por      Data      Status    Ações   ││
│         │ │──────────────────────────────────────────────────────────││
│         │ │ ☐ ab12...  João Silva     10/10/24  ⏰Pendente  👁️✏️✅❌││
│         │ │           joao@email.com  14:30                          ││
│         │ │                                                           ││
│         │ │ ☐ cd34...  Maria Santos   10/10/24  ✅Aprovado  👁️✏️   ││
│         │ │           maria@email.com 10:15                          ││
│         │ │                                                           ││
│         │ │ ☐ ef56...  Pedro Costa    09/10/24  ⏰Pendente  👁️✏️✅❌││
│         │ │           pedro@email.com 16:45                          ││
│         │ └──────────────────────────────────────────────────────────┘│
│         │                                                               │
│         │ Página 1 de 5        [← Anterior] [Próxima →]               │
└─────────────────────────────────────────────────────────────────────────┘
```

### Modal de Visualização

**Ao clicar em 👁️:**
```
┌──────────────────────────────────────┐
│  Detalhes da Submissão          ✕   │
│  ────────────────────────────────   │
│                                      │
│  Enviado por:                        │
│  João Silva                          │
│  joao@email.com                      │
│                                      │
│  Data/Hora:                          │
│  10/10/2024 14:30:25                 │
│                                      │
│  Status:                             │
│  ⏰ Pendente                         │
│                                      │
│  ID:                                 │
│  ab123456-7890-...                   │
│                                      │
│  ────────────────────────────────   │
│  Dados Enviados                      │
│                                      │
│  ┌────────────────────────────────┐ │
│  │ Nome                           │ │
│  │ João Silva                     │ │
│  └────────────────────────────────┘ │
│                                      │
│  ┌────────────────────────────────┐ │
│  │ Departamento                   │ │
│  │ Vendas                         │ │
│  └────────────────────────────────┘ │
│                                      │
│  ┌────────────────────────────────┐ │
│  │ Valor Solicitado               │ │
│  │ R$ 5.000,00                    │ │
│  └────────────────────────────────┘ │
│                                      │
│  ┌────────────────────────────────┐ │
│  │ Motivo                         │ │
│  │ Compra de equipamento...       │ │
│  └────────────────────────────────┘ │
└──────────────────────────────────────┘
```

### Modo Edição

**Ao clicar em ✏️:**
```
┌─────────────────────────────────────────────────────────────┐
│ Tabela (acima)                                              │
│ ────────────────────────────────────────────────────────────│
│ Editar Resposta                                             │
│                                                              │
│ ┌───────────────┐  ┌───────────────┐  ┌───────────────┐   │
│ │ Nome          │  │ Departamento  │  │ Valor         │   │
│ │ [João Silva ] │  │ [Vendas     ] │  │ [R$ 5.000,00] │   │
│ └───────────────┘  └───────────────┘  └───────────────┘   │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐│
│ │ Motivo                                                  ││
│ │ [Compra de equipamento para o setor de vendas...]      ││
│ └─────────────────────────────────────────────────────────┘│
│                                                              │
│                                   [💾 Salvar] [❌ Cancelar] │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 Badges e Status

### Status de Submissões

```
⏰ Pendente     (Amarelo - border amarelo)
✅ Aprovado     (Verde - border verde)
❌ Rejeitado    (Vermelho - border vermelho)
```

### Badge de Contador

```
Botão Normal:
[📥 Inbox]

Botão com Contador:
[📥 Inbox  (8)]
        └─ Badge vermelho com número
```

### Cards de Estatísticas

```
┌─────────────────┐
│ Total Form.  📋 │
│     12          │
└─────────────────┘

┌─────────────────┐
│ Pendentes   ⏰  │
│      8          │
└─────────────────┘
```

---

## 🔄 Fluxos de Navegação

### Fluxo 1: Aprovar uma Submissão

```
1. Usuário acessa /forms
   ↓
2. Vê card com "Inbox (8)" badge
   ↓
3. Clica em "Inbox"
   ↓
4. Vê lista de 8 submissões pendentes
   ↓
5. Clica em "Aprovar" na primeira
   ↓
6. (Opcional) Adiciona comentário
   ↓
7. Clica em "Confirmar Aprovação"
   ↓
8. Submissão aprovada, badge atualiza para (7)
```

### Fluxo 2: Editar uma Submissão

```
1. Usuário acessa /forms
   ↓
2. Clica em "Tabela" em um formulário
   ↓
3. Vê tabela com todas as submissões
   ↓
4. Clica em ✏️ em uma linha
   ↓
5. Painel de edição abre abaixo da tabela
   ↓
6. Edita os campos necessários
   ↓
7. Clica em "Salvar"
   ↓
8. Submissão atualizada, painel fecha
```

### Fluxo 3: Ver Detalhes

```
1. Usuário em qualquer página com submissões
   ↓
2. Clica em 👁️ "Ver Detalhes"
   ↓
3. Modal abre com todos os dados
   ↓
4. Revisa informações
   ↓
5. Clica em ✕ para fechar
```

---

## 📱 Responsividade

### Desktop (>1024px)

```
┌──────────────────────────────────────────────────┐
│ [Sidebar]  [Conteúdo Principal - 3 colunas]      │
│                                                   │
│   Card1    Card2    Card3                        │
│   Card4    Card5    Card6                        │
└──────────────────────────────────────────────────┘
```

### Tablet (768px - 1024px)

```
┌──────────────────────────────────────────────────┐
│ [☰] [Conteúdo Principal - 2 colunas]             │
│                                                   │
│   Card1    Card2                                 │
│   Card3    Card4                                 │
└──────────────────────────────────────────────────┘
```

### Mobile (<768px)

```
┌──────────────────────────┐
│ [☰] [Conteúdo - 1 col]  │
│                          │
│   Card1                  │
│   Card2                  │
│   Card3                  │
└──────────────────────────┘
```

---

## 🎯 Atalhos de Teclado (Preparado para Futuro)

```
Esc        → Fechar modal
Enter      → Confirmar ação
Ctrl+F     → Focar na busca
Ctrl+S     → Salvar edição
Arrow Keys → Navegar entre items
```

---

## 💡 Dicas Visuais

### Hover States

```
Card Normal:
┌──────────────┐
│  Card        │
└──────────────┘
  shadow-sm

Card Hover:
┌──────────────┐
│  Card        │
└──────────────┘
  shadow-lg
  ↑ Sombra maior
```

### Loading States

```
Carregando:
┌──────────────┐
│   ⟳ Loading  │
│              │
└──────────────┘
```

### Empty States

```
Sem Dados:
┌──────────────┐
│              │
│     📋       │
│  Nenhum      │
│  formulário  │
│  encontrado  │
│              │
└──────────────┘
```

---

## 🎨 Paleta de Cores

### Cores Principais

```
Azul (Primary):    #3B82F6  → Botões primários, links
Verde (Success):   #10B981  → Aprovado, sucesso
Amarelo (Warning): #F59E0B  → Pendente, atenção
Vermelho (Danger): #EF4444  → Rejeitado, erro
Cinza (Neutral):   #6B7280  → Texto secundário
```

### Aplicação

```
Status Pendente:
  Background: bg-yellow-100
  Text: text-yellow-800
  Border: border-yellow-200

Status Aprovado:
  Background: bg-green-100
  Text: text-green-800
  Border: border-green-200

Status Rejeitado:
  Background: bg-red-100
  Text: text-red-800
  Border: border-red-200
```

---

**🎉 Sistema completo e intuitivo, pronto para uso!**


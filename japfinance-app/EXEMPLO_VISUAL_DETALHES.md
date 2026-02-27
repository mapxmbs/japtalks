# 📊 Simulação Visual - Modal de Detalhes da Assinatura

## 🎨 Layout Completo do Modal

```
┌─────────────────────────────────────────────────────────────────┐
│  Detalhes da Assinatura                                    [X]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────┐            │
│  │ 📦 Serviço          │  │ 🏢 Setor            │            │
│  │ Cursor AI           │  │ Inovação            │            │
│  └─────────────────────┘  └─────────────────────┘            │
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────┐            │
│  │ 💵 Valor Mensal BRL │  │ 🌍 Valor Mensal USD  │            │
│  │ R$ 29,00            │  │ $ 9.99               │            │
│  └─────────────────────┘  └─────────────────────┘            │
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────┐            │
│  │ 📈 Cotação USD/BRL  │  │ 📅 Dia Vencimento   │            │
│  │ 2,9045              │  │ Dia 15              │            │
│  └─────────────────────┘  └─────────────────────┘            │
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────┐            │
│  │ ✅ Status           │  │                      │            │
│  │ Ativa               │  │                      │            │
│  └─────────────────────┘  └─────────────────────┘            │
│                                                                  │
│  ────────────────────────────────────────────────────────────  │
│                                                                  │
│  👤 Criado por                                                 │
│     João Silva                                                 │
│     joao.silva@empresa.com                                     │
│                                                                  │
│  👤 Responsável pela Assinatura                                │
│     Maria Santos                                               │
│                                                                  │
│  🕐 Data de Início                                             │
│     15/01/2024                                                 │
│                                                                  │
│  📝 Propósito                                                   │
│     Assinatura para desenvolvimento de software com IA         │
│                                                                  │
│  💳 Cartão                                                      │
│     Nubank (**** 1234)                                         │
│                                                                  │
│  ────────────────────────────────────────────────────────────  │
│                                                                  │
│  📅 Histórico de Renovações                                    │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                                                           │ │
│  │     R$ 29,00                                             │ │
│  │     │                                                     │ │
│  │     │                                                     │ │
│  │     │                                                     │ │
│  │     │                                                     │ │
│  │     │                                                     │ │
│  │     └─────────────────────────────────────────────────── │ │
│  │     15/01  15/02  15/03  15/04  15/05                    │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                  │
│  📋 Lista de Renovações:                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 15/01/2024    R$ 29,00 ($9.99)    Cotação: 2,9045      │   │
│  │ 15/02/2024    R$ 29,00 ($9.99)    Cotação: 2,9100      │   │
│  │ 15/03/2024    R$ 29,50 ($9.99)    Cotação: 2,9500      │   │
│  │ 15/04/2024    R$ 30,00 ($9.99)    Cotação: 3,0000      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ────────────────────────────────────────────────────────────  │
│                                                                  │
│  📈 Histórico de Cotação do Dólar                               │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                                                           │ │
│  │     3.00 ┤                                               │ │
│  │     2.95 ┤     ●                                         │ │
│  │     2.90 ┤  ●     ●     ●                               │ │
│  │     2.85 ┤●                                             │ │
│  │     2.80 ┤                                               │ │
│  │          └────────────────────────────────────────────── │ │
│  │          15/01  15/02  15/03  15/04  15/05              │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                  │
│  📋 Lista de Cotações:                                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 15/01/2024  Fonte: Manual        2,9045                │   │
│  │ 15/02/2024  Fonte: API           2,9100                │   │
│  │ 15/03/2024  Fonte: API           2,9500                │   │
│  │ 15/04/2024  Fonte: API           3,0000                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ────────────────────────────────────────────────────────────  │
│                                                          [Fechar]│
└─────────────────────────────────────────────────────────────────┘
```

## 🎯 Características Visuais

### 1. **Gráfico de Renovações (Barras Verdes)**
- **Tipo**: Gráfico de Barras
- **Cor**: Verde (#10b981)
- **Eixo X**: Datas das renovações (formato: DD/MM/YYYY)
- **Eixo Y**: Valores em BRL
- **Tooltip**: Mostra valor formatado ao passar o mouse
- **Altura**: 300px
- **Responsivo**: Adapta-se ao tamanho da tela

### 2. **Gráfico de Cotação (Linha Azul)**
- **Tipo**: Gráfico de Linha
- **Cor**: Azul (#2563eb)
- **Eixo X**: Datas das cotações (formato: DD/MM/YYYY)
- **Eixo Y**: Valores da cotação USD/BRL
- **Pontos**: Círculos azuis destacados
- **Tooltip**: Mostra cotação formatada ao passar o mouse
- **Altura**: 300px
- **Responsivo**: Adapta-se ao tamanho da tela

### 3. **Listas Detalhadas**
- **Renovações**: Lista scrollável com todas as renovações
- **Cotações**: Lista scrollável com histórico completo
- **Altura máxima**: 256px com scroll automático
- **Formatação**: Valores e datas formatados em português

## 📱 Comportamento Responsivo

### Desktop (> 768px)
- Gráficos em largura total
- Grid de 2 colunas para informações principais
- Listas lado a lado quando possível

### Mobile (< 768px)
- Gráficos mantêm proporção
- Grid de 1 coluna para informações
- Listas empilhadas verticalmente
- Scroll suave em todas as seções

## 🎨 Cores e Estilos

- **Fundo do Modal**: Branco (#FFFFFF)
- **Cards de Informação**: Cinza claro (#F9FAFB)
- **Bordas**: Cinza claro (#E5E7EB)
- **Texto Principal**: Cinza escuro (#111827)
- **Texto Secundário**: Cinza médio (#6B7280)
- **Gráfico Renovações**: Verde (#10b981)
- **Gráfico Cotação**: Azul (#2563EB)
- **Ícones**: Cores temáticas por seção

## ✨ Interatividade

1. **Hover nos Gráficos**:
   - Tooltip aparece com valores detalhados
   - Pontos/barras destacam visualmente
   - Cursor muda para pointer

2. **Scroll nas Listas**:
   - Scroll suave quando há muitos itens
   - Indicador visual de scroll disponível
   - Mantém contexto visual

3. **Responsividade**:
   - Gráficos redimensionam automaticamente
   - Layout adapta-se ao tamanho da tela
   - Mantém legibilidade em todos os tamanhos

## 📊 Exemplo de Dados

### Renovações:
- 15/01/2024: R$ 29,00 (Cotação: 2,9045)
- 15/02/2024: R$ 29,00 (Cotação: 2,9100)
- 15/03/2024: R$ 29,50 (Cotação: 2,9500)
- 15/04/2024: R$ 30,00 (Cotação: 3,0000)

### Cotações:
- 15/01/2024: 2,9045 (Fonte: Manual)
- 15/02/2024: 2,9100 (Fonte: API)
- 15/03/2024: 2,9500 (Fonte: API)
- 15/04/2024: 3,0000 (Fonte: API)

## 🚀 Como Testar

1. Acesse uma assinatura existente
2. Clique no botão "Ver detalhes" (ícone de olho)
3. O modal abrirá com:
   - Informações principais no topo
   - Gráfico de renovações (se houver renovações)
   - Lista de renovações abaixo do gráfico
   - Gráfico de cotação (se houver histórico de cotação)
   - Lista de cotações abaixo do gráfico

## 💡 Observações

- Os gráficos só aparecem se houver dados históricos
- Se não houver renovações, apenas a seção de informações aparece
- Se não houver histórico de cotação, apenas a lista de informações aparece
- Todos os valores são formatados em português brasileiro
- As datas seguem o formato DD/MM/YYYY

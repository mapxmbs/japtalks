# Planejamento — Sistema de Conciliação Bancária (V3)

> **Fluxo interativo real da Valéria, dados reais JAPURÁ e MSM, stack JAPHub**
> Data: 26/03/2026

---

## 1. ENTENDIMENTO DO FLUXO REAL

### 1.1 O que o sistema faz (visão macro)

A conciliação NÃO é um processo 100% automático como o n8n sugere. É um **processo interativo** onde o sistema faz o trabalho pesado (cruzamento) e a Valéria faz o trabalho inteligente (validação e identificação de problemas).

```
  VALÉRIA ANEXA                SISTEMA CRUZA              VALÉRIA VALIDA
  2 DOCUMENTOS           ──►   AUTOMATICAMENTE     ──►    LINHA A LINHA
  (Banco + Sistema)            e monta tabela             (verde/amarelo)
                                por banco/conta
                                                                │
                                                                ▼
                                                          FINALIZA
                                                                │
                                                                ▼
                                                     SISTEMA GERA PDF
                                                   (planilha colorida
                                                    formatada)
```

### 1.2 Os 4 passos na tela

| Passo | O que acontece | Quem faz |
|-------|---------------|----------|
| **1. Extrato Bancário** | Upload/seleção do arquivo do banco (XLSX com múltiplas abas) | Valéria |
| **2. Boletos ERP / Sistema** | Upload/seleção do extrato do sistema (XLS) | Valéria |
| **3. Cruzamento** | Sistema cruza os dois arquivos e mostra resultado em **tabela interativa, uma aba por banco/conta** (igual à planilha). Valéria valida, marca verde (OK) e amarelo (estorno), filtra valores para encontrar divergências | Valéria + Sistema |
| **4. Relatório PDF** | Sistema gera PDF formatado igual à planilha colorida que ela faz hoje, com verdes, amarelos e pendentes | Sistema |

### 1.3 Como a Valéria trabalha as divergências

Quando o sistema cruza e NÃO encontra match:

1. Ela **filtra o valor** no extrato do banco
2. Se o filtro retorna **um único resultado** → rápido, já achou
3. Se **não encontra** ou retorna múltiplos → precisa **conferir valor por valor**
4. Bancos pequenos (Daycoval, BASA) → rápido
5. Bancos grandes (CEF 1.099 linhas, BB 543) → **demanda muito tempo**
6. Após descobrir o problema → **passa para a pessoa responsável ajustar** no sistema

O sistema precisa ajudar exatamente nesse ponto: tornar mais rápido encontrar o que está errado, especialmente nos bancos grandes.

---

## 2. DADOS REAIS — O QUE O SISTEMA VAI PROCESSAR

### 2.1 Duas empresas

| Aspecto | JAPURÁ | MSM |
|---------|--------|-----|
| Contas com dados | ~13 | ~7 |
| Lançamentos no sistema/semana | ~1.719 | ~413 |
| Arquivo bancário | XLSX, ~30 abas | XLSX, ~18 abas |
| Arquivo sistema | XLS (XML), 1 aba | XLS (XML), 1 aba |
| Arquivo extra | ITAÚ X SANTANDER separado (955 linhas) | — |

### 2.2 Sete schemas diferentes de extrato bancário

Cada banco tem seu próprio layout de colunas:

| Schema | Banco(s) | Colunas |
|--------|----------|---------|
| **A** | BB | Data / Histórico / Documento / Entrada / Saída |
| **B** | Daycoval | Data / N.Docto / Lancamento / Entrada / Saída |
| **C** | BASA | Data / Documento / Histórico / Entrada / Saída |
| **D** | CEF | Data / Nr. Doc. / Histórico / Entrada / Saída |
| **E** | Itaú | Data / Lançamento / (num) / Entrada / Saída |
| **F** | Santander | Data / (vazio) / Histórico / Documento / Entrada / Saída |
| **G** | Bradesco | Data(string) / Histórico / Entrada / Saída |

**Armadilhas nos dados:**
- Datas: datetime Excel vs string "DD/MM/YYYY" (Bradesco)
- Valores com asterisco: `'18.000,00 *'` (BB 6555-2)
- Coluna fantasma vazia (Santander coluna 1)
- Históricos multilinhas (BB: Data=None → continuação)
- Linhas de totalização na última linha
- Floating point no sistema: `521.66999999999996`
- Abas vazias (~60% das abas)
- "Data " com espaço trailing (CEF)

### 2.3 Schema do sistema (consistente)

```
Banco (ex: 001/2761-8) | Data (DD/MM/YYYY) | Histórico | Entradas | Saídas
```

### 2.4 Mapeamento de contas — JAPURÁ

| Aba no Extrato Bancário | Código no Sistema |
|------------------------|-------------------|
| BB 2761-8 | 001/2761-8 |
| BB 6520-X | 001/6520-X |
| BB 6555-2 | 001/6555-2 |
| BASA | 003/070065-2 |
| Bra 14249-2 | 237/14249-2 |
| CEF 577507717-9 | 104/... (confirmar) |
| CEF 71-3 | 104/00000071-3 |
| BOCOM 603535-9 | 107/603535-9 |
| BOCOM 703535-2 | 107/703535-2 |
| Itaú 1790-5 | 341/01790-5 |
| San 478-6 | 033/13000478-6 |
| Sant 290013185 | 033/290013185 |
| DAYCOVAL 1512281-8 | 707/001512281-8 |
| DAYCOVAL 612649-0 | 707/000612649-0 |
| DAYCOVAL VINCULADA | 707/000869261-2 |
| Sicoob | 756/223535-8 |

### 2.5 Mapeamento de contas — MSM

| Aba no Extrato Bancário | Código no Sistema |
|------------------------|-------------------|
| BB 6818-7 | 001/6818-7 |
| Itaú 60716-3 | 341/60716-3 |
| San belem | 033/13001131-8 |
| San MSM 290000788 | 033/290000788 |
| CEF 191-4 | 104/904371-7 (confirmar) |
| CEF 71-7 | (confirmar) |

### 2.6 Divergências reais (média semanal)

| Métrica | Valor |
|---------|-------|
| Total de divergências | ~110/semana |
| Valores divergentes (match parcial) | ~40/semana |
| Não encontrados no sistema | ~70/semana |
| Impacto financeiro | ~R$ 1.2M+ |

**Tipos mais comuns (relato Valéria):**
- Lançamento não registrado no sistema
- Valor a maior ou a menor
- Data trocada (lançado em outro dia)
- **Banco trocado** (PIX do Itaú lançado no Santander — "acontece muito")
- Estornos

---

## 3. ARQUITETURA DO SISTEMA

### 3.1 Stack (confirmado pelo repositório JAPHub)

| Camada | Tecnologia |
|--------|-----------|
| Backend | Node.js + Express + TypeScript |
| ORM | Prisma |
| Banco de dados | PostgreSQL (Supabase) |
| Storage | Supabase Storage |
| Frontend | React 18 + Vite + Tailwind CSS |
| Email | Resend |
| Notificações | Slack |

### 3.2 Diagrama de módulos

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    TELA DE CONCILIAÇÃO (React)                          │
│                                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ 1. Upload    │  │ 2. Upload   │  │ 3. Tabela de │  │ 4. Gerar PDF │ │
│  │ Ext. Banco   │→ │ Ext. Sistema│→ │ Cruzamento   │→ │ Formatado    │ │
│  │              │  │             │  │ (interativa) │  │              │ │
│  └─────────────┘  └─────────────┘  └──────────────┘  └──────────────┘ │
│                                           │                             │
│                          ┌────────────────┼────────────────┐           │
│                          │                │                │           │
│                       Abas por         Filtros          Marcação       │
│                       banco/conta      e busca         verde/amarelo   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         BACKEND (Node.js)                               │
│                                                                         │
│  ┌──────────────┐  ┌──────────────────┐  ┌───────────────────────────┐ │
│  │ Parser Multi  │  │ Motor de         │  │ Gerador de PDF            │ │
│  │ Schema        │  │ Cruzamento       │  │ (planilha colorida)       │ │
│  │ (7 schemas)   │  │ (4 fases)        │  │                           │ │
│  └──────────────┘  └──────────────────┘  └───────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ PostgreSQL (Supabase) — Prisma ORM                               │  │
│  │ conciliacoes | lancamentos | divergencias | contas | auditoria   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 4. DETALHAMENTO DA TABELA DE CRUZAMENTO (Passo 3)

Este é o coração do sistema — onde a Valéria passa a maior parte do tempo.

### 4.1 Estrutura visual

A tabela imita a planilha que a Valéria já usa, com abas por banco/conta:

```
┌────────────────────────────────────────────────────────────────────────┐
│  [BB 2761-8] [BB 6520-X] [CEF 71-3] [Itaú 1790-5] [San 478-6] ...  │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  Banco: BB 2761-8 (001/2761-8)         Resumo: 498 linhas sistema     │
│  ──────────────────────────────         Match: 462 | Pendentes: 36    │
│                                                                        │
│  🔍 Filtrar valor: [____________]   📋 Filtrar: [Todos ▼]             │
│                                                                        │
│  ┌──────┬────────────┬───────────────────────────┬──────────┬──────┐  │
│  │Status│ Data       │ Histórico                 │ Entrada  │ Saída│  │
│  ├──────┼────────────┼───────────────────────────┼──────────┼──────┤  │
│  │  🟢  │ 02/03/2026 │ DUP-GOOD - 1296/1202 ... │ 1.005,88 │      │  │
│  │  🟢  │ 02/03/2026 │ LCT - 122951 - VL REF... │          │360,00│  │
│  │  🟡  │ 28/02/2026 │ LCT - 9456 - ESTORNO ... │ 2.300,00 │      │  │
│  │  ⚪  │ 02/03/2026 │ LCT - 9361 - TRANSF...   │          │450,00│  │
│  │  🔴  │ 02/03/2026 │ TAR/CUSTAS COBRANCA      │          │211,47│  │
│  └──────┴────────────┴───────────────────────────┴──────────┴──────┘  │
│                                                                        │
│  ⚪ = Pendente (ainda não validou)                                     │
│  🟢 = Confirmado (verde — OK, bateu)                                   │
│  🟡 = Estorno (amarelo — estornado)                                    │
│  🔴 = Divergente (não encontrou match)                                 │
│                                                                        │
│  [Marcar selecionados como ✅ Confirmado] [Marcar como 🟡 Estorno]    │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Funcionamento detalhado

**Ao abrir (após cruzamento automático):**
- Cada aba corresponde a um banco/conta (igual às abas da planilha)
- O sistema já fez o cruzamento e pré-marcou:
  - 🟢 **Auto-confirmado** — linhas onde banco e sistema bateram exatamente (conta + data + valor)
  - ⚪ **Pendente** — linhas sem match automático, aguardando Valéria
  - 🔴 **Divergente sugerido** — linhas onde o sistema detectou problema mas não conseguiu resolver
- Badge em cada aba: "BB 2761-8 (36 pendentes)"

**Como a Valéria trabalha:**

1. Clica na aba do banco
2. Vê os lançamentos pendentes (⚪) e divergentes (🔴) primeiro
3. Usa o **filtro de valor** para buscar (exatamente como ela faz na planilha: "filtro o valor no extrato do banco")
4. Se encontra → marca como 🟢 (confirmado) ou 🟡 (estorno)
5. Se não encontra → deixa como 🔴 (divergente) → será encaminhado para correção
6. Quando terminar todas as abas → botão **"Finalizar Conciliação"**

**Cada linha mostra DUAS colunas lado a lado quando expandida:**

```
┌──────────────────────────────────────────────────────────────────┐
│ ⚪ 02/03/2026 │ Entrada: R$ 1.005,88                            │
│               │                                                   │
│  BANCO:       │ Transferência recebida - 551856000006520          │
│  SISTEMA:     │ DUP-GOOD - 1296/1202 - VLR RECEBIDO DUP-GOOD... │
│               │                                                   │
│  [✅ Confirmar]  [🟡 Estorno]  [🔴 Divergente]                   │
└──────────────────────────────────────────────────────────────────┘
```

### 4.3 Filtros e ferramentas de busca

Para ajudar a Valéria especialmente nos bancos grandes:

| Filtro | Função | Exemplo |
|--------|--------|---------|
| **Valor** | Busca por valor exato ou aproximado | Digita "1005.88" e encontra a linha |
| **Status** | Filtra por Todos / Pendentes / Confirmados / Estornos / Divergentes | Ver só o que falta validar |
| **Data** | Filtra por intervalo de datas | Ver só dia 02/03 |
| **Tipo** | Entradas / Saídas / Ambos | Ver só recebimentos |
| **Texto** | Busca no histórico | Buscar "PIX" ou "TARIFA" |

**Funcionalidade especial — "Busca cross-banco":**
Quando a Valéria não encontra o valor na aba atual, o sistema oferece: _"Esse valor (R$ 1.005,88) foi encontrado em outra conta: San 478-6 na data 02/03. Possível troca de banco?"_

### 4.4 Marcação em lote

Para agilizar bancos pequenos:
- Checkbox de seleção múltipla
- "Selecionar todos os auto-confirmados" → marca todos 🟢 de uma vez
- "Selecionar todos desta data" → marca grupo

### 4.5 Indicador de progresso

```
┌─────────────────────────────────────────────────────┐
│  Progresso da conciliação                           │
│  ████████████████████░░░░░  462/498 (92.8%)         │
│                                                     │
│  ✅ 420 Confirmados  🟡 12 Estornos  🔴 30 Diverg. │
│  ⚪ 36 Pendentes                                    │
│                                                     │
│  [Finalizar Conciliação] (disponível quando 0 ⚪)   │
└─────────────────────────────────────────────────────┘
```

---

## 5. MOTOR DE CRUZAMENTO (Backend)

### 5.1 Pré-processamento

**Parser do extrato bancário:**
1. Abrir XLSX, iterar cada aba
2. Identificar schema pela nome da aba (BB → schema A, San → schema F, etc.)
3. Aplicar parser específico: extrair Data, Histórico, Documento, Entrada, Saída
4. Consolidar históricos multilinhas (Data=None + Histórico → anexar ao anterior)
5. Remover linhas de totalização (última linha: Data=None, valores = soma)
6. Limpar caracteres especiais (asteriscos, espaços extras)
7. Normalizar datas → `YYYY-MM-DD`
8. Normalizar valores → centavos inteiros (`Math.round(valor * 100)`)
9. Ignorar abas completamente vazias

**Parser do extrato sistema:**
1. Detectar formato XML SpreadsheetML
2. Ler única aba (Plan1)
3. Parsear: Banco, Data, Histórico, Entradas, Saídas
4. Normalizar datas, valores
5. Agrupar por código de banco para distribuir nas abas

### 5.2 Lógica de cruzamento (por banco/conta)

Para cada banco/conta, o sistema cruza os lançamentos em 4 fases:

**Fase 1 — Match exato (alta confiança → auto 🟢):**
```
Mesma conta + mesma data + mesmo valor (entrada E saída)
→ Auto-confirma como 🟢
```

**Fase 2 — Match por soma do dia (alta confiança → auto 🟢):**
```
Mesma conta + mesma data + soma de entradas bate + soma de saídas bate
(mesmo que as linhas individuais sejam diferentes)
→ Auto-confirma grupo como 🟢
```

**Fase 3 — Match fuzzy (sugere mas NÃO auto-confirma → ⚪ com sugestão):**
```
Score 90%: Mesma conta + data ±1 dia + mesmo valor
Score 80%: Mesma conta + mesma data + diferença ≤ R$ 0,10
Score 50%: Banco DIFERENTE + mesma data + mesmo valor (troca de banco)
→ Mostra como ⚪ com sugestão: "Possível match encontrado em..."
```

**Fase 4 — Sem match (divergente → 🔴 sugerido):**
```
Nenhum match em nenhuma fase
→ Marca como 🔴 com classificação automática:
  - Histórico contém "TARIFA", "TAR", "IOF", "JUROS" → "Provável taxa bancária"
  - Histórico contém "ESTORNO", "DEV" → "Provável estorno"
  - Nenhum padrão → "Não classificado"
```

### 5.3 Resultado do cruzamento

O backend retorna uma estrutura por banco/conta que alimenta a tabela:

```typescript
interface ResultadoCruzamento {
  empresa: 'JAPURA' | 'MSM';
  bancos: BancoCruzado[];
  resumo: {
    totalLinhas: number;
    autoConfirmados: number;
    pendentes: number;
    divergentesSugeridos: number;
  };
}

interface BancoCruzado {
  nomeAba: string;            // 'BB 2761-8'
  codigoSistema: string;      // '001/2761-8'
  lancamentos: LancamentoCruzado[];
  resumo: {
    total: number;
    confirmados: number;
    pendentes: number;
    divergentes: number;
  };
}

interface LancamentoCruzado {
  id: string;
  status: 'AUTO_CONFIRMADO' | 'PENDENTE' | 'DIVERGENTE_SUGERIDO';
  statusUsuario: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE' | null;  // marcação da Valéria
  
  // Dados do banco
  dataBanco: string;
  historicoBanco: string;
  documentoBanco: string | null;
  entradaBanco: number;       // centavos
  saidaBanco: number;         // centavos
  
  // Dados do sistema (se houver match)
  dataSistema: string | null;
  historicoSistema: string | null;
  entradaSistema: number | null;
  saidaSistema: number | null;
  
  // Metadados de cruzamento
  tipoMatch: 'EXATO' | 'SOMA' | 'FUZZY' | 'NENHUM';
  scoreFuzzy: number | null;
  sugestao: string | null;     // "Possível troca de banco: San 478-6"
  classificacaoAuto: string | null; // "Taxa bancária", "Estorno", etc.
}
```

---

## 6. GERAÇÃO DO PDF (Passo 4)

### 6.1 O PDF deve ser a planilha colorida finalizada

O PDF replica o que a Valéria faz hoje na planilha manual:
- Uma página (ou seção) por banco/conta
- Cada linha com a cor do status que ela marcou
- Verde = Confirmado
- Amarelo = Estorno
- Vermelho/branco = Divergente (não resolvido)

### 6.2 Estrutura do PDF

```
════════════════════════════════════════════════════════════
    CONCILIAÇÃO BANCÁRIA — JAPURÁ
    Semana 02/03/2026 - 06/03/2026
    Gerado em: 26/03/2026 15:44:38
    Responsável: Valéria (valeria.acp@japura.com.br)
════════════════════════════════════════════════════════════

RESUMO GERAL
─────────────────────────────────────────────
Total de lançamentos:     1.719
Confirmados (verde):      1.540  (89,6%)
Estornos (amarelo):          39  (2,3%)
Divergentes (vermelho):     140  (8,1%)
─────────────────────────────────────────────

─── BB 2761-8 (001/2761-8) ─────────────────────────────────

  Data       │ Histórico                      │ Entrada    │ Saída
  ───────────┼────────────────────────────────┼────────────┼──────────
  🟩 02/03   │ DUP-GOOD - 1296/1202 - VLR... │  1.005,88  │
  🟩 02/03   │ LCT - 122951 - VL REF PGTO... │            │   360,00
  🟨 28/02   │ LCT - 9456 - ESTORNO...       │  2.300,00  │
  🟥 02/03   │ TAR/CUSTAS COBRANCA           │            │   211,47
  ...

  Subtotal BB 2761-8:
  ✅ 462 confirmados  🟡 8 estornos  🔴 28 divergentes

─── San 478-6 (033/13000478-6) ─────────────────────────────
  ...

════════════════════════════════════════════════════════════
    SEÇÃO: DIVERGÊNCIAS DETALHADAS
════════════════════════════════════════════════════════════

  Lançamentos que permaneceram sem match após validação:

  BB 2761-8:
    02/03 │ TAR/CUSTAS COBRANCA     │ Saída R$ 211,47 │ Provável taxa bancária
    02/03 │ SEG CRED ITAUVIDA       │ Saída R$ 3.682,69 │ Não classificado
    ...

  San 478-6:
    ...

════════════════════════════════════════════════════════════
    Conciliação bancária — JAPFinance / JAPReceive
════════════════════════════════════════════════════════════
```

### 6.3 Entrega do PDF

- Disponível para download na tela (botão "Baixar PDF" como no mockup)
- Enviado por email via Resend para valeria.acp@japura.com.br
- Notificação no Slack
- Armazenado no Supabase Storage para histórico

---

## 7. PROBLEMAS E GARGALOS

### 7.1 Problemas críticos que o sistema deve resolver

| # | Problema | Como o sistema resolve |
|---|----------|----------------------|
| 1 | 7 schemas diferentes de extrato bancário | Parser configurável por banco com tabela de mapeamento |
| 2 | Troca de banco (PIX do Itaú no Santander) | Match cross-banco na Fase 3: busca mesmo valor em outros bancos e sugere |
| 3 | Bancos grandes demoram muito para conferir | Filtro de valor instantâneo + auto-match reduz volume manual drasticamente |
| 4 | Conferência valor por valor em divergências | Sistema filtra, agrupa e sugere automaticamente |
| 5 | Floating point no sistema (521.669999...) | Normalização para centavos inteiros elimina problema |
| 6 | Valores com caracteres especiais ('18.000,00 *') | Limpeza automática no parser |
| 7 | Históricos multilinhas (BB) | Consolidação automática |
| 8 | Abas vazias | Ignoradas silenciosamente |
| 9 | Linhas de totalização | Detectadas e removidas |
| 10 | Arquivo extra ITAÚ X SANTANDER | Suporte a múltiplos arquivos de sistema |

### 7.2 Problemas do fluxo n8n que NÃO devem ser repetidos

| Problema do n8n | O que fazer diferente |
|-----------------|----------------------|
| Ignora DIVERGENTE_SISTEMA (lançamento no sistema sem par no banco) | Mostrar SEMPRE — pode ser fraude ou duplicidade |
| Classificação por case-sensitivity (banco vs Banco) | Normalizar campos na ingestão |
| Algoritmo greedy de matching (pega primeiro, não melhor) | Usar matching bipartido |
| Destinatário de email fixo | Configurável por empresa |
| Relatório só em TXT | PDF formatado com cores |
| Sem log de auditoria | Registrar tudo |
| Sem controle de concorrência | Lock por empresa/semana |
| Heurística perigosa em corrigirDados() | Não trocar colunas automaticamente — flaggar e perguntar |

### 7.3 O que ainda precisa de atenção humana (sempre)

| Processo | Por quê | O sistema ajuda como |
|----------|---------|---------------------|
| Validar troca de banco | Só humano confirma se PIX era realmente de outro banco | Sugere automaticamente e mostra lado a lado |
| Classificar divergências desconhecidas | Novas taxas, lançamentos atípicos | Permite criar regra para próximas vezes |
| Estornos | Tratamento contábil específico | Marcação amarela com flag |
| Passar correção para responsável | Valéria não corrige, só identifica | Botão "Encaminhar para correção" com dados |
| Aprovação de fechamento | Alguém precisa atestar que revisou | Botão "Finalizar" só libera quando 0 pendentes |

---

## 8. SCHEMA DO BANCO DE DADOS

```prisma
model Conciliacao {
  id                  String   @id @default(cuid())
  empresa             String   // 'JAPURA' | 'MSM'
  semanaInicio        DateTime
  semanaFim           DateTime
  status              String   @default("PROCESSANDO")
  // 'PROCESSANDO' | 'EM_VALIDACAO' | 'FINALIZADO'
  
  totalLancamentos    Int      @default(0)
  confirmados         Int      @default(0)
  estornos            Int      @default(0)
  divergentes         Int      @default(0)
  pendentes           Int      @default(0)
  impactoFinanceiro   Decimal  @default(0)
  
  arquivoBancarioNome String
  arquivoBancarioHash String
  arquivoSistemaNome  String
  arquivoSistemaHash  String
  
  pdfUrl              String?
  criadoPor           String
  criadoEm            DateTime @default(now())
  finalizadoEm        DateTime?
  finalizadoPor       String?
  
  lancamentos         Lancamento[]
  auditoria           LogAuditoria[]
}

model Lancamento {
  id                String   @id @default(cuid())
  conciliacaoId     String
  conciliacao       Conciliacao @relation(fields: [conciliacaoId], references: [id])
  
  bancoNomeAba      String        // 'BB 2761-8'
  bancoCodigoSistema String       // '001/2761-8'
  
  // Status de cruzamento automático
  statusAuto        String        // 'AUTO_CONFIRMADO' | 'PENDENTE' | 'DIVERGENTE_SUGERIDO'
  tipoMatch         String?       // 'EXATO' | 'SOMA' | 'FUZZY' | 'NENHUM'
  scoreFuzzy        Float?
  sugestaoAuto      String?
  classificacaoAuto String?
  
  // Status definido pela Valéria
  statusUsuario     String?       // 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE' | null
  marcadoPor        String?
  marcadoEm         DateTime?
  observacao        String?
  
  // Dados do extrato bancário
  dataBanco         DateTime?
  historicoBanco    String?
  documentoBanco    String?
  entradaBancoCentavos  Int?
  saidaBancoCentavos    Int?
  linhaBanco        Int?          // número da linha no arquivo original
  
  // Dados do extrato do sistema (se houver match)
  dataSistema       DateTime?
  historicoSistema  String?
  entradaSistemaCentavos Int?
  saidaSistemaCentavos   Int?
  linhaSistema      Int?
  
  @@index([conciliacaoId, bancoNomeAba])
  @@index([conciliacaoId, statusUsuario])
}

model ContaMapeamento {
  id              String  @id @default(cuid())
  empresa         String
  nomeAba         String  // nome da aba no extrato bancário
  codigoSistema   String  // código no extrato do sistema
  codigoBanco     String  // código do banco (001, 033, etc.)
  nomeBanco       String  // nome legível
  schemaParser    String  // 'A', 'B', 'C', 'D', 'E', 'F', 'G'
  ativa           Boolean @default(true)
  
  @@unique([empresa, nomeAba])
  @@unique([empresa, codigoSistema])
}

model RegraAutoClassificacao {
  id              String  @id @default(cuid())
  empresa         String? // null = todas
  padrao          String  // substring ou regex
  campoAlvo       String  // 'historico'
  classificacao   String  // 'TAXA_BANCARIA' | 'ESTORNO' | 'JUROS'
  ativa           Boolean @default(true)
}

model LogAuditoria {
  id              String   @id @default(cuid())
  conciliacaoId   String?
  conciliacao     Conciliacao? @relation(fields: [conciliacaoId], references: [id])
  acao            String
  detalhes        Json
  usuario         String
  criadoEm        DateTime @default(now())
}
```

---

## 9. ENDPOINTS DA API

```
POST   /api/conciliacao
       Body: { empresa, semanaInicio, semanaFim, arquivoBancario (file), arquivoSistema (file) }
       → Faz upload, parseia, cruza, salva e retorna resultado

GET    /api/conciliacao/:id
       → Retorna conciliação com resumo

GET    /api/conciliacao/:id/lancamentos?banco=BB+2761-8&status=PENDENTE&valor=1005.88
       → Lista lançamentos de uma conciliação com filtros

PATCH  /api/conciliacao/:id/lancamentos/marcar
       Body: { ids: [...], statusUsuario: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE', observacao? }
       → Marca lançamentos em lote

POST   /api/conciliacao/:id/finalizar
       → Valida que não há pendentes, gera PDF, salva, envia email e notifica

GET    /api/conciliacao/:id/pdf
       → Retorna PDF gerado

GET    /api/conciliacao/historico?empresa=JAPURA
       → Lista histórico de conciliações

GET    /api/contas?empresa=JAPURA
       → Lista mapeamento de contas

POST   /api/contas
       → Criar/editar mapeamento

GET    /api/regras
       → Lista regras de auto-classificação

POST   /api/regras
       → Criar regra
```

---

## 10. ROADMAP

### Sprint 1 (2 semanas) — Parser e Cruzamento

- [ ] Tabela `ContaMapeamento` com seed de todas as contas JAPURÁ e MSM
- [ ] Parser XLSX multi-aba com 7 schemas (A-G) + testes
- [ ] Parser XML SpreadsheetML para extrato do sistema + testes
- [ ] Normalização: datas, valores (centavos), caracteres especiais, multilinhas, totalizações
- [ ] Motor de cruzamento: Fases 1 a 4
- [ ] Regras de auto-classificação (taxas, estornos)
- [ ] Detecção de troca de banco (cross-banco)
- [ ] Testes com dados reais de JAPURÁ e MSM

### Sprint 2 (2 semanas) — API e Persistência

- [ ] Migrations Prisma (todo o schema)
- [ ] Todos os endpoints da API
- [ ] Upload e storage dos arquivos (Supabase Storage)
- [ ] Hash de arquivo (evitar reprocessamento)
- [ ] Geração de PDF (planilha colorida)
- [ ] Notificação por Resend e Slack
- [ ] Log de auditoria

### Sprint 3 (2 semanas) — Interface React

- [ ] Stepper de 4 passos (Upload Banco → Upload Sistema → Cruzamento → PDF)
- [ ] Integração com Google Drive para seleção de arquivos
- [ ] Tabela de cruzamento com abas por banco/conta
- [ ] Filtros: valor, status, data, texto no histórico
- [ ] Marcação verde/amarelo (individual e em lote)
- [ ] Indicador de progresso
- [ ] Busca cross-banco ("valor encontrado em outro banco")
- [ ] Detalhe expandido: banco vs sistema lado a lado
- [ ] Botão Finalizar (só quando 0 pendentes)
- [ ] Histórico de conciliações com botão "Baixar PDF"
- [ ] Dashboard com cards (Total / Divergentes / Não Encontrados / Impacto)

### Sprint 4 (1 semana) — Validação e Deploy

- [ ] Teste end-to-end com Valéria usando dados reais
- [ ] Comparar resultado automático vs planilha manual dela
- [ ] Ajustar regras de classificação conforme feedback
- [ ] Performance com ~2.100 lançamentos
- [ ] Documentação de uso
- [ ] Deploy

---

## 11. MÉTRICAS DE SUCESSO

| Métrica | Hoje (manual) | Meta (sistema) |
|---------|--------------|----------------|
| Tempo de conciliação semanal | "Muito tempo" (estimado 4-8h) | < 1h |
| Itens auto-confirmados | 0% (tudo manual) | > 80% |
| Trocas de banco identificadas automaticamente | 0 | 100% sugeridas |
| Taxas bancárias auto-classificadas | 0 | > 90% |
| Rastreabilidade | Nenhuma (planilha local) | 100% auditável |
| PDF gerado | Manual (print de planilha?) | Automático, formatado |

---

*V3 — Reflete o fluxo interativo real: sistema cruza, Valéria valida na tabela com verde/amarelo, e sistema gera PDF formatado. O n8n serviu apenas como referência de lógica de cruzamento.*

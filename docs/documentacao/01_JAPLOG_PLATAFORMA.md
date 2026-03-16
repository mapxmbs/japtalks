# JAPLOG — Plataforma de Gestão Logística

**Centro de Gestão Logística**
Última atualização: Março de 2026

---

## O que é o JAPLOG?

O JAPLOG é a plataforma interna que centraliza e organiza toda a operação logística da empresa. Antes do JAPLOG, informações sobre cargas, caminhões, agendamentos e frotas estavam espalhadas em planilhas, WhatsApp e ferramentas separadas — sem integração entre si.

O objetivo do JAPLOG é que cada etapa da operação logística tenha seu próprio módulo digital, e que esses módulos se comuniquem entre si para eliminar erros de comunicação, retrabalho e perda de informação.

---

## Arquitetura Geral: Como os Módulos se Conectam

O fluxo lógico da operação segue esta sequência. O ponto de entrada — a decisão comercial sobre destinos — vem de um sistema externo (não nosso) que o JapDistribution Visualização consome:

```
[Sistema Comercial Externo — define destinos]
              ↓
   [JapDistribution — Visualização]   ← Logística acompanha
              ↓
   [JapLoad — Calculadora de Carga]
              ↓
   [JapSchedule — Agendamento de Docas]
              ↓
   [JapDock — Controle do Pátio em Tempo Real]
```

E em paralelo, fora do fluxo de cargas:

```
[JapFleet — Gestão da Frota + Validação de Orçamentos]   (opera de forma independente)
```

---

## Os Módulos do JAPLOG

---

### 1. JapDistribution — Visualização

**O que faz:**
Painel de acompanhamento que consome as decisões do sistema comercial externo. Mostra para a equipe de logística exatamente para onde cada carga vai: destino (porto, rota marítima, rota rodoviária), volumes e prioridades definidas pelo comercial.

A leitura é **somente consulta** — a logística visualiza e acompanha, mas não altera o que foi definido pelo comercial. Isso garante que a informação chegue para quem precisa operar sem risco de modificação indevida.

**Por que é importante:**
Elimina o ruído de comunicação entre comercial e logística. Em vez de ligar para perguntar "para onde vai essa carga?", o responsável acessa o painel e vê tudo em tempo real.

**Status:** Não iniciado — previsto para desenvolvimento futuro

---

### 2. JapLoad

**O que faz:**
Calculadora inteligente de carga. Dado o conjunto de produtos que precisam ser transportados e o tipo de caminhão disponível, o JapLoad calcula automaticamente se a carga cabe no veículo.

A resposta é sempre uma das três:
- **"Pode adicionar mais"** — o caminhão ainda tem espaço e peso disponível
- **"Ideal"** — a carga está no ponto ótimo para o caminhão
- **"Passou do limite"** — a carga está acima da capacidade, precisa redistribuir

**Por que é importante:**
Caminhão vazio significa custo desnecessário. Caminhão sobrecarregado significa multa, risco de acidente e dano ao veículo. O JapLoad resolve os dois problemas automaticamente, sem depender de estimativa manual.

**Status:** Não iniciado — previsto para desenvolvimento futuro

---

### 3. JapSchedule

**O que faz:**
Agenda digital da operação — a agenda de operações de carregamento/descarregamento transformada em sistema. Define quando cada operação acontece e em qual doca, com detecção automática de conflitos de horário.

O sistema controla:
- Data e hora de cada operação
- Qual doca será usada
- Qual carga/veículo está envolvido
- Alertas automáticos de conflito de horário

**Por que é importante:**
Sem uma agenda centralizada, é fácil dois caminhões tentarem usar a mesma doca ao mesmo tempo, ou uma operação começar sem a equipe estar pronta. O JapSchedule evita esses conflitos antes que aconteçam.

**Status:** Não iniciado — previsto para desenvolvimento futuro

---

### 4. JapDock

**O que faz:**
Painel de controle visual do pátio — funciona como um quadro Kanban físico, mas digital e em tempo real. Mostra o status de cada doca no momento atual:
- Qual caminhão está em qual doca
- Em que fase da operação está (aguardando, carregando, concluído)
- Se há algum atraso ou problema em andamento

Além disso, o JapDock cruza com o que foi faturado para **garantir que tudo que saiu no sistema realmente saiu fisicamente** do pátio.

**Por que é importante:**
Previne duas situações graves:
1. **Multas de atraso** — saber em tempo real o que está atrasando permite agir rápido
2. **Divergências de faturamento** — garantir que o que foi registrado como "saiu" realmente saiu, evitando problemas fiscais e de estoque

**Status:** Não iniciado — previsto para desenvolvimento futuro

---

### 5. JapFleet

**O que faz:**
Módulo de controle completo da frota de veículos da empresa. Funciona de forma independente dos outros módulos e concentra tudo relacionado aos veículos:

- Cadastro e histórico de cada veículo
- Manutenções corretivas e preventivas
- Abastecimentos e consumo de combustível
- Localização GPS dos veículos
- Check-list digital de inspeção com fotos e assinatura
- Integração com o cartão Veloe Go para combustível
- Alertas automáticos de vencimento e revisão
- Relatórios de custo e eficiência da frota
- **Validação de orçamentos de terceiros** (funcionalidade que substitui o extinto JapInspect)

Sobre a validação de orçamentos: quando o responsável pela frota fecha um orçamento com uma oficina ou prestador de serviço em determinado valor, e o prestador envia uma cobrança diferente ao financeiro, o sistema detecta a divergência. O objetivo é evitar que compras sejam fechadas pelo financeiro sem perceber que o valor cobrado não corresponde ao que foi negociado.

**Status:** Em desenvolvimento ativo — ver documentação detalhada em [02_JAPFLEET_IMPLEMENTADO.md](./02_JAPFLEET_IMPLEMENTADO.md) e [03_JAPFLEET_ROADMAP.md](./03_JAPFLEET_ROADMAP.md)

---

## Tecnologia Utilizada

O JAPLOG é construído sobre uma base tecnológica moderna e unificada:

- **Backend (servidor):** Node.js com TypeScript, banco de dados PostgreSQL (via Supabase)
- **Frontend (telas):** React com TypeScript, estilo visual com Tailwind CSS
- **Autenticação:** Login próprio + Google OAuth
- **Armazenamento de arquivos:** Supabase Storage
- **Integrações externas:** Veloe Go (combustível), rastreadores GPS, N8N (automação)

Todos os módulos do JAPLOG compartilham essa mesma base, o que facilita a integração entre eles conforme são desenvolvidos.

---

## Ordem Sugerida de Desenvolvimento

Considerando dependências e impacto operacional:

1. **JapFleet** — em andamento, única pessoa na gestão da frota
2. **JapDistribution Visualização** — base de todo o planejamento de carga
3. **JapLoad** — complementa a visualização com inteligência de capacidade
4. **JapSchedule** — organiza o tempo das operações
5. **JapDock** — fecha o ciclo operacional do pátio

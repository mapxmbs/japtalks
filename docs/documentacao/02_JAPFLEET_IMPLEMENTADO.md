# JapFleet — O que Já Foi Implementado

**Módulo de Gestão de Frota do JAPLOG**
Última atualização: Março de 2026

---

## Visão Geral

O JapFleet é o módulo mais completo do JAPLOG. Trata-se de um sistema full-stack de gestão de frota — da tela ao banco de dados — com backend em Node.js/TypeScript + PostgreSQL e frontend em React/TypeScript.

### Arquitetura do Sistema

```
vehicle-app/          ← Frontend React (Vite + Tailwind CSS)
  src/pages/          ← 13 telas/páginas
  src/components/     ← ~61 componentes reutilizáveis
  src/services/       ← vehicleApi.ts (todas as chamadas HTTP)
  src/types/          ← vehicle.ts (contratos TypeScript)

backend/
  src/routes/         ← Rotas HTTP (Express)
  src/services/vehicle/ ← Lógica de negócio
  prisma/schema.prisma  ← Modelo do banco de dados
```

O frontend se comunica exclusivamente via API REST com o backend. Toda persistência de dados passa pelo banco PostgreSQL (Supabase). Arquivos (fotos, documentos) são armazenados no Supabase Storage.

---

## Autenticação e Acesso

O acesso ao JapFleet é controlado pelo sistema de autenticação central do JAPLOG:

- Login com email/senha ou Google OAuth
- Tokens JWT com renovação automática (refresh token)
- Permissões por módulo — o acesso ao JapFleet é concedido individualmente por usuário
- Todas as rotas da API exigem autenticação (Bearer token)

---

## 1. Resumo — Painel Principal

**Rota:** `/japfleet`

A tela de entrada do JapFleet. Concentra os indicadores mais importantes da frota para uma visão imediata do estado geral.

### O que exibe:

**KPIs (cards de indicadores):**
- Total de veículos cadastrados
- Veículos ativos (em uso)
- Veículos em manutenção no momento
- Total de alertas ativos (pendentes de resolução)
- Custo total de combustível do mês corrente
- Custo total de manutenção do mês corrente

**Alertas recentes:**
Lista dos alertas mais críticos em ordem de prioridade — manutenções vencidas, revisões preventivas próximas, garantias expirando. Cada alerta mostra o veículo afetado, o tipo de alerta e a severidade (perigo, atenção, informação).

**Mini-mapa:**
Visualização compacta da localização atual dos veículos.

**Gráfico de eficiência de combustível:**
Série temporal de km/litro médio da frota, permitindo identificar tendências de melhora ou piora no consumo.

**Gráfico de custo de manutenção:**
Evolução dos gastos com manutenção por mês, com separação entre custo de mão de obra e custo de peças.

---

## 2. Frota — Gestão de Veículos

**Rota:** `/japfleet/fleet`

### Cadastro de Veículos

**Dados técnicos:**
- Placa (única no sistema)
- Marca, modelo, ano, cor
- Número do chassi (único no sistema)
- RENAVAM
- Tipo de combustível: gasolina, diesel, elétrico, flex, GNV

**Dados organizacionais:**
- Departamento/setor ao qual pertence
- Notas e observações gerais
- Foto de perfil do veículo (armazenada no Supabase Storage)

**Integração Veloe Go:**
- Número do cartão Veloe vinculado ao veículo
- Saldo atual do cartão
- Status do cartão (ativo, bloqueado)
- Data de vinculação

### Lista de Veículos (Grid)
- Grade de cards, um por veículo, com foto, placa, modelo e status
- Filtros: por status (ativo, em manutenção, inativo), por departamento, por texto (placa/modelo)
- Paginação para frotas grandes

### Detalhe do Veículo (Modal)
Abre ao clicar em qualquer veículo. Exibe:
- Todos os dados de cadastro
- Resumo de manutenções recentes e pendentes
- Histórico de abastecimentos recentes
- Planos preventivos ativos
- Alertas em aberto do veículo
- Documentos e arquivos anexados

### Endpoints da API (Veículos)
```
GET    /api/vehicles                    — lista com filtros
POST   /api/vehicles                    — cadastrar novo veículo
GET    /api/vehicles/:id                — detalhe
PUT    /api/vehicles/:id                — atualizar
DELETE /api/vehicles/:id                — excluir
GET    /api/vehicles/stats/dashboard    — KPIs do painel
GET    /api/vehicles/alerts             — alertas ativos
POST   /api/vehicles/alerts/generate    — gerar alertas automaticamente
POST   /api/vehicles/alerts/:id/resolve — resolver alerta
POST   /api/vehicles/:id/mileage        — atualizar quilometragem
POST   /api/vehicles/:id/veloe-link     — vincular cartão Veloe
```

---

## 3. Manutenções — Registro e Acompanhamento

**Rota:** `/japfleet/maintenance`

### Tipos de Manutenção
O sistema diferencia três tipos:
- **Preventiva** — manutenção agendada antes de qualquer problema (troca de óleo, revisão periódica)
- **Corretiva** — reparo de falha já ocorrida
- **Inspeção** — vistoria técnica do veículo

### Ciclo de Vida de uma Manutenção
Cada manutenção percorre os seguintes estados:
1. **Agendada** — registrada, ainda não iniciada
2. **Em andamento** — veículo na oficina/mecânico
3. **Concluída** — finalizada com registro de custo e data
4. **Cancelada** — cancelada antes de executar

### Fluxo de Aprovação
Manutenções podem exigir aprovação prévia antes de serem executadas:
- Status de aprovação: aguardando → aprovada ou rejeitada
- Registro de quem aprovou/rejeitou e quando
- Manutenções geradas a partir de inspeções de checklist entram automaticamente com status "aguardando aprovação"

### Dados Registrados por Manutenção
- Veículo, data, tipo de manutenção
- Descrição do serviço / diagnóstico
- Prestador de serviço (oficina/mecânico)
- Quilometragem no momento do serviço
- Custo de mão de obra
- Custo de peças (com lista detalhada: nome da peça, quantidade, custo unitário e total)
- Custo total
- Observações adicionais

### Garantias
- Garantia do serviço em meses
- Garantia das peças em meses
- O sistema gera alertas automáticos quando qualquer garantia está próxima de vencer

### Tabela de Manutenções
- Listagem com filtros por veículo, tipo, status de execução, status de aprovação e período
- KPIs: total gasto no período, quantidade em andamento, quantidade concluída
- Gráficos de custo acumulado e frequência de manutenções por mês

### Endpoints da API (Manutenções)
```
GET    /api/maintenances                          — lista com filtros
POST   /api/maintenances                          — criar manutenção
GET    /api/maintenances/:id                      — detalhe
PUT    /api/maintenances/:id                      — atualizar
GET    /api/maintenances/vehicle/:vehicleId       — manutenções de um veículo
POST   /api/maintenances/:id/approve              — aprovar
POST   /api/maintenances/:id/complete             — marcar como concluída
```

---

## 4. Preventiva — Manutenção Preventiva

**Rota:** `/japfleet/preventive`

Controla as manutenções que devem ocorrer em intervalos regulares para evitar quebras e desgastes prematuros.

### Regras Gerais (Templates Globais)
Modelos de serviços preventivos que se aplicam à frota como um todo ou a grupos de veículos:
- Nome do serviço (ex.: "Troca de óleo motor", "Revisão dos freios")
- Intervalo por quilometragem (ex.: a cada 10.000 km)
- Intervalo por tempo (ex.: a cada 6 meses)
- O sistema usa o que vencer primeiro

### Planos por Veículo
Cada veículo tem seu próprio conjunto de planos preventivos:
- Planos herdados automaticamente das regras globais
- Planos personalizados exclusivos para aquele veículo
- Data e quilometragem da última execução de cada plano
- Cálculo automático de quando o próximo serviço é devido (próxima data ou próxima quilometragem)
- Vinculação entre plano e regra global (para rastrear origem)

### Catálogo de Serviços
Lista centralizada de todos os tipos de serviço preventivo disponíveis para consulta e criação de regras.

### Painel de Alertas Projetados
Projeção do que está vencido ou vencendo em breve:
- Filtro por janela temporal (próximos 7, 30, 90 dias, ou vencidos)
- Ordenação por urgência
- Código de cores: vermelho (vencido), laranja (crítico — vence em breve), amarelo (atenção), verde (normal)

### Sistema de Alertas Automáticos
Geração automática de alertas quando:
- Um serviço preventivo está vencido (passou do prazo ou da quilometragem)
- Um serviço está dentro do período de atenção
- Uma garantia de serviço ou peça está próxima de vencer
- Uma manutenção programada não foi concluída no prazo

Cada alerta possui:
- Tipo específico (preventiva_vencida, manutencao_atrasada, garantia_expirando)
- Severidade (danger, warning, info)
- Estado (ativo, resolvido)
- Resolução manual com registro de observação e data

### Endpoints da API (Preventiva)
```
GET    /api/preventive-plans                        — listar planos
POST   /api/preventive-plans                        — criar plano
PUT    /api/preventive-plans/:id                    — atualizar plano
GET    /api/preventive-plans/vehicle/:vehicleId     — planos de um veículo
POST   /api/preventive-plans/:id/validate           — verificar status de vencimento

GET    /api/preventive-rules                        — listar regras globais
POST   /api/preventive-rules                        — criar regra
PUT    /api/preventive-rules/:id                    — atualizar regra
POST   /api/preventive-rules/apply                  — aplicar regra a veículos

GET    /api/preventive-services                     — catálogo de serviços
POST   /api/preventive-services                     — criar serviço no catálogo
```

---

## 5. Combustível — Abastecimentos e Análise

**Rota:** `/japfleet/fuel`

### Registro de Abastecimento

Cada abastecimento registra:
- Veículo, data e hora
- Quilometragem no momento do abastecimento
- Litros abastecidos
- Preço por litro
- Custo total
- Posto/fornecedor
- Motorista responsável
- Tipo de combustível
- Se o tanque foi completamente cheio ou abastecimento parcial
- Fotos do comprovante (nota fiscal, cupom) — armazenadas no Supabase Storage

**Origem do registro:**
- Manual — digitado pelo responsável
- Veloe Go — importado automaticamente via integração com o cartão corporativo

### Análise de Consumo
- Cálculo automático de km/litro por abastecimento (exige dois abastecimentos completos consecutivos)
- Detecção de desvio de consumo: quando um abastecimento apresenta eficiência muito diferente do histórico do veículo, o sistema sinaliza
- Histórico de eficiência por veículo ao longo do tempo

### Indicadores e Gráficos
- Gasto total de combustível por período (semana, mês, trimestre)
- Custo médio por km rodado
- Ranking de consumo por veículo (quais consomem mais/menos combustível)
- Comparativo de eficiência entre veículos
- Evolução do preço médio do litro

### Integração com Veloe Go
Quando um abastecimento é feito com o cartão Veloe vinculado ao veículo:
- A transação é sincronizada automaticamente no sistema
- O registro aparece identificado como "origem: Veloe" no histórico
- Dados como valor, litros e posto são importados diretamente do extrato Veloe

### Endpoints da API (Combustível)
```
GET    /api/fuel-entries                              — lista com filtros
POST   /api/fuel-entries                              — registrar abastecimento
GET    /api/fuel-entries/:id                          — detalhe
PUT    /api/fuel-entries/:id                          — atualizar
GET    /api/fuel-entries/vehicle/:vehicleId           — abastecimentos de um veículo
GET    /api/fuel-entries/analytics/consumption        — analytics de consumo
POST   /api/fuel-entries/veloe/sync                   — sincronizar transações Veloe
```

---

## 6. Mapa — Localização dos Veículos

**Rota:** `/japfleet/map`

### Mapa Interativo
- Mapa baseado em Leaflet com tiles do OpenStreetMap
- Um marcador por veículo com localização registrada
- Clique no marcador exibe card do veículo (placa, modelo, motorista, hora do último registro)

### Painel Lateral
- Lista de veículos com localização ativa
- Busca por placa ou modelo
- Indicação de há quanto tempo foi o último registro de localização de cada veículo
- Clique em um veículo da lista centraliza o mapa naquele veículo

### Fontes de Localização
- **Link público para motoristas:** O sistema gera um link único por veículo que pode ser enviado por WhatsApp ou SMS. O motorista acessa no celular sem precisar de login e envia sua localização GPS atual. Ideal para motoristas que não têm conta no sistema.
- **Rastreador GPS:** Dispositivo instalado no veículo transmite localização automaticamente (integração com trackers externos implementada).

### Endpoints da API (Localização)
```
GET    /api/vehicle-locations                        — localizações com filtros
POST   /api/vehicle-locations                        — registrar posição
GET    /api/vehicle-locations/:vehicleId/latest      — última posição de um veículo
```

---

## 7. Inspeções (Checklist) — Vistoria Digital

**Rota:** `/japfleet/checklist` | Detalhe: `/japfleet/checklist/:id`

O módulo de checklist digitaliza completamente o processo de inspeção/vistoria dos veículos, substituindo o papel. O backend e o frontend estão **completamente implementados**.

### Tipos de Inspeção
- **Periódica** — vistoria de rotina em intervalos regulares
- **Pré-entrega** — antes de entregar o veículo para uso
- **Pós-entrega** — ao receber o veículo de volta

### Template de Seções e Itens (Configurável)
O formulário de inspeção é baseado em um template que pode ser personalizado:
- Seções do veículo (ex.: Exterior, Mecânica, Geral)
- Itens dentro de cada seção (ex.: Faróis, Pneus, Nível do óleo)
- Cada item pode ser marcado como "requer foto" — quando marcado, o slot de foto torna-se obrigatório na inspeção
- Itens marcados como padrão (isDefault) não podem ser excluídos
- É possível adicionar seções e itens personalizados via aba de Configurações

### Wizard de Inspeção (Passo a Passo)
A inspeção é conduzida em etapas:

**Passo 1 — Identificação:**
- Seleção do veículo
- Seleção do motorista (opcional)
- Tipo de inspeção

**Passos intermediários — Seções do veículo:**
Para cada seção configurada no template:
- Cada item é avaliado individualmente: **PASSOU** ou **FALHOU**
- Se FALHOU: campo de descrição do problema (obrigatório)
- Se o item requer foto e FALHOU: upload de foto como evidência
- Itens adicionais inline: o inspetor pode adicionar itens não previstos no template para aquela execução específica (sem alterar o template permanente)
- O botão "Próximo" fica travado enquanto itens obrigatórios estiverem pendentes

**Passo final — Revisão:**
- Pontuação calculada automaticamente: (itens aprovados / total) × 100%
- Lista de todas as falhas encontradas
- Resumo por seção
- Cronômetro exibindo a duração da inspeção
- Campo de observações gerais
- Assinatura digital e confirmação para finalizar

### Rascunho (Draft)
A inspeção pode ser salva como rascunho a qualquer momento:
- O rascunho persiste no banco de dados
- Pode ser retomado mais tarde sem perda de dados
- O wizard retoma exatamente onde parou

### Tela de Detalhe da Inspeção
Cada inspeção concluída tem uma tela de detalhe completa (`/japfleet/checklist/:id`) contendo:

- **Header:** Placa, modelo, motorista, data/hora, badge de status (Aprovado / Com falhas)
- **KPI cards:** Pontuação %, itens aprovados/total, duração da inspeção, data
- **Seções com itens:** Cada seção exibe seus itens com ícone verde (passou) ou vermelho (falhou). Itens com falha mostram também a descrição do problema
- **Painel lateral de falhas:** Lista focada nos itens que reprovaram, com botão direto para criar Ordem de Serviço
- **Fotos dos defeitos:** Grid de fotos tiradas como evidência de cada falha, com lightbox para visualização em tela cheia (navegação por teclado: setas, ESC)
- **Galeria geral:** Fotos gerais da inspeção
- **Botão Imprimir:** Gera um relatório HTML completo da inspeção para impressão em PDF, incluindo fotos, falhas e pontuação
- **Botão Excluir:** Remove a inspeção do sistema (com confirmação)

### Integração com Manutenções (Criar OS)
A funcionalidade de "Criar Ordem de Serviço" a partir das falhas da inspeção está completamente implementada:
- Disponível na tela de detalhe, no painel lateral de falhas
- Cria automaticamente uma manutenção corretiva com:
  - Tipo: Corretiva
  - Status: Agendada
  - Status de aprovação: Aguardando aprovação
  - Descrição: lista de todas as falhas encontradas na inspeção com suas descrições
  - Notas: referência ao ID da inspeção de origem
- Após criar, redireciona para a aba "Solicitadas" em Manutenções

### Histórico de Inspeções
- Tabela listando todas as inspeções com colunas: veículo, data, motorista, pontuação, status
- Filtros por veículo, tipo e período
- Link direto para o detalhe de cada inspeção
- Coluna de status: "Aprovado" (sem falhas) ou "Com falhas"

### Configuração do Template
- Aba de Configurações na página de checklist
- Permite adicionar novas seções e itens ao template global
- Permite excluir seções e itens não-padrão
- Alterações refletem em novas inspeções (não retroativas)

### Endpoints da API (Checklist)
```
GET    /api/checklist/sections                         — listar seções e itens do template
POST   /api/checklist/sections                         — criar seção
POST   /api/checklist/sections/:sectionId/items        — criar item numa seção
DELETE /api/checklist/sections/:sectionId              — excluir seção
DELETE /api/checklist/items/:itemId                    — excluir item

GET    /api/checklist/executions                       — listar inspeções (com filtros: vehicleId, inspectionType, from, to, limit)
GET    /api/checklist/executions/:id                   — buscar inspeção por ID (para tela de detalhe)
POST   /api/checklist/executions                       — criar inspeção completa (one-shot)
POST   /api/checklist/executions/draft                 — criar rascunho
PUT    /api/checklist/executions/:id                   — atualizar rascunho
PATCH  /api/checklist/executions/:id/steps-data        — atualizar stepsData (ex.: após upload de foto)
POST   /api/checklist/executions/:id/complete          — finalizar rascunho (aceita signatureFileId)
DELETE /api/checklist/executions/:id                   — excluir inspeção

POST   /api/checklist/executions/:id/create-maintenance — criar OS de manutenção a partir das falhas
```

### Modelo no Banco de Dados
A inspeção é armazenada no modelo `VehicleInspection` com os seguintes campos relevantes:
- `vehicleId`, `userId`, `driverId` — relacionamentos
- `status`: DRAFT | COMPLETED
- `inspectionType`: PERIODIC | PRE_DELIVERY | POST_DELIVERY
- `stepsData`: JSON contendo todos os itens, resultados, descrições e IDs de arquivos de evidência
- `score`: pontuação calculada (0–100)
- `durationSeconds`: tempo de duração da inspeção
- `notes` / `finalNotes`: observações gerais
- `signatureFileId`: ID do arquivo de assinatura digital
- `completedAt`: data/hora de conclusão
- `attachments`: relacionamento com arquivos (fotos gerais e de defeitos)

---

## 8. Relatórios — Análise e Exportação

**Rota:** `/japfleet/reports`

### Indicadores Gerais (KPIs)
- Total gasto com combustível no período selecionado
- Total gasto com manutenção no período selecionado
- Custo médio por veículo
- Custo total consolidado da frota

### Ranking de Combustível
- Quais veículos mais consomem em litros
- Quais têm melhor e pior eficiência (km/litro)
- Representação visual comparativa

### Gráfico de Tendência de Custo
- Evolução dos custos ao longo dos meses
- Discriminação entre combustível e manutenção
- Filtro por período

### Gráfico de Distribuição de Gastos
- Proporção entre custo de combustível e custo de manutenção
- Visualização em gráfico de pizza/rosca

### Tabela Detalhada por Veículo
Cada veículo com seus dados consolidados:
- Custo total de combustível
- Custo total de manutenção
- Quilometragem percorrida
- Eficiência média (km/litro)
- Número de manutenções no período

---

## 9. Motoristas

Módulo de cadastro de motoristas vinculado ao JapFleet.

### O que está implementado:
- Cadastro de motorista com nome, documento (CPF/CNH), telefone
- Vinculação opcional a um usuário do sistema (para acesso com login)
- Uso nos registros de abastecimento (campo "motorista responsável")
- Uso nos check-lists de inspeção (campo "motorista")
- Filtro por motorista nas listagens

### Endpoints da API (Motoristas)
```
GET    /api/drivers        — listar motoristas
POST   /api/drivers        — cadastrar motorista
GET    /api/drivers/:id    — detalhe
PUT    /api/drivers/:id    — atualizar
```

---

## 10. Arquivos e Documentos

Sistema transversal de upload e armazenamento de arquivos, utilizado por vários módulos do JapFleet.

### Como funciona:
- Upload enviado para o servidor, que repassa ao Supabase Storage
- No banco de dados, cada arquivo (`File`) tem referências opcionais a: veículo, manutenção, abastecimento, inspeção
- Arquivos podem ter um rótulo (label) para identificação
- Download/visualização via URL assinada (válida por tempo limitado)

### Onde arquivos são utilizados:
- Manutenções: notas fiscais, fotos de peças, orçamentos
- Abastecimentos: cupons fiscais, notas do posto
- Inspeções: fotos de defeitos, fotos gerais, assinatura digital
- Veículos: documentos como CRLV, seguro

### Endpoints da API (Arquivos)
```
POST   /api/files/upload         — fazer upload de arquivo
GET    /api/files/:id/download   — baixar arquivo
GET    /api/files/signed-urls    — obter URLs assinadas para múltiplos arquivos
```

---

## 11. Log de Atividades e Auditoria

Todas as ações relevantes no JapFleet são registradas automaticamente:

- Criação de veículo, manutenção, abastecimento, inspeção
- Aprovação ou rejeição de manutenção
- Resolução de alertas
- Criação de OS a partir de inspeção

Cada entrada do log registra: quem fez, o quê, quando, e qual recurso foi afetado.

---

## 12. Check-in de Veículos (Mobile)

Funcionalidade para registro de entrada/saída de veículos via dispositivo móvel.

- O motorista faz check-in informando o veículo, sua localização e o horário
- Histórico de check-ins por veículo disponível via API

### Endpoints da API (Check-in)
```
POST   /api/vehicle-check-ins             — registrar check-in
GET    /api/vehicle-check-ins/:vehicleId  — histórico de check-ins
GET    /api/vehicle-check-ins/:vehicleId/latest — último check-in
```

---

## Banco de Dados — Modelos Principais do JapFleet

| Modelo | Descrição |
|---|---|
| `Vehicle` | Veículo (placa, chassi, marca, modelo, foto, Veloe) |
| `Maintenance` | Manutenção (tipo, status, custo, aprovação, garantia) |
| `MaintenanceItem` | Item de manutenção (peça ou serviço com custo unitário) |
| `MaintenanceWarranty` | Garantia de serviço e/ou peças |
| `FuelEntry` | Abastecimento (litros, preço, km, motorista, origem) |
| `VehicleLocation` | Registro de posição GPS (lat, lon, fonte, hora) |
| `PreventiveRule` | Regra global de preventiva (serviço, intervalo km/meses) |
| `PreventivePlan` | Plano preventivo por veículo (última execução, próximo vencimento) |
| `PreventiveServiceCatalog` | Catálogo de serviços preventivos |
| `VehicleAlert` | Alerta (tipo, severidade, estado, veículo afetado) |
| `VehicleCheckIn` | Registro de check-in do motorista |
| `VehicleInspection` | Inspeção/checklist (status, score, steps_data JSON, attachments) |
| `ChecklistSection` | Seção do template de inspeção |
| `ChecklistTemplateItem` | Item de uma seção do template |
| `Driver` | Motorista (nome, documento, telefone, link com usuário) |
| `File` | Arquivo genérico (nome, mime type, referências a outros modelos) |
| `ActivityLog` | Registro de auditoria de ações dos usuários |

---

## Testes Automatizados

O sistema possui testes automáticos para garantir estabilidade:

**Backend:**
- `vehicleService.test.ts` — CRUD de veículos
- `maintenanceService.test.ts` — gestão de manutenções
- `alertService.test.ts` — geração e resolução de alertas
- `vehicles.integration.test.ts` — rotas de veículos (integração)
- `maintenances.integration.test.ts` — rotas de manutenções (integração)

**Frontend:**
- `FleetVehicleCard.test.tsx` — componente de card de veículo
- `MaintenanceForm.test.tsx` — formulário de manutenção
- `RecentAlerts.test.tsx` — componente de alertas recentes

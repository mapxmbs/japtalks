# Relatório de Revisão Crítica — Módulo Checklist JapFleet

**Data:** 2026-02-24  
**Referências:** Plano em `.cursor/plans/módulo_checklist_japfleet_*.plan.md`, sketch em `sketch/checklist/`, design em `docs/plans/2026-02-24-checklist-design.md`.

---

## 1. O que está correto e pode ser mantido sem alteração

- **Menu e entrada na sidebar:** Rota "Checklist" em [useModuleSidebar.ts](vehicle-app/src/hooks/useModuleSidebar.ts) com label e description; ícone `ClipboardList` em [SingleModuleView.tsx](vehicle-app/src/components/layout/SingleModuleView.tsx).
- **Rota principal:** [App.tsx](vehicle-app/src/App.tsx) registra `/japfleet/checklist` com lazy load de `JapFleetChecklistPage`.
- **Estrutura da página:** Abas Histórico e Configurações; botão "Iniciar nova inspeção"; modal de seleção de veículo; wizard em overlay fullscreen.
- **Componentes de UI do wizard:** [ChecklistWizard](vehicle-app/src/components/checklist/ChecklistWizard.tsx), [ChecklistItemRow](vehicle-app/src/components/checklist/ChecklistItemRow.tsx) (PASSOU/FALHOU, descrição e foto quando FALHOU), [ChecklistPhotoGrid](vehicle-app/src/components/checklist/ChecklistPhotoGrid.tsx) (slots obrigatórios/opcionais, `capture="environment"`), [ChecklistSidebar](vehicle-app/src/components/checklist/ChecklistSidebar.tsx) (última inspeção, problemas anteriores, lembrete), [ChecklistStepRevisao](vehicle-app/src/components/checklist/ChecklistStepRevisao.tsx) (donut de pontuação, breakdown por seção, lista de falhas, observações, timer).
- **Configuração de seções/itens:** [ChecklistConfig](vehicle-app/src/components/checklist/ChecklistConfig.tsx) com seções expansíveis, adicionar seção/item, excluir (não-padrão).
- **Histórico:** [ChecklistHistoryTable](vehicle-app/src/components/checklist/ChecklistHistoryTable.tsx) com colunas veículo, data, motorista, score, status (Aprovado/Com falhas).
- **Tipos em frontend:** [vehicle.ts](vehicle-app/src/types/vehicle.ts) — `ChecklistSection`, `ChecklistTemplateItem`, `ChecklistItemResult`, `ChecklistExecution` alinhados ao design doc.
- **Chamadas de API no frontend:** [vehicleApi.ts](vehicle-app/src/services/vehicleApi.ts) — `listChecklistSections`, `createChecklistSection`, `createChecklistItem`, `deleteChecklistItem`, `deleteChecklistSection`, `listChecklistExecutions`, `createChecklistExecution` com `authHeader()` e tratamento de erro.
- **Cronômetro:** Wizard inicia `startedAt` no mount e exibe `elapsed` a cada 1s; exibido na etapa Revisão.
- **Validação de fotos obrigatórias:** "Próximo" desabilitado quando `!requiredPhotosDone`; mensagem "Adicione as fotos obrigatórias para continuar".
- **Itens personalizados inline:** Campo "+ Adicionar item personalizado" no wizard; itens só na execução (não alteram template).
- **Responsividade básica:** Wizard com step indicator em mobile (`sm:hidden`), sidebar oculta em `lg:`; grid de fotos 2 colunas em mobile.

---

## 2. O que está implementado mas precisa de ajuste

| Item | Problema | O que corrigir |
|------|----------|----------------|
| **PAGE_METADATA** | Não existe entrada para `/japfleet/checklist` em [JapLogLayout.tsx](vehicle-app/src/components/layout/JapLogLayout.tsx). | Adicionar `'/japfleet/checklist': { title: 'Checklist de Inspeção', subtitle: '...' }` para o Topbar exibir título correto. |
| **Rotas do checklist** | Plano prevê `/japfleet/checklist/nova` e `/japfleet/checklist/:id`. Hoje só existe `/japfleet/checklist`; wizard abre em overlay. | Decisão de produto: manter overlay ou criar rotas. Se criar rotas: adicionar em App.tsx e fazer link "Ver detalhes" na tabela → `:id`; "Nova Inspeção" → `nova`. Ajustar `SingleModuleView` para que `isActive` considere `pathname.startsWith(route.to)` na rota checklist (ou `end={false}`) para subrotas destacarem o menu. |
| **Nomenclatura dos itens vs. sketch** | Sketch: "Faróis e Sinalização", "Espelhos e Vidros", "Painéis da Carroceria", "Para-barros e Protetores" (Exterior); "Vareta de Óleo", "Correias", "Bateria" (fotos Mecânica); "Níveis de Fluido", "Sistema de Suspensão e Pneus", etc. Default na página usa "Faróis", "Espelhos", "Pneus", "Lataria" e slots "Lado Esq.", "Motor", "Fluidos". | Alinhar `DEFAULT_SECTIONS` e `PHOTO_SLOTS` em [JapFleetChecklistPage](vehicle-app/src/pages/JapFleetChecklistPage.tsx) e [ChecklistWizard](vehicle-app/src/components/checklist/ChecklistWizard.tsx) aos labels do sketch (e ao plano) para consistência de copy. |
| **Rodapé do wizard** | Plano e sketch: "Salvar Rascunho" (esq.), "Voltar", "Próximo Passo" / "Finalizar e Enviar". Hoje: só "Anterior", "Próximo" / "Finalizar e Enviar" (sem "Salvar Rascunho", sem "Voltar" para sair). | Incluir botão "Salvar Rascunho" (chama PUT rascunho ou POST se novo) e "Voltar" (sair do wizard, ex.: `onClose`) no rodapé; manter Anterior/Próximo. Em mobile garantir touch targets ≥ 44px. |
| **Validação por etapa** | Plano: antes de avançar, todos os itens com `result !== null`; se FALHOU, descrição obrigatória. Hoje só fotos obrigatórias são validadas. | No wizard, antes de `setCurrentStep(s+1)`: validar que todos `currentItems` têm `passed !== null` e que, se `passed === false`, `description` não vazio. Desabilitar "Próximo" e/ou exibir feedback visual (ex.: borda vermelha ou lista de itens pendentes). |
| **Fotos no submit** | Fotos (obrigatórias e evidência) ficam em estado como `URL.createObjectURL(file)`; `createChecklistExecution` não envia arquivos nem `fileId`. Backend (quando existir) precisará receber fotos. | Quando o backend tiver upload: enviar fotos via FormData para `/files/upload` com `vehicleInspectionId` (ou equivalente), obter `fileId` e enviar no payload da execução (ex.: `requiredPhotos: { slotKey: fileId }`, `evidenceFileIds` por item). Até lá, ajustar tipos e payload para incluir placeholders (ex.: `photoFileIds`) para não quebrar quando a API for implementada. |
| **Consistência visual** | Componentes do checklist usam `gray-*`, `green-*`, `red-*` (Tailwind genérico). Outras páginas do JapFleet usam `japhub-gray-dark`, `japhub-gray-light`, etc. | Substituir onde fizer sentido por classes do design system (ex.: botão sucesso → variante existente do Button que já usa japhub/success) para manter consistência com Manutenções e Preventivas. |
| **Sidebar do wizard** | Sketch etapas 1–2: "Estado Anterior" com data, pontuação, "Problemas Conhecidos" e "Ver Relatório Completo"; etapa 3: "Lembretes de Segurança". Hoje ChecklistSidebar mostra "Última inspeção", "Problemas anteriores", "Lembrete" genérico. | Incluir botão/link "Ver Relatório Completo" (para última inspeção) quando houver `lastExecution`; na etapa Geral (step 2) eventualmente trocar texto do card por "Lembretes de Segurança" (ex.: validade extintor, triângulo) conforme sketch. |
| **Revisão – assinatura** | Sketch e plano: etapa 4 com "Assinatura do Motorista", checkbox declaração, "Finalizar e Enviar". Hoje ChecklistStepRevisao não tem assinatura nem checkbox. | Adicionar bloco de assinatura (canvas ou lib leve) e checkbox "Declaro que as informações acima são verdadeiras"; tornar obrigatórios para habilitar "Finalizar e Enviar"; persistir assinatura como arquivo e enviar `signatureFileId` quando o backend suportar. |

---

## 3. O que está faltando

- **Backend completo:** Não existe nenhuma rota `/api/checklist/*` no backend. [index.ts](backend/src/index.ts) não registra rotas de checklist. Resultado: `listChecklistSections` e `listChecklistExecutions` retornam array vazio (fallback em try/catch); `createChecklistSection`, `createChecklistItem`, `deleteChecklist*` e `createChecklistExecution` falham com 404/erro de rede.
- **Modelo de dados no backend:** O plano previa estender [VehicleInspection](backend/prisma/schema.prisma) com `status`, `score`, `durationSeconds`, `stepsData`, `signatureFileId`, `finalNotes`. O schema atual não foi alterado. Alternativa do design doc usa entidades ChecklistSection / ChecklistTemplateItem / ChecklistExecution — nenhuma existe no Prisma. É necessário definir modelo (VehicleInspection estendido com JSON vs. tabelas separadas) e criar migration.
- **Upload de arquivos para inspeção:** [files.ts](backend/src/routes/files.ts) e [fileService.ts](backend/src/services/fileService.ts) não aceitam `vehicleInspectionId` no body do POST `/upload`; o modelo File já tem o campo. Falta: aceitar `vehicleInspectionId` no body, repassar em `FileService.uploadFile` e em `prisma.file.create`.
- **Rascunho (draft):** Não há fluxo de rascunho: não existe POST de rascunho, PUT para atualizar, nem status DRAFT no backend. Frontend não persiste estado entre sessões (recarregar perde o wizard).
- **Rotas `/japfleet/checklist/nova` e `/japfleet/checklist/:id`:** Não existem. Detalhe de uma inspeção (ver ou editar rascunho) e "nova" como rota dedicada não estão implementados.
- **Tela de detalhe da inspeção:** Histórico não tem link "Ver detalhes"; não existe página que mostre uma execução por id com resumo, falhas e botão "Criar Ordem de Serviço".
- **Integração com Manutenções:** Não existe endpoint `POST /checklists/:id/create-maintenance` nem botão "Criar OS" a partir das falhas. O plano exige que falhas alimentem o módulo de Manutenções (criar OS via MaintenanceService).
- **apiUrl.checklists no shared:** [shared/utils/config.ts](shared/utils/config.ts) não tem bloco `checklists`; vehicle-app usa `apiUrl.build('/checklist/...')` direto. Para consistência com o resto do projeto, pode-se adicionar `apiUrl.checklists` com list, get, create, update, complete, createMaintenance.
- **Diretrizes:** Sketch tem botão "Diretrizes" (etapas 1–3). Não existe modal ou página de diretrizes por etapa.
- **LocalStorage para rascunho offline:** Plano sugeria `japfleet_checklist_draft` para recuperar rascunho antes do primeiro POST; não implementado.
- **Validação na etapa Revisão:** Plano: assinatura e checkbox obrigatórios para "Finalizar e Enviar". Não implementado (ver assinatura acima).

---

## 4. O que pode ser melhorado

- **Performance:** Wizard mantém todas as fotos em estado como object URLs; em inspeções longas pode consumir memória. Considerar liberar `URL.revokeObjectURL` ao trocar de etapa ou ao fechar, ou usar upload progressivo por etapa.
- **Acessibilidade:** Garantir `aria-label` nos botões PASSOU/FALHOU, no stepper e nos slots de foto; agrupar por `fieldset`/`legend` onde fizer sentido; assegurar foco visível e contraste (ex.: borda de foco nos toggles).
- **Responsividade:** Rodapé do wizard em mobile: botões podem ficar apertados; considerar empilhar em 2 linhas ou garantir min-height 44px. Painel lateral em mobile: hoje oculto; plano sugere accordion abaixo do conteúdo — implementar para exibir "Estado Anterior" / "Lembretes" em telas pequenas.
- **Consistência de código:** Centralizar texto (labels do stepper, mensagens de validação, "Salvar Rascunho", etc.) em constante ou i18n para facilitar manutenção. Reutilizar componente `Button` do design system em todos os botões do wizard (já usado em parte).
- **UX:** Após "Finalizar e Enviar", exibir toast de sucesso e fechar o wizard está ok; considerar redirecionar para o histórico e destacar a linha da inspeção criada. Na tabela de histórico, permitir ordenar por data e filtrar por veículo/status.

---

## 5. Riscos ou inconsistências críticas

| Risco | Impacto | Mitigação |
|-------|---------|------------|
| **Backend inexistente** | Ao escolher veículo e preencher o wizard, "Finalizar e Enviar" falha (404). Configurações (criar seção/item) também falham. Usuário não consegue salvar nada. | Implementar rotas e modelo de dados no backend como prioridade; manter fallback de list vazio no frontend até API estar estável. |
| **Fotos não persistidas** | Fotos obrigatórias e de evidência são exibidas na sessão mas não vão para o servidor. Relatórios e "Criar OS" não terão evidência visual. | Incluir upload de arquivos (com `vehicleInspectionId` ou equivalente) no fluxo de criação/atualização da inspeção e no payload de complete. |
| **Sem rota para detalhe** | Usuário não consegue reabrir uma inspeção finalizada nem editar rascunho por URL; depende 100% do overlay. Compartilhar link ou bookmarks não funciona. | Introduzir rotas `/japfleet/checklist/nova` e `/japfleet/checklist/:id` e vincular tabela e botões a elas. |
| **Create-maintenance ausente** | Falhas do checklist não viram OS; o plano e o negócio exigem que falhas alimentem Manutenções. | Implementar endpoint e serviço que montem CreateMaintenanceInput a partir das falhas e chamem MaintenanceService.createMaintenance; expor botão na tela de detalhe (e na Revisão, se desejado). |
| **Schema e API desalinhados** | Frontend espera ChecklistSection/ChecklistExecution com estrutura fixa; plano original falava em estender VehicleInspection com stepsData JSON. Duas visões diferentes. | Definir um único contrato: ou backend expõe seções/execuções (tabelas) ou um único recurso VehicleInspection com stepsData; adaptar frontend ou backend para o contrato escolhido. |
| **NavLink com `end`** | Em SingleModuleView, NavLink para `/japfleet/checklist` usa `end`, então ao estar em `/japfleet/checklist/nova` o item "Checklist" não fica ativo. | Ao adicionar subrotas, usar `end={false}` para a rota checklist ou calcular `isActive` com `pathname.startsWith(route.to)`. |

---

## 6. Resumo executivo

- **Mantido:** Menu, rota principal, abas Histórico/Configurações, wizard em 4 passos, componentes de item (PASSOU/FALHOU), fotos obrigatórias, sidebar contextual, etapa Revisão com pontuação e timer, tabela de histórico, chamadas de API no frontend (que hoje falham por ausência de backend).
- **Ajustes:** PAGE_METADATA, nomenclatura (sketch), rodapé (Salvar Rascunho + Voltar), validação por etapa (itens + descrição quando FALHOU), persistência de fotos no submit, consistência japhub, sidebar (Ver Relatório Completo, Lembretes), assinatura e checkbox na Revisão.
- **Faltando:** Backend (rotas + modelo), upload com vehicleInspectionId, rascunho (DRAFT), rotas nova/:id, tela de detalhe, "Criar OS" a partir de falhas, apiUrl.checklists no shared, Diretrizes, localStorage para rascunho.
- **Melhorias:** Memória (object URLs), a11y, rodapé mobile, painel lateral em mobile, textos centralizados, UX pós-submit.
- **Crítico:** Backend e persistência de fotos são bloqueadores; sem eles o módulo não é utilizável em produção. Alinhar schema/API (seções/execuções vs. VehicleInspection) e ativar item Checklist para subrotas completam a base.

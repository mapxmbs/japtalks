# Checklist de Migração - Unificação Apps JAPHub

**Data de Início:** 20 de Outubro de 2025  
**Branch:** feature/unify-japform-apps  
**Responsável:** Equipe de Desenvolvimento

## Objetivo
Reorganizar arquitetura para modelo JotForm com 3 apps distintos:
- JAPForm Interno (dashboard-app) - Criar, gerenciar, aprovar
- JAPForm Público (submission-app) - Preencher e enviar
- Admin do Sistema (frontend) - Gerenciar usuários e sistema

---

## Fase 1: Preparação ✓
- [x] Criar branch Git
- [x] Criar checklist de testes

---

## Fase 2: Migrar Setores (Teste/Aprendizado)

### Copiar Componente
- [ ] Copiar Sectors.tsx para dashboard-app/src/pages/forms/
- [ ] Copiar sectorService.ts para dashboard-app/src/services/

### Integração
- [ ] Atualizar imports no Sectors.tsx
- [ ] Adicionar rota no dashboard-app/src/App.tsx
- [ ] Atualizar Sidebar do dashboard com item "Setores"

### Testes - Setores
- [ ] Abre página sem erros
- [ ] Lista setores corretamente
- [ ] Criar setor funciona
- [ ] Editar setor funciona
- [ ] Deletar setor funciona
- [ ] Cores e ícones aparecem
- [ ] Validações funcionam

### Commit
- [ ] Commit: `feat: add Sectors to dashboard-app`

---

## Fase 3: Migrar FormBuilder

### Criar Estrutura
- [ ] Criar dashboard-app/src/components/forms/
- [ ] Criar dashboard-app/src/pages/forms/
- [ ] Criar dashboard-app/src/hooks/
- [ ] Criar dashboard-app/src/utils/

### Copiar Componentes Principais
- [ ] FormBuilder.tsx
- [ ] FieldPalette.tsx
- [ ] FormCanvas.tsx
- [ ] FieldProperties.tsx
- [ ] FormPreview.tsx
- [ ] FormBuilder.css

### Copiar Componentes Auxiliares
- [ ] ConditionalRuleBuilder.tsx
- [ ] WorkflowBuilder.tsx
- [ ] LogicOverview.tsx
- [ ] AdvancedPreview.tsx
- [ ] AddConditionModal.tsx
- [ ] MaskedInput.tsx
- [ ] FormFieldComponent.tsx
- [ ] EnhancedFilters.tsx

### Copiar Hooks
- [ ] useConditionalLogic.ts
- [ ] useFormFilters.ts

### Copiar Utils
- [ ] fieldTemplates.ts
- [ ] masks.ts
- [ ] brazilianValidators.ts

### Integração
- [ ] Criar página wrapper FormBuilder no dashboard
- [ ] Atualizar todos os imports relativos
- [ ] Verificar/copiar tipos necessários (types/form.ts)
- [ ] Verificar/copiar serviços necessários (formService.ts)
- [ ] Adicionar rotas /forms/builder/new e /forms/builder/:id
- [ ] Atualizar Sidebar com seção "Formulários"

### Testes - FormBuilder
- [ ] Abre FormBuilder sem erros
- [ ] Paleta de campos aparece
- [ ] Drag and drop funciona
- [ ] Adicionar campo funciona
- [ ] Reordenar campos funciona
- [ ] Editar propriedades funciona
- [ ] Lógica condicional funciona
- [ ] Workflows funcionam
- [ ] Preview simples funciona
- [ ] Preview avançado funciona
- [ ] Salvar formulário funciona
- [ ] Editar formulário existente funciona
- [ ] Validações funcionam

### Commit
- [ ] Commit: `feat: add FormBuilder to dashboard-app`

---

## Fase 4: Criar Página Gerenciar Formulários

### Copiar e Adaptar
- [ ] Copiar Forms.tsx como ManageForms.tsx
- [ ] Remover funcionalidades de criação inline
- [ ] Manter filtros e busca
- [ ] Adicionar rota /forms/manage

### Testes - Gerenciar Formulários
- [ ] Lista formulários
- [ ] Busca funciona
- [ ] Filtros funcionam
- [ ] Editar redireciona para /builder/:id
- [ ] Deletar funciona
- [ ] Publicar funciona
- [ ] Despublicar funciona
- [ ] Filtros por setor funcionam
- [ ] Visualizar detalhes funciona

### Commit
- [ ] Commit: `feat: add ManageForms page to dashboard`

---

## Fase 5: Atualizar Nomenclaturas

### Dashboard-app (JAPForm Interno)
- [ ] Atualizar index.html title
- [ ] Atualizar logo/nome na Sidebar
- [ ] Atualizar mensagens do sistema

### Submission-app (JAPForm)
- [ ] Atualizar index.html title
- [ ] Atualizar Header com nome JAPForm
- [ ] Atualizar mensagens do sistema

### Frontend (Admin do Sistema)
- [ ] Atualizar index.html title
- [ ] Atualizar Sidebar com nome Admin do Sistema
- [ ] Atualizar mensagens do sistema

### Commit
- [ ] Commit: `feat: update visual naming of apps`

---

## Fase 6: Atualizar AppSelector

### Atualizar Nomes
- [ ] Atualizar APP_NAMES com novos nomes
- [ ] Atualizar descrições dos cards
- [ ] Atualizar ícones se necessário

### Lógica de Acesso
- [ ] Validar lógica para usuário comum (só JAPForm)
- [ ] Validar lógica para aprovador (JAPForm + JAPForm Interno)
- [ ] Validar lógica para admin (todos os 3)

### Testes - AppSelector
- [ ] Usuário comum vê só JAPForm
- [ ] Aprovador vê JAPForm + JAPForm Interno
- [ ] Admin vê todos os 3 apps
- [ ] Redirecionamento funciona
- [ ] Cards aparecem na ordem correta
- [ ] Descrições estão corretas

### Commit
- [ ] Commit: `feat: update AppSelector with new naming`

---

## Fase 7: Limpar Frontend (Admin)

### Remover Funcionalidades
- [ ] Comentar rota /forms/builder no App.tsx
- [ ] Comentar rota /sectors no App.tsx
- [ ] Remover itens de menu da Sidebar

### Atualizar Sidebar
- [ ] Focar em: Dashboard Geral, Usuários, Permissões, Configurações
- [ ] Adicionar link externo para JAPForm Interno

### Adaptar Dashboard
- [ ] Focar em métricas gerais do sistema
- [ ] Remover métricas específicas de formulários
- [ ] Adicionar estatísticas consolidadas

### Testes - Frontend Limpo
- [ ] Dashboard carrega
- [ ] Usuários funciona (listar)
- [ ] Usuários funciona (criar)
- [ ] Usuários funciona (editar)
- [ ] Usuários funciona (deletar)
- [ ] Link para JAPForm Interno funciona
- [ ] Configurações funcionam
- [ ] Não há erros de console

### Commit
- [ ] Commit: `refactor: clean frontend, focus on system admin`

---

## Fase 8: Testes Completos

### JAPForm Público (submission-app)
- [ ] Lista formulários públicos
- [ ] Setores organizam formulários
- [ ] Busca funciona
- [ ] Preencher formulário funciona
- [ ] Validação em tempo real funciona
- [ ] Enviar funciona
- [ ] Página de sucesso aparece
- [ ] Mensagem customizada aparece
- [ ] Histórico funciona (se logado)
- [ ] Interface mobile responsiva

### JAPForm Interno (dashboard-app)
- [ ] Login funciona
- [ ] Dashboard carrega estatísticas
- [ ] Criar formulário (FormBuilder) funciona
- [ ] Editar formulário funciona
- [ ] Gerenciar formulários (lista) funciona
- [ ] Publicar formulário funciona
- [ ] Despublicar formulário funciona
- [ ] Setores funcionam
- [ ] Inbox mostra submissões
- [ ] Aprovar submissão funciona
- [ ] Rejeitar submissão funciona
- [ ] Tabelas mostram respostas
- [ ] Filtros funcionam
- [ ] Exportar dados funciona

### Admin do Sistema (frontend)
- [ ] Dashboard geral funciona
- [ ] Gerenciar usuários funciona
- [ ] Criar usuário funciona
- [ ] Editar usuário funciona
- [ ] Deletar usuário funciona
- [ ] Configurar permissões funciona
- [ ] Link externo para JAPForm Interno funciona
- [ ] Configurações do sistema funcionam

### Fluxo Completo End-to-End
- [ ] Admin cria formulário no JAPForm Interno
- [ ] Admin configura campos e validações
- [ ] Admin adiciona setor ao formulário
- [ ] Admin publica formulário
- [ ] Usuário acessa JAPForm Público
- [ ] Usuário vê formulário na lista (organizado por setor)
- [ ] Usuário preenche formulário
- [ ] Validações funcionam em tempo real
- [ ] Usuário envia formulário
- [ ] Confirmação aparece
- [ ] Aprovador vê no Inbox do JAPForm Interno
- [ ] Aprovador visualiza detalhes da submissão
- [ ] Aprovador aprova submissão
- [ ] Status atualiza
- [ ] Admin vê estatísticas atualizadas no Dashboard

### Commit
- [ ] Commit: `test: validate complete app flow`

---

## Fase 9: Limpeza Final

### Deletar Código Antigo
- [ ] Deletar frontend/src/components/forms/FormBuilder.tsx
- [ ] Deletar frontend/src/components/forms/FieldPalette.tsx
- [ ] Deletar frontend/src/components/forms/FormCanvas.tsx
- [ ] Deletar frontend/src/components/forms/FieldProperties.tsx
- [ ] Deletar todos componentes de forms do frontend
- [ ] Deletar frontend/src/pages/FormBuilder.tsx
- [ ] Deletar frontend/src/pages/Sectors.tsx
- [ ] Deletar hooks não utilizados
- [ ] Deletar utils não utilizados

### Atualizar Documentação

#### README.md Principal
- [ ] Atualizar seção "Arquitetura"
- [ ] Atualizar tabela de aplicações
- [ ] Atualizar URLs e portas
- [ ] Atualizar descrições de cada app
- [ ] Atualizar comandos de início

#### README de Cada App
- [ ] dashboard-app/README.md - Documentar como JAPForm Interno
- [ ] submission-app/README.md - Documentar como JAPForm Público
- [ ] frontend/README.md - Documentar como Admin do Sistema

#### Documentos de Arquitetura
- [ ] ARQUITETURA_ECOSSISTEMA_JAPHUB.md - Atualizar diagrama
- [ ] PROJECT_STATUS_AND_CONTEXT.md - Atualizar status
- [ ] INTEGRACAO_APPS_JAPHUB.md - Atualizar fluxos

#### Criar Novos Documentos
- [ ] MIGRATION_HISTORY.md - Documentar esta migração
- [ ] ARCHITECTURE_DECISION.md - Justificar modelo JotForm

#### Atualizar Guias
- [ ] GUIA_RAPIDO_INICIO.md - Atualizar comandos
- [ ] COMO_INICIAR_FRONTEND.md - Atualizar para novos apps
- [ ] DOCUMENTATION_INDEX.md - Reorganizar índice

### Limpar Código
- [ ] Rodar lint no dashboard-app
- [ ] Rodar lint no submission-app
- [ ] Rodar lint no frontend
- [ ] Rodar lint no auth-app
- [ ] Corrigir warnings de lint
- [ ] Remover imports não utilizados
- [ ] Remover comentários antigos

### Commit
- [ ] Commit: `chore: remove old code and update docs`

---

## Fase 10: Merge e Deploy

### Criar PR
- [ ] Fazer commit final se necessário
- [ ] Push da branch
- [ ] Criar PR no GitHub

### PR no GitHub
- [ ] Título: "feat: Unificar apps JAPHub - Arquitetura JotForm"
- [ ] Descrição detalhada com resumo das mudanças
- [ ] Adicionar screenshots se possível
- [ ] Marcar reviewers
- [ ] Adicionar labels apropriadas

### Validação Final
- [ ] Code review aprovado
- [ ] Testes passando
- [ ] Sem conflitos com main
- [ ] Documentação aprovada

### Merge
- [ ] Merge para main
- [ ] Deletar branch feature após merge (se aprovar no review)

---

## Rollback Plan

Se algo der errado em qualquer fase:

```bash
# Voltar para branch main
git checkout main

# Deletar branch de feature
git branch -D feature/unify-japform-apps

# Todos os apps originais permanecem funcionais
```

---

## Notas Importantes

- ✅ Backend não precisa ser modificado (rotas públicas já existem)
- ✅ Copiar arquivos (não mover) para manter backup
- ✅ Testar cada fase antes de continuar
- ✅ Fazer commits frequentes
- ✅ Não deletar código do frontend até tudo funcionar

---

**Status Atual:** ✅ Fase 1 Completa - Branch criada, checklist criado


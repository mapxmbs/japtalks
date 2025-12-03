# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [1.1.0] - 2025-01-30

### Added
- **Gestão de Unidades de Despesa (Expense Units)**
  - Serviço `ExpenseUnitService` para CRUD completo de unidades de despesa
  - Página `ExpenseUnits` no sistema admin com busca e filtros
  - Modal `ExpenseUnitModal` para criar/editar unidades
  - Endpoints API para gestão de unidades de despesa
  - Integração com centros de custo

- **Processamento de Planilhas (Expense Items)**
  - Serviço `ExpenseItemService` para processar planilhas Excel
  - Identificação e extração de itens de despesa de planilhas
  - Suporte a múltiplos formatos de planilha
  - Validação de dados extraídos

- **Componente Autocomplete**
  - Componente `Autocomplete` reutilizável para busca e seleção
  - Integração com API para busca em tempo real
  - Suporte a filtragem e pesquisa por digitação

### Changed
- Melhorias na gestão de centros de custo
- Atualizações no schema Prisma para suporte a unidades de despesa
- Refatoração de modais no japfinance-app
- Melhorias na experiência do usuário em várias páginas

### Fixed
- Correções de validação em schemas do JAPFinance
- Melhorias no tratamento de erros em serviços

## [1.0.0] - 2025-01-30

### Added
- Sistema inicial JAPHub
- Sistema de autenticação com Google OAuth
- FormBuilder avançado com 18 tipos de campo
- Workflows de aprovação automatizados
- Sistema JAPFinance/JAPPay completo
  - Validação orçamentária automática
  - Gestão de centros de custo
  - Gestão de departamentos
  - Governança financeira
  - Compliance financeiro
  - Programação automática de pagamentos
- Sistema de permissões granular
- 3 aplicações frontend especializadas
  - Sistema Admin
  - Dashboard App
  - Submission App
  - Auth App
  - JAPFinance App
- API REST completa com 59+ rotas
- Documentação completa

[1.1.0]: https://github.com/marcosviniciusbrasil12/JAPHub/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/marcosviniciusbrasil12/JAPHub/releases/tag/v1.0.0


# CLAUDE.md — Instruções de Comportamento do Agente

## Commits Automáticos

**Sempre que uma implementação for concluída ou um plano for finalizado, realize o commit automaticamente.** Não espere ser solicitado.

### Quando commitar

Faça um commit após cada um destes eventos:

- Funcionalidade nova implementada (mesmo que parcial, se for um passo coerente)
- Bug corrigido
- Refatoração concluída
- Arquivo de configuração criado ou atualizado
- Dependência adicionada ou removida (`package.json`, `requirements.txt`, etc.)
- Migração de banco de dados criada
- Testes adicionados ou corrigidos
- Plano de execução finalizado e aplicado

### Como commitar

Execute sempre nesta sequência:

```bash
git add -A
git commit -m "<tipo>(<escopo>): <descrição objetiva no imperativo>"
```

### Padrão de mensagem (Conventional Commits)

```
<tipo>(<escopo>): <descrição curta em português ou inglês, imperativo>
```

**Tipos aceitos:**

| Tipo       | Quando usar                                              |
|------------|----------------------------------------------------------|
| `feat`     | Nova funcionalidade                                      |
| `fix`      | Correção de bug                                          |
| `refactor` | Mudança de código sem alterar comportamento externo      |
| `chore`    | Configuração, dependências, tooling                      |
| `test`     | Adição ou correção de testes                             |
| `docs`     | Documentação                                             |
| `style`    | Formatação, lint (sem mudança de lógica)                 |
| `perf`     | Melhoria de performance                                  |
| `ci`       | Pipelines, workflows de CI/CD                            |
| `build`    | Build, scripts, empacotamento                            |

**Exemplos de mensagens corretas:**

```
feat(auth): adiciona autenticação via OAuth2 com Google
fix(api): corrige erro 500 ao criar usuário sem e-mail
refactor(cart): extrai lógica de desconto para serviço separado
chore(deps): atualiza dependências para versões estáveis
test(products): adiciona testes unitários para filtro de preço
docs(readme): atualiza instruções de instalação
```

### Regras da mensagem

- Use **imperativo** na descrição: "adiciona", "corrige", "remove" — não "adicionado" ou "adicionando"
- Máximo **72 caracteres** na linha do título
- Escopo é opcional mas recomendado: use o módulo, rota ou componente afetado
- Não inclua ponto final no título

### Quando NÃO commitar

- No meio de uma implementação incompleta que quebraria o projeto
- Quando apenas arquivos gerados/temporários foram alterados (`.env.local`, `node_modules`, `__pycache__`, `dist/`, `build/`)
- Se o `.gitignore` ainda não cobre arquivos que não devem ser versionados — ajuste primeiro

### Verificação antes do commit

Antes de executar o commit, confirme:

```bash
git status        # ver o que será commitado
git diff --staged # revisar as mudanças
```

Se houver arquivos indesejados no stage, remova-os antes:

```bash
git reset HEAD <arquivo>
```

---

## Fluxo de trabalho esperado

1. Recebe a tarefa
2. Planeja e executa
3. **Commita automaticamente ao concluir cada etapa coerente**
4. Informa o commit realizado ao usuário (hash + mensagem)

Exemplo de output esperado ao finalizar uma tarefa:

```
✅ Implementado. Commit realizado:
   abc1234 feat(checkout): adiciona integração com gateway de pagamento Stripe
```

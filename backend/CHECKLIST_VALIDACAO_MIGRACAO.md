# Checklist de Validação - Migração Jotform → JAPFORM

## ✅ Implementações Concluídas

### 1. Backend - Conversão de Upload IDs para Signed URLs
- [x] Método `convertFileIdsToUrls()` implementado no `N8NService`
- [x] Conversão automática de IDs de arquivo para signed URLs (expiração: 7 dias)
- [x] Aplicado em campos de upload (`control_fileupload`, `control_signature`, `control_image`)
- [x] Payload N8N compatível com formato Jotform: `q{QID}_{nome}` e `{nome}` (ambos com arrays de URLs)

### 2. Backend - Validação de Checkbox Multi-Select
- [x] `SubmissionValidator` atualizado para suportar checkbox com opções (array de strings)
- [x] Mantida compatibilidade com checkbox simples (boolean)
- [x] Validação de opções selecionadas contra lista de opções permitidas

### 3. Backend - Tipos Nativos (datetime, time, geolocation, address)
- [x] Schema de validação (`schemas.ts`) atualizado com novos tipos
- [x] `FieldMapper` converte corretamente:
  - `control_datetime` → `datetime`
  - `control_time` → `time`
  - `control_geolocation` → `geolocation`
  - `control_address` → `address`
- [x] `SubmissionValidator` valida novos tipos:
  - `time`: formato HH:MM ou HH:MM:SS
  - `datetime`: formato ISO ou datetime-local
  - `geolocation`: objeto `{ lat, lng, accuracy? }`
  - `address`: string ou objeto estruturado

### 4. Backend - Casos Limítrofes do FieldMapper
- [x] `control_yesno` sempre gera opções `['Sim', 'Não']`
- [x] Warnings detalhados para campos sem opções
- [x] Processamento robusto de opções em múltiplos formatos (array, objeto, string com pipes)

### 5. Frontend - Tipos Atualizados
- [x] `dashboard-app/src/types/form.ts` atualizado com novos tipos
- [x] `submission-app/src/types/form.ts` atualizado com novos tipos
- [x] Propriedades específicas adicionadas:
  - `includeTime`, `timeFormat` (datetime/time)
  - `minDate`, `maxDate` (date/datetime)
  - `autoCapture`, `allowManualInput` (geolocation)
  - `signatureWidth`, `signatureHeight` (signature)

### 6. Testes Unitários
- [x] `fieldMapper.test.ts`: 12 casos de teste
  - Conversão de tipos básicos
  - Conversão de datetime, time, geolocation, address
  - Processamento de opções (array, string com pipes)
  - Campos yes/no
  - Checkbox multi-select
  - Campos ignorados (pagebreak, button, captcha)
- [x] `conditionalLogicConverter.test.ts`: 6 casos de teste
  - Lógica condicional simples
  - Mapeamento de operadores
  - Múltiplos campos dependentes
  - Campos não encontrados
- [x] `n8nService.test.ts`: 5 casos de teste
  - Conversão de IDs de arquivo em signed URLs
  - Checkbox multi-select
  - Tratamento de erros

## 🧪 Checklist Manual de Validação End-to-End

### Pré-requisitos
1. Backend rodando com variáveis de ambiente configuradas:
   - `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`
   - Bucket `files` criado no Supabase Storage
2. Dashboard-app rodando
3. Submission-app rodando
4. Webhook N8N configurado e acessível

### Passo 1: Importar Formulário do Jotform
1. [ ] Acessar Dashboard → **Migração Jotform**
2. [ ] Inserir API Key do Jotform
3. [ ] Testar conexão (deve retornar sucesso)
4. [ ] Listar formulários
5. [ ] Selecionar um formulário com os seguintes tipos de campo:
   - [ ] Checkbox com múltiplas opções
   - [ ] Campo de upload de arquivo
   - [ ] Lógica condicional (show/hide)
   - [ ] Yes/No (se disponível)
   - [ ] DateTime ou Time (se disponível)
6. [ ] Importar formulário
7. [ ] Verificar logs do backend:
   ```
   ✅ Campos convertidos
   ✅ Opções processadas
   ✅ Lógica condicional aplicada
   ✅ Integrações importadas
   ```

### Passo 2: Verificar Formulário Importado
1. [ ] Acessar Dashboard → **Meus Formulários**
2. [ ] Abrir o formulário importado
3. [ ] Verificar campos:
   - [ ] Labels corretos
   - [ ] Tipos corretos (datetime, time, checkbox multi, etc.)
   - [ ] Opções presentes (para select/radio/checkbox)
   - [ ] Campo yes/no tem opções "Sim" e "Não"
4. [ ] Verificar lógica condicional:
   - [ ] Campos com dependências têm ícone de lógica condicional
   - [ ] Regras estão corretas
5. [ ] Verificar integrações:
   - [ ] Webhook N8N configurado
   - [ ] URL do webhook está correta

### Passo 3: Submeter Formulário (Submission-app)
1. [ ] Acessar submission-app com URL do formulário
2. [ ] Preencher campos:
   - [ ] Checkbox: selecionar **múltiplas opções** (ex: "Opção 1", "Opção 3")
   - [ ] Upload: enviar **1 ou mais arquivos**
   - [ ] DateTime (se disponível): selecionar data e hora
   - [ ] Time (se disponível): selecionar horário
   - [ ] Testar lógica condicional: preencher campo que ativa show/hide
3. [ ] Submeter formulário
4. [ ] Verificar resposta:
   - [ ] Submissão bem-sucedida
   - [ ] Sem erros de validação

### Passo 4: Validar Payload Recebido no N8N
1. [ ] Acessar N8N → Workflow com webhook
2. [ ] Verificar último payload recebido
3. [ ] **Validar formato Jotform-like:**
   - [ ] Campos no formato `q{QID}_{nomeCampo}` (ex: `q5_motorista`)
   - [ ] Checkbox multi: array de strings (ex: `["Opção 1", "Opção 3"]`)
   - [ ] Upload: **array de URLs** (não IDs!)
     ```json
     {
       "q10_arquivo": ["https://....supabase.co/storage/v1/object/sign/files/..."],
       "arquivo": ["https://....supabase.co/storage/v1/object/sign/files/..."]
     }
     ```
   - [ ] URLs dos arquivos são acessíveis (clicar e verificar)
   - [ ] Data/hora em formato correto
4. [ ] Verificar campos extras:
   - [ ] `formID`, `submissionID`, `formTitle`
   - [ ] `rawRequest` (JSON stringificado com todos os dados)
   - [ ] `pretty` (resumo legível)

### Passo 5: Validar Backend Logs
1. [ ] Verificar logs do backend durante a submissão:
   ```
   📝 Validação de submissão concluída
   ✅ Webhook N8N enviado com sucesso
   ```
2. [ ] Verificar logs específicos de conversão de arquivos:
   ```
   📥 Signed URL gerada com sucesso
   Campo de upload processado: {nome}
   ```

### Passo 6: Testes Adicionais (Opcional)
1. [ ] **Testar com múltiplos arquivos:**
   - Upload de 2+ arquivos
   - Verificar que N8N recebe array com múltiplas URLs
2. [ ] **Testar checkbox vazio:**
   - Não selecionar nenhuma opção
   - Verificar que backend aceita array vazio `[]`
3. [ ] **Testar datetime/time:**
   - Preencher com diferentes formatos
   - Verificar validação e payload
4. [ ] **Testar lógica condicional:**
   - Preencher campo que oculta outro campo
   - Verificar que campo oculto não é enviado

## 🐛 Problemas Conhecidos e Soluções

### Problema: Arquivos não geram signed URLs
**Solução:**
- Verificar que `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` estão configurados
- Verificar que bucket `files` existe no Supabase Storage
- Verificar que arquivos foram salvos no Supabase (não apenas localmente)

### Problema: Checkbox não aceita múltiplas seleções
**Solução:**
- Verificar que o campo tem `options` definidas no schema
- Se não tiver options, será tratado como checkbox simples (boolean)

### Problema: Yes/No não tem opções
**Solução:**
- Verificar logs de importação - deve mostrar "Campo yes/no detectado com opções padrão"
- Se não aparecer, o tipo do campo no Jotform pode não ser `control_yesno`

### Problema: N8N não recebe payload
**Solução:**
- Testar webhook manualmente: `curl -X POST https://seu-n8n.com/webhook -H "Content-Type: application/json" -d '{"test": true}'`
- Verificar que integração N8N está ativa no formulário
- Verificar logs do backend para erros de conexão

## 📊 Métricas de Sucesso

- [ ] **100% dos campos importados** (exceto pagebreak, button, captcha)
- [ ] **Opções preservadas** para select/radio/checkbox
- [ ] **Lógica condicional funcional** (show/hide)
- [ ] **Integrações funcionais** (webhook N8N com payload correto)
- [ ] **Uploads como URLs** (não IDs)
- [ ] **Checkbox multi-select validado corretamente**
- [ ] **Novos tipos (datetime, time) suportados**

## 🎉 Conclusão

Após completar este checklist, a migração Jotform → JAPFORM estará 100% validada e funcional!

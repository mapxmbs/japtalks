# Debug de Integrações N8N

## Como Verificar se a Integração Está Funcionando

### 1. Verificar Configuração da Integração

Certifique-se de que:
- ✅ A integração está **ativa** (toggle verde no FormBuilder)
- ✅ O evento **'submission'** está marcado na lista de eventos
- ✅ O **webhook URL** está configurado corretamente
- ✅ O **método HTTP** está correto (geralmente POST)

### 2. Verificar Logs do Backend

Quando você submete um formulário, você deve ver logs como:

```
info: 🔗 Executando integrações de submissão
info: 📋 Integrações encontradas
info: 🚀 Executando integração
info: 🔗 Executando integração N8N
info: ✅ Webhook N8N enviado com sucesso
```

Se você não ver esses logs, verifique:
- Se a integração está realmente salva no banco de dados
- Se o `formId` da integração corresponde ao ID do formulário submetido

### 3. Verificar no Banco de Dados

Execute esta query no Supabase para verificar a integração:

```sql
SELECT 
  id,
  form_id,
  type,
  config,
  is_active,
  created_at
FROM form_integrations
WHERE form_id = 'SEU_FORM_ID_AQUI';
```

Verifique se:
- `is_active` é `true`
- `config->>'events'` contém `'submission'` (ou `config->'events'` é um array que inclui 'submission')
- `config->>'webhookUrl'` está preenchido

### 4. Testar Manualmente

Você pode testar a integração manualmente usando o botão de teste no FormBuilder. Se o teste funcionar mas a submissão não, o problema pode estar em:
- A forma como os dados estão sendo passados
- Algum erro silencioso durante a execução

### 5. Problemas Comuns

#### Integração não está sendo executada
- Verifique se `isActive` é `true`
- Verifique se o evento 'submission' está no array `events`
- Verifique os logs do backend para erros

#### Webhook não está sendo enviado
- Verifique se o webhook URL está correto
- Verifique se o N8N está rodando e o workflow está ativo
- Verifique se há firewall bloqueando a conexão

#### Erro silencioso
- Os logs agora mostram mais detalhes
- Verifique o console do backend para mensagens de erro

## Próximos Passos

Se ainda não funcionar após verificar tudo acima, compartilhe:
1. Os logs do backend quando você submete o formulário
2. A configuração da integração (sem mostrar o webhook URL completo por segurança)
3. O resultado da query SQL acima

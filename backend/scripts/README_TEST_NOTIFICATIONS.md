# Script de Teste Automatizado - Sistema de Notificações

## 📋 Descrição

Este script testa automaticamente todas as funcionalidades do sistema de notificações do JAPPAY, incluindo:

- ✅ Criação de notificações individuais
- ✅ Criação de notificações em lote
- ✅ Listagem de notificações (todas, não lidas, por tipo)
- ✅ Contagem de notificações não lidas
- ✅ Marcar notificação como lida (individual e todas)
- ✅ Deletar notificações
- ✅ Diferentes tipos de notificação (info, success, warning, error, action)

## 🚀 Como Usar

### Opção 1: Usando npm script (recomendado)

```bash
cd backend
npm run test:notifications [userId]
```

### Opção 2: Executar diretamente com ts-node

```bash
cd backend
npx ts-node scripts/test-notifications.ts [userId]
```

### Parâmetros

- `userId` (opcional): ID do usuário para testar. Se não fornecido, o script usará o primeiro usuário encontrado no banco de dados.

## 📝 Exemplos

### Testar com usuário específico

```bash
npm run test:notifications 47de0d24-3afd-48ad-b713-2a0b0f35111a
```

### Testar com primeiro usuário do banco

```bash
npm run test:notifications
```

## ✅ O que o script faz

1. **Cria notificações de teste** de diferentes tipos
2. **Lista todas as notificações** do usuário
3. **Filtra notificações** (não lidas, por tipo)
4. **Conta notificações não lidas**
5. **Marca notificações como lidas** (individual e todas)
6. **Deleta notificações de teste**
7. **Gera um relatório** com os resultados

## 📊 Saída do Script

O script exibe:

- ✅ Testes que passaram (verde)
- ❌ Testes que falharam (vermelho)
- 📊 Estatísticas e contagens
- 📈 Resumo final com taxa de sucesso

### Exemplo de Saída

```
🚀 Iniciando testes do sistema de notificações...
👤 Usuário de teste: 47de0d24-3afd-48ad-b713-2a0b0f35111a

🧪 Testando: Criar notificação individual...
✅ Criar notificação individual - PASSOU

🧪 Testando: Listar todas as notificações...
   📊 Total de notificações encontradas: 15
✅ Listar todas as notificações - PASSOU

...

============================================================
📊 RESUMO DOS TESTES
============================================================

Total de testes: 10
✅ Passou: 10
❌ Falhou: 0
📈 Taxa de sucesso: 100.0%

============================================================
```

## 🔧 Pré-requisitos

- Backend configurado e conectado ao banco de dados
- Variáveis de ambiente configuradas (`.env`)
- Prisma Client gerado (`npm run db:generate`)
- Usuário válido no banco de dados

## 🐛 Troubleshooting

### Erro: "Nenhum usuário encontrado no banco de dados"

**Solução:** Forneça um `userId` como argumento:
```bash
npm run test:notifications SEU_USER_ID_AQUI
```

### Erro: "Usuário com ID xxx não encontrado"

**Solução:** Verifique se o ID do usuário está correto. Você pode listar usuários com:
```bash
npx prisma studio
```

### Erro: "Erro ao conectar ao banco de dados"

**Solução:** 
1. Verifique se o banco está rodando
2. Verifique as variáveis de ambiente em `.env`
3. Execute `npm run db:generate` para gerar o Prisma Client

## 📝 Notas

- O script **limpa automaticamente** as notificações de teste criadas
- Notificações criadas por outros processos **não são afetadas**
- O script pode ser executado múltiplas vezes sem problemas
- Todos os testes são **idempotentes** (podem ser executados repetidamente)

## 🎯 Próximos Passos

Após executar o script:

1. ✅ Se todos os testes passarem: Sistema está funcionando corretamente
2. ❌ Se algum teste falhar: Verificar logs e corrigir o problema
3. 📊 Analisar o relatório para identificar possíveis melhorias

## 🔗 Arquivos Relacionados

- `backend/src/services/notificationService.ts` - Serviço de notificações
- `backend/src/routes/notifications.ts` - Rotas da API
- `TESTES_NOTIFICACOES.md` - Checklist manual de testes
- `GUIA_TESTES_RAPIDO.md` - Guia rápido de testes manuais


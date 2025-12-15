# Configuração do Vercel para japfinance-app

## ⚠️ IMPORTANTE: Configuração do Root Directory

Para que o build funcione corretamente no Vercel, você **DEVE** configurar o **Root Directory** nas configurações do projeto:

1. Acesse o Vercel Dashboard
2. Vá em **Settings** > **General**
3. Em **Root Directory**, selecione: `japfinance-app`
4. Salve as alterações

## Por que isso é necessário?

O projeto está em um monorepo, e o Vercel precisa saber qual diretório contém o `package.json` e o código fonte do app.

Sem essa configuração, o Vercel tentará instalar dependências no diretório raiz, causando erros como:
- `Cannot find module 'recharts'`
- `Cannot find module 'react'`
- Outros erros de módulos não encontrados

## Variáveis de Ambiente Necessárias

Configure as seguintes variáveis no Vercel:

```env
VITE_API_BASE_URL=https://seu-backend.up.railway.app/api
VITE_GOOGLE_CLIENT_ID=seu-google-client-id
VITE_ENVIRONMENT=production
```











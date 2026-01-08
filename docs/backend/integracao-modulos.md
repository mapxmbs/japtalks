# 📦 Guia de Integração de Módulos - Backend JapHub

**Última atualização:** Jan/2025  
**Versão:** 1.0

> **📌 Este guia é sobre módulos de BACKEND (rotas/serviços de API).**  
> Para informações sobre módulos frontend (apps React), consulte `docs/architecture/overview.md`.

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Estrutura de Arquivos](#estrutura-de-arquivos)
3. [Passo a Passo](#passo-a-passo)
4. [Exemplo Completo: Módulo Comercial](#exemplo-completo-módulo-comercial)
5. [Integração com Banco de Dados](#integração-com-banco-de-dados)
6. [Sistema de Permissões](#sistema-de-permissões)
7. [Boas Práticas](#boas-práticas)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 Visão Geral

Este guia explica como criar e integrar **novos módulos de backend** ao JapHub. 

### ⚠️ Importante: Diferença entre Módulos Frontend e Backend

O **JapHub** é a plataforma completa, composta por:

#### 📱 **Módulos Frontend (Apps)**
São aplicações React separadas, cada uma com seu próprio frontend:

- **`sistema_admin`** (porta 3000) - Sistema Administrativo
- **`submission-app`** (porta 5174) - JapForm Público (preencher formulários)
- **`dashboard-app`** (porta 5173) - JapForm Interno (criar/gerir formulários)
- **`japfinance-app`** (porta 5176) - JAPFinance (contas a pagar)
- **`auth-app`** (porta 5175) - Autenticação e seletor de módulos

> **Nota:** Para criar novos módulos frontend (apps), consulte a documentação de arquitetura em `docs/architecture/overview.md`.

#### 🔧 **Módulos Backend (Este Guia)**
São funcionalidades de API que podem ser consumidas pelos apps frontend:

- **Rotas API** (`/api/{modulo}/*`)
- **Serviços** (lógica de negócio)
- **Validações** (schemas Zod)
- **Modelos de banco** (Prisma, se necessário)
- **Permissões** (opcional, se usar sistema de permissões por módulo)

### O que é um módulo de backend?

Um módulo de backend no JapHub consiste em:
- **Rotas API** (`/api/{modulo}/*`) - Endpoints HTTP
- **Serviços** (lógica de negócio) - Classes com métodos estáticos
- **Validações** (schemas Zod) - Validação de entrada
- **Modelos de banco** (Prisma, se necessário) - Estrutura de dados
- **Permissões** (opcional) - Controle de acesso

### Módulos Backend Existentes

#### 🔧 Módulos de Infraestrutura (Core)
Estes módulos são parte da base da plataforma:

- `auth` - Autenticação e autorização (JWT, Google OAuth)
- `forms` - CRUD de formulários
- `submissions` - CRUD de submissões de formulários
- `users` - Gestão de usuários
- `sectors` - Gestão de setores
- `permissions` - Sistema de permissões
- `module-permissions` - Permissões por módulo
- `public` - API pública para submissão de formulários
- `dashboard` - Endpoints do dashboard administrativo
- `audit` - Logs de auditoria

#### 📦 Módulos de Domínio (Business)
Estes são módulos específicos de negócio que podem ser expandidos:

- `japfinance` - Módulo financeiro (pagamentos, orçamentos, compliance)
- `governance` - Governança e políticas de liquidez
- `notifications` - Sistema de notificações em tempo real
- `cost-centers` - Centros de custo e despesas
- `files` - Upload e gerenciamento de arquivos
- `approvals` - Sistema de aprovações e workflows

> **Nota:** Existem serviços para `vehicle` (veículos e manutenção) em `services/vehicle/`, mas as rotas ainda não estão registradas no `index.ts`. Quando forem registradas, este será um novo módulo de domínio.

### Quando criar um novo módulo de backend?

Crie um novo módulo de backend quando:
- ✅ Você precisa de novas funcionalidades que não existem
- ✅ A funcionalidade é grande o suficiente para justificar um módulo separado
- ✅ Diferentes equipes vão trabalhar em módulos diferentes (ex: Comercial, Logística, RH)
- ✅ Você quer isolar a lógica de negócio de um domínio específico

**Exemplo:** Se você vai criar um módulo "Comercial" com funcionalidades de vendas, clientes e produtos, você criaria:
- Backend: `/api/comercial/*` (este guia)
- Frontend: `comercial-app/` (app React separado, se necessário)

---

## 🔗 Relação entre Módulos Backend e Frontend

### Fluxo de Integração

```
┌─────────────────┐
│  Frontend App    │  (ex: comercial-app)
│  (React/Vite)   │
└────────┬────────┘
         │ HTTP Requests
         │ (fetch/axios)
         ▼
┌─────────────────┐
│  Backend API    │  (ex: /api/comercial/*)
│  (Express)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   PostgreSQL    │
│   (via Prisma)  │
└─────────────────┘
```

### Exemplo Prático: Módulo Comercial

Se você criar um módulo "Comercial":

1. **Backend** (este guia):
   - Criar `backend/src/routes/comercial.ts`
   - Criar `backend/src/services/comercial/comercialService.ts`
   - Registrar em `backend/src/index.ts`
   - Resultado: Endpoints `/api/comercial/*` disponíveis

2. **Frontend** (se necessário):
   - Criar `comercial-app/` (nova aplicação React)
   - Consumir endpoints `/api/comercial/*`
   - Registrar no `auth-app` para aparecer no seletor de módulos

### Quando criar um app frontend separado?

Crie um app frontend separado quando:
- ✅ O módulo tem uma interface complexa e específica
- ✅ O módulo precisa de sua própria navegação/rotas
- ✅ O módulo será usado por um público específico (ex: equipe comercial)
- ✅ Você quer isolar o código frontend do módulo

**Alternativa:** Você pode também adicionar rotas/páginas em um app existente (ex: `dashboard-app`) se a funcionalidade for pequena ou relacionada.

---

## 📁 Estrutura de Arquivos

Para um novo módulo chamado `comercial`, a estrutura deve ser:

```
backend/src/
├── routes/
│   └── comercial.ts                    # Rotas HTTP do módulo
├── services/
│   └── comercial/
│       ├── comercialService.ts         # Serviço principal
│       └── index.ts                    # Exportações (opcional)
└── validation/
    └── comercialSchemas.ts             # Validações Zod
```

**Obrigatório (se precisar de banco de dados):**
```
backend/prisma/
└── migrations/
    └── XXXX_add_comercial_tables.sql   # Migração do Prisma
```

---

## 🚀 Passo a Passo

### Passo 1: Criar o Serviço

O serviço contém toda a lógica de negócio do módulo.

**Arquivo:** `backend/src/services/comercial/comercialService.ts`

```typescript
import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

// Interfaces de entrada
export interface CreateVendaInput {
  clienteId: string;
  produtoId: string;
  quantidade: number;
  valorUnitario: number;
  observacoes?: string;
}

export interface UpdateVendaInput {
  quantidade?: number;
  valorUnitario?: number;
  observacoes?: string;
}

export interface ListVendasInput {
  clienteId?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

// Classe do serviço
export class ComercialService {
  /**
   * Criar uma nova venda
   */
  static async createVenda(input: CreateVendaInput, userId: string) {
    try {
      const valorTotal = input.quantidade * input.valorUnitario;

      const venda = await prisma.venda.create({
        data: {
          clienteId: input.clienteId,
          produtoId: input.produtoId,
          quantidade: input.quantidade,
          valorUnitario: input.valorUnitario,
          valorTotal,
          observacoes: input.observacoes ?? null,
          createdBy: userId,
        },
        include: {
          cliente: {
            select: {
              id: true,
              nome: true,
              email: true,
            },
          },
          produto: {
            select: {
              id: true,
              nome: true,
              codigo: true,
            },
          },
        },
      });

      logger.info('✅ Venda criada', {
        vendaId: venda.id,
        clienteId: input.clienteId,
        valorTotal,
      });

      return venda;
    } catch (error: any) {
      logger.error('❌ Erro ao criar venda:', error);
      throw error;
    }
  }

  /**
   * Listar vendas com filtros e paginação
   */
  static async listVendas(input: ListVendasInput, userId?: string) {
    try {
      const page = input.page ?? 1;
      const limit = input.limit ?? 50;
      const skip = (page - 1) * limit;

      const where: Prisma.VendaWhereInput = {};

      if (input.clienteId) {
        where.clienteId = input.clienteId;
      }

      if (input.startDate || input.endDate) {
        where.createdAt = {};
        if (input.startDate) {
          where.createdAt.gte = input.startDate;
        }
        if (input.endDate) {
          where.createdAt.lte = input.endDate;
        }
      }

      // Se não for admin, filtrar apenas vendas do usuário
      // (ajustar conforme regra de negócio)
      // if (userId && !isAdmin) {
      //   where.createdBy = userId;
      // }

      const [vendas, total] = await prisma.$transaction([
        prisma.venda.findMany({
          where,
          include: {
            cliente: {
              select: {
                id: true,
                nome: true,
                email: true,
              },
            },
            produto: {
              select: {
                id: true,
                nome: true,
                codigo: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          skip,
          take: limit,
        }),
        prisma.venda.count({ where }),
      ]);

      return {
        data: vendas,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      logger.error('❌ Erro ao listar vendas:', error);
      throw error;
    }
  }

  /**
   * Buscar venda por ID
   */
  static async getVendaById(id: string) {
    try {
      const venda = await prisma.venda.findUnique({
        where: { id },
        include: {
          cliente: {
            select: {
              id: true,
              nome: true,
              email: true,
              telefone: true,
            },
          },
          produto: {
            select: {
              id: true,
              nome: true,
              codigo: true,
              preco: true,
            },
          },
        },
      });

      if (!venda) {
        throw new Error('Venda não encontrada');
      }

      return venda;
    } catch (error: any) {
      logger.error('❌ Erro ao buscar venda:', error);
      throw error;
    }
  }

  /**
   * Atualizar venda
   */
  static async updateVenda(id: string, input: UpdateVendaInput, userId: string) {
    try {
      const vendaExistente = await prisma.venda.findUnique({
        where: { id },
      });

      if (!vendaExistente) {
        throw new Error('Venda não encontrada');
      }

      const updateData: Prisma.VendaUpdateInput = {};

      if (input.quantidade !== undefined) {
        updateData.quantidade = input.quantidade;
      }

      if (input.valorUnitario !== undefined) {
        updateData.valorUnitario = input.valorUnitario;
      }

      if (input.observacoes !== undefined) {
        updateData.observacoes = input.observacoes;
      }

      // Recalcular valor total se quantidade ou valor unitário mudaram
      if (input.quantidade !== undefined || input.valorUnitario !== undefined) {
        const quantidade = input.quantidade ?? vendaExistente.quantidade;
        const valorUnitario = input.valorUnitario ?? vendaExistente.valorUnitario;
        updateData.valorTotal = quantidade * valorUnitario;
      }

      const venda = await prisma.venda.update({
        where: { id },
        data: updateData,
        include: {
          cliente: {
            select: {
              id: true,
              nome: true,
              email: true,
            },
          },
          produto: {
            select: {
              id: true,
              nome: true,
              codigo: true,
            },
          },
        },
      });

      logger.info('✅ Venda atualizada', {
        vendaId: id,
        updatedBy: userId,
      });

      return venda;
    } catch (error: any) {
      logger.error('❌ Erro ao atualizar venda:', error);
      throw error;
    }
  }

  /**
   * Deletar venda
   */
  static async deleteVenda(id: string, userId: string) {
    try {
      const venda = await prisma.venda.findUnique({
        where: { id },
      });

      if (!venda) {
        throw new Error('Venda não encontrada');
      }

      await prisma.venda.delete({
        where: { id },
      });

      logger.info('✅ Venda deletada', {
        vendaId: id,
        deletedBy: userId,
      });

      return { success: true };
    } catch (error: any) {
      logger.error('❌ Erro ao deletar venda:', error);
      throw error;
    }
  }
}
```

### Passo 2: Criar Validações (Schemas Zod)

**Arquivo:** `backend/src/validation/comercialSchemas.ts`

```typescript
import { z } from 'zod';

// Schema para criar venda
export const CreateVendaSchema = z.object({
  clienteId: z.string().uuid('ID do cliente inválido'),
  produtoId: z.string().uuid('ID do produto inválido'),
  quantidade: z.coerce.number().positive('Quantidade deve ser maior que zero'),
  valorUnitario: z.coerce.number().positive('Valor unitário deve ser maior que zero'),
  observacoes: z.string().max(500, 'Observações muito longas').optional(),
});

// Schema para atualizar venda
export const UpdateVendaSchema = z.object({
  quantidade: z.coerce.number().positive('Quantidade deve ser maior que zero').optional(),
  valorUnitario: z.coerce.number().positive('Valor unitário deve ser maior que zero').optional(),
  observacoes: z.string().max(500, 'Observações muito longas').optional(),
});

// Schema para listar vendas
export const ListVendasSchema = z.object({
  clienteId: z.string().uuid('ID do cliente inválido').optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
```

### Passo 3: Criar Rotas

**Arquivo:** `backend/src/routes/comercial.ts`

```typescript
import { Router, Request, Response } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';
import {
  ComercialService,
  CreateVendaInput,
  UpdateVendaInput,
  ListVendasInput,
} from '../services/comercial/comercialService';
import {
  CreateVendaSchema,
  UpdateVendaSchema,
  ListVendasSchema,
} from '../validation/comercialSchemas';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

const router = Router();

// Aplicar autenticação em todas as rotas
router.use(authenticateToken);

// Helper para formatar erros do Zod
const formatZodError = (error: any) => {
  return error.issues?.map((issue: any) => ({
    path: issue.path.join('.'),
    message: issue.message,
  })) ?? [{ message: 'Payload inválido' }];
};

// ===== ROTAS DE VENDAS =====

// GET /api/comercial/vendas
router.get('/vendas', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = ListVendasSchema.safeParse(req.query);
    
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Parâmetros inválidos',
        errors: formatZodError(parseResult.error),
      });
    }

    const userId = req.user?.id;
    const result = await ComercialService.listVendas(parseResult.data, userId);

    return res.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    logger.error('Erro ao listar vendas:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar vendas',
      error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined,
    });
  }
});

// GET /api/comercial/vendas/:id
router.get('/vendas/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da venda é obrigatório',
      });
    }

    const venda = await ComercialService.getVendaById(id);

    return res.json({
      success: true,
      data: venda,
    });
  } catch (error: any) {
    logger.error('Erro ao buscar venda:', error);
    
    if (error.message === 'Venda não encontrada') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar venda',
    });
  }
});

// POST /api/comercial/vendas
router.post('/vendas', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const parseResult = CreateVendaSchema.safeParse(req.body);
    
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para criação da venda',
        errors: formatZodError(parseResult.error),
      });
    }

    const venda = await ComercialService.createVenda(parseResult.data, req.user.id);

    return res.status(201).json({
      success: true,
      data: venda,
    });
  } catch (error: any) {
    logger.error('Erro ao criar venda:', error);
    
    // Tratar erros específicos do Prisma
    if (error?.code && error.code.startsWith('P')) {
      return res.status(400).json({
        success: false,
        message: 'Erro ao processar dados no banco de dados. Verifique os dados informados.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno ao criar venda',
      error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined,
    });
  }
});

// PUT /api/comercial/vendas/:id
router.put('/vendas/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da venda é obrigatório',
      });
    }

    const parseResult = UpdateVendaSchema.safeParse(req.body);
    
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para atualização da venda',
        errors: formatZodError(parseResult.error),
      });
    }

    const venda = await ComercialService.updateVenda(id, parseResult.data, req.user.id);

    return res.json({
      success: true,
      data: venda,
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar venda:', error);
    
    if (error.message === 'Venda não encontrada') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno ao atualizar venda',
    });
  }
});

// DELETE /api/comercial/vendas/:id
router.delete('/vendas/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da venda é obrigatório',
      });
    }

    await ComercialService.deleteVenda(id, req.user.id);

    return res.json({
      success: true,
      message: 'Venda deletada com sucesso',
    });
  } catch (error: any) {
    logger.error('Erro ao deletar venda:', error);
    
    if (error.message === 'Venda não encontrada') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Erro interno ao deletar venda',
    });
  }
});

export default router;
```

### Passo 4: Registrar no index.ts

**Arquivo:** `backend/src/index.ts`

Adicione o import no topo do arquivo:

```typescript
// ... outros imports
import comercialRoutes from './routes/comercial';
```

E registre a rota no Express (após as outras rotas):

```typescript
// ... outras rotas
app.use('/api/comercial', comercialRoutes); // Módulo Comercial
```

Atualize também o health check (opcional):

```typescript
app.get('/api/health', (_req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      database: 'Connected',
      apis: {
        // ... outras APIs
        comercial: '/api/comercial',
      }
    }
  });
});
```

E atualize a rota de fallback:

```typescript
app.all('*', (req, res) => {
  // ...
  res.status(404).json({
    success: false,
    message: 'Rota não encontrada',
    path: req.path,
    method: req.method,
    availableRoutes: [
      // ... outras rotas
      '/api/comercial',
    ]
  });
});
```

---

## 💾 Integração com Banco de Dados

### Criar Modelos no Prisma

**Arquivo:** `backend/prisma/schema.prisma`

Adicione os modelos necessários:

```prisma
// ===== MÓDULO COMERCIAL =====

model Cliente {
  id        String   @id @default(uuid())
  nome      String   @map("nome")
  email     String?  @map("email")
  telefone  String?  @map("telefone")
  cpfCnpj   String?  @map("cpf_cnpj")
  endereco  String?  @map("endereco")
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  vendas Venda[]

  @@map("clientes")
}

model Produto {
  id          String   @id @default(uuid())
  nome        String   @map("nome")
  codigo      String   @unique @map("codigo")
  descricao   String?  @map("descricao")
  preco       Decimal  @db.Decimal(10, 2) @map("preco")
  estoque     Int      @default(0) @map("estoque")
  ativo       Boolean  @default(true) @map("ativo")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  vendas Venda[]

  @@map("produtos")
}

model Venda {
  id            String    @id @default(uuid())
  clienteId     String    @map("cliente_id")
  produtoId     String    @map("produto_id")
  quantidade    Int       @map("quantidade")
  valorUnitario Decimal   @db.Decimal(10, 2) @map("valor_unitario")
  valorTotal    Decimal   @db.Decimal(10, 2) @map("valor_total")
  observacoes   String?   @map("observacoes")
  createdBy     String    @map("created_by")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")

  cliente Cliente @relation(fields: [clienteId], references: [id], onDelete: Restrict)
  produto Produto @relation(fields: [produtoId], references: [id], onDelete: Restrict)

  @@index([clienteId])
  @@index([produtoId])
  @@index([createdAt])
  @@map("vendas")
}
```

### Criar Migração

```bash
cd backend
npx prisma migrate dev --name add_comercial_module
```

Ou crie manualmente em `backend/prisma/migrations/`:

```sql
-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "telefone" TEXT,
    "cpf_cnpj" TEXT,
    "endereco" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "descricao" TEXT,
    "preco" DECIMAL(10,2) NOT NULL,
    "estoque" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendas" (
    "id" TEXT NOT NULL,
    "cliente_id" TEXT NOT NULL,
    "produto_id" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "valor_unitario" DECIMAL(10,2) NOT NULL,
    "valor_total" DECIMAL(10,2) NOT NULL,
    "observacoes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "produtos_codigo_key" ON "produtos"("codigo");

-- CreateIndex
CREATE INDEX "vendas_cliente_id_idx" ON "vendas"("cliente_id");

-- CreateIndex
CREATE INDEX "vendas_produto_id_idx" ON "vendas"("produto_id");

-- CreateIndex
CREATE INDEX "vendas_created_at_idx" ON "vendas"("created_at");

-- AddForeignKey
ALTER TABLE "vendas" ADD CONSTRAINT "vendas_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendas" ADD CONSTRAINT "vendas_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
```

### Gerar Prisma Client

```bash
cd backend
npx prisma generate
```

---

## 🔐 Sistema de Permissões

### Opção 1: Permissões por Role (Simples)

Use o middleware `requireRole` nas rotas:

```typescript
import { requireRole } from '../middleware/auth';

// Apenas admins podem deletar
router.delete('/vendas/:id', requireRole(['admin']), async (req, res) => {
  // ...
});

// Admins e gerentes podem atualizar
router.put('/vendas/:id', requireRole(['admin', 'gerente']), async (req, res) => {
  // ...
});
```

### Opção 2: Permissões por Módulo (Avançado)

Se o módulo precisar de permissões granulares (como o `japfinance`), siga o padrão:

1. **Adicionar campos no schema Prisma:**

```prisma
model ModulePermission {
  // ... campos existentes
  canAccessComercial Boolean @default(false) @map("can_access_comercial")
  canCreateVendas    Boolean @default(false) @map("can_create_vendas")
  canViewAllVendas   Boolean @default(false) @map("can_view_all_vendas")
  // ...
}
```

2. **Criar middleware customizado:**

```typescript
// backend/src/middleware/comercialPermission.ts
import { Request, Response, NextFunction } from 'express';
import { ModulePermissionService } from '../services/modulePermissionService';
import { AuthRequest } from './auth';

export const requireComercialAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authReq = req as AuthRequest;
  
  if (!authReq.user?.id) {
    return res.status(401).json({
      success: false,
      message: 'Usuário não autenticado',
    });
  }

  const permission = await ModulePermissionService.getUserModulePermissions(
    authReq.user.id,
    'comercial' // nome do módulo
  );
  
  const isAdmin = authReq.user.role === 'admin';
  const canAccess = isAdmin || (permission?.canAccessComercial === true);

  if (!canAccess) {
    return res.status(403).json({
      success: false,
      message: 'Acesso negado ao módulo comercial',
    });
  }

  next();
};
```

3. **Usar nas rotas:**

```typescript
import { requireComercialAccess } from '../middleware/comercialPermission';

router.use(requireComercialAccess); // Aplicar em todas as rotas do módulo
```

---

## ✅ Boas Práticas

### 1. Tratamento de Erros

Sempre trate erros adequadamente:

```typescript
try {
  // código
} catch (error: any) {
  logger.error('Erro ao processar:', error);
  
  // Erros específicos do Prisma
  if (error?.code && error.code.startsWith('P')) {
    return res.status(400).json({
      success: false,
      message: 'Erro ao processar dados no banco de dados',
    });
  }
  
  // Erros de negócio
  if (error.message) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
  
  // Erro genérico
  return res.status(500).json({
    success: false,
    message: 'Erro interno do servidor',
    error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined,
  });
}
```

### 2. Validação de Dados

Sempre valide dados de entrada com Zod:

```typescript
const parseResult = CreateVendaSchema.safeParse(req.body);

if (!parseResult.success) {
  return res.status(400).json({
    success: false,
    message: 'Dados inválidos',
    errors: formatZodError(parseResult.error),
  });
}
```

### 3. Logging

Use o logger para rastrear operações:

```typescript
import { logger } from '../utils/logger';

logger.info('✅ Venda criada', { vendaId, clienteId });
logger.error('❌ Erro ao criar venda:', error);
logger.warn('⚠️ Aviso importante', { dados });
```

### 4. Paginação

Sempre implemente paginação em listagens:

```typescript
const page = input.page ?? 1;
const limit = input.limit ?? 50;
const skip = (page - 1) * limit;

const [items, total] = await prisma.$transaction([
  prisma.model.findMany({ skip, take: limit }),
  prisma.model.count({ where }),
]);

return {
  data: items,
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  },
};
```

### 5. Transações

Use transações para operações que precisam de atomicidade:

```typescript
await prisma.$transaction(async (tx) => {
  const venda = await tx.venda.create({ data: vendaData });
  await tx.estoque.update({
    where: { produtoId },
    data: { quantidade: { decrement: quantidade } },
  });
  return venda;
});
```

### 6. Índices no Banco

Adicione índices para campos frequentemente consultados:

```prisma
model Venda {
  // ...
  @@index([clienteId])
  @@index([produtoId])
  @@index([createdAt])
}
```

---

## 🎯 Próximos Passos

Após criar o módulo de backend, você pode:

### 1. Testar os Endpoints

Use ferramentas como Postman, Insomnia ou curl para testar:

```bash
# Exemplo: Criar venda
curl -X POST http://localhost:3001/api/comercial/vendas \
  -H "Authorization: Bearer <seu-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "clienteId": "uuid-do-cliente",
    "produtoId": "uuid-do-produto",
    "quantidade": 2,
    "valorUnitario": 100.50
  }'
```

### 2. Criar App Frontend (Opcional)

Se o módulo precisar de uma interface, você pode:

**Opção A:** Criar um app React separado (como `japfinance-app`)
- Criar `comercial-app/` na raiz do projeto
- Seguir a estrutura dos outros apps (ver `japfinance-app/` como referência)
- Consumir os endpoints `/api/comercial/*`
- Registrar no `auth-app` para aparecer no seletor de módulos

**Opção B:** Adicionar páginas em um app existente
- Se a funcionalidade for pequena, adicione em `dashboard-app` ou `sistema_admin`
- Crie rotas/páginas que consumam `/api/comercial/*`

### 3. Documentar a API

Considere documentar os endpoints:
- Adicionar comentários JSDoc nos serviços
- Criar exemplos de requisições/respostas
- Atualizar `docs/api-reference/index.md` (se existir)

### 4. Configurar Permissões

Se o módulo precisar de controle de acesso:
- Adicionar campos no modelo `ModulePermission` (Prisma)
- Criar middleware de permissões (ver seção "Sistema de Permissões")
- Configurar permissões para usuários no `sistema_admin`

---

## 🔍 Troubleshooting

### Erro: "Cannot find module"

**Problema:** O TypeScript não encontra o módulo.

**Solução:**
1. Verifique se o arquivo existe no caminho correto
2. Verifique se o import está correto
3. Reinicie o servidor TypeScript: `npm run dev`

### Erro: "Table does not exist"

**Problema:** Tabela não existe no banco de dados.

**Solução:**
1. Execute a migração: `npx prisma migrate dev`
2. Verifique se o modelo está no `schema.prisma`
3. Gere o Prisma Client: `npx prisma generate`

### Erro: "Route not found"

**Problema:** Rota não está registrada no `index.ts`.

**Solução:**
1. Verifique se o import está correto
2. Verifique se `app.use('/api/comercial', comercialRoutes)` está presente
3. Reinicie o servidor

### Erro: "Unauthorized"

**Problema:** Token JWT inválido ou ausente.

**Solução:**
1. Verifique se o header `Authorization: Bearer <token>` está presente
2. Verifique se o token não expirou
3. Faça login novamente para obter um novo token

### Erro: "Validation failed"

**Problema:** Dados não passam na validação Zod.

**Solução:**
1. Verifique os erros retornados no campo `errors`
2. Confirme que os tipos de dados estão corretos
3. Verifique se campos obrigatórios estão presentes

---

## 📚 Exemplo Completo: Módulo Comercial

Um exemplo completo está disponível nos arquivos acima. Resumo:

1. ✅ **Serviço:** `services/comercial/comercialService.ts`
2. ✅ **Validações:** `validation/comercialSchemas.ts`
3. ✅ **Rotas:** `routes/comercial.ts`
4. ✅ **Registro:** `index.ts`
5. ✅ **Banco:** Modelos Prisma + Migração

### Testando o Módulo

```bash
# 1. Criar venda
curl -X POST http://localhost:3001/api/comercial/vendas \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "clienteId": "uuid-do-cliente",
    "produtoId": "uuid-do-produto",
    "quantidade": 2,
    "valorUnitario": 100.50
  }'

# 2. Listar vendas
curl http://localhost:3001/api/comercial/vendas \
  -H "Authorization: Bearer <token>"

# 3. Buscar venda específica
curl http://localhost:3001/api/comercial/vendas/{id} \
  -H "Authorization: Bearer <token>"
```

---

## 📝 Checklist de Integração

Use este checklist ao criar um novo módulo:

- [ ] Criar estrutura de pastas (`services/{modulo}/`, `routes/`, `validation/`)
- [ ] Criar serviço com lógica de negócio
- [ ] Criar schemas de validação (Zod)
- [ ] Criar rotas HTTP
- [ ] Registrar rotas no `index.ts`
- [ ] Adicionar modelos no Prisma (se necessário)
- [ ] Criar migração do banco de dados
- [ ] Gerar Prisma Client (`npx prisma generate`)
- [ ] Implementar tratamento de erros
- [ ] Adicionar logging
- [ ] Implementar paginação (se aplicável)
- [ ] Configurar permissões (se necessário)
- [ ] Atualizar health check
- [ ] Testar endpoints
- [ ] Documentar APIs (opcional)

---

## 🎓 Recursos Adicionais

- **Prisma Docs:** https://www.prisma.io/docs
- **Zod Docs:** https://zod.dev
- **Express Docs:** https://expressjs.com
- **TypeScript Docs:** https://www.typescriptlang.org/docs

---

## 💬 Suporte

Em caso de dúvidas:
1. Consulte os módulos existentes (`japfinance`, `governance`) como referência
2. Verifique os logs do servidor para erros detalhados
3. Se VIRA!

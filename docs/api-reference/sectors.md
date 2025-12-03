# 🏢 **SETORES - API JAPHub**

Esta seção descreve os endpoints relacionados a setores organizacionais na API JAPHub.

---

## 📋 **Endpoints de Setores**

### **GET /sectors**

Lista todos os setores com estatísticas.

**Query Params:**
- `includeInactive` (opcional): Incluir setores inativos (padrão: false)
- `page` (opcional): Número da página
- `limit` (opcional): Itens por página

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "name": "Logística",
      "description": "Setor responsável pela logística e distribuição",
      "color": "#3B82F6",
      "icon": "truck",
      "isActive": true,
      "createdAt": "2024-01-10T00:00:00Z",
      "updatedAt": "2024-01-10T00:00:00Z",
      "_count": {
        "forms": 5
      }
    },
    {
      "id": "2",
      "name": "Financeiro",
      "description": "Setor financeiro e contábil",
      "color": "#10B981",
      "icon": "calculator",
      "isActive": true,
      "createdAt": "2024-01-10T00:00:00Z",
      "updatedAt": "2024-01-10T00:00:00Z",
      "_count": {
        "forms": 3
      }
    }
  ]
}
```

---

### **GET /sectors/:id**

Retorna um setor específico.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "name": "Logística",
    "description": "Setor responsável pela logística e distribuição",
    "color": "#3B82F6",
    "icon": "truck",
    "isActive": true,
    "createdAt": "2024-01-10T00:00:00Z",
    "updatedAt": "2024-01-10T00:00:00Z",
    "forms": [
      {
        "id": "1",
        "title": "Formulário de Expedição",
        "isPublished": true,
        "createdAt": "2024-01-10T00:00:00Z"
      }
    ]
  }
}
```

---

### **POST /sectors**

Cria um novo setor.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "name": "Recursos Humanos",
  "description": "Setor de gestão de pessoas",
  "color": "#F59E0B",
  "icon": "users"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "3",
    "name": "Recursos Humanos",
    "description": "Setor de gestão de pessoas",
    "color": "#F59E0B",
    "icon": "users",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  },
  "message": "Setor criado com sucesso"
}
```

---

### **PUT /sectors/:id**

Atualiza um setor existente.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "name": "Logística e Distribuição",
  "description": "Setor responsável pela logística, distribuição e expedição",
  "color": "#2563EB",
  "icon": "shipping-truck"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "name": "Logística e Distribuição",
    "description": "Setor responsável pela logística, distribuição e expedição",
    "color": "#2563EB",
    "icon": "shipping-truck",
    "updatedAt": "2024-01-15T11:00:00Z"
  },
  "message": "Setor atualizado com sucesso"
}
```

---

### **DELETE /sectors/:id**

Desativa um setor (soft delete).

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Setor desativado com sucesso"
}
```

---

## 🎨 **Configuração de Cores e Ícones**

### **Cores Disponíveis**

O sistema suporta cores em formato hexadecimal:

```typescript
interface SectorColor {
  // Azuis
  primary: '#3B82F6';    // Blue 500
  secondary: '#2563EB';  // Blue 600
  light: '#60A5FA';      // Blue 400
  
  // Verdes
  success: '#10B981';    // Emerald 500
  successDark: '#059669'; // Emerald 600
  
  // Amarelos/Laranjas
  warning: '#F59E0B';    // Amber 500
  warningDark: '#D97706'; // Amber 600
  
  // Vermelhos
  danger: '#EF4444';     // Red 500
  dangerDark: '#DC2626'; // Red 600
  
  // Roxos
  purple: '#8B5CF6';     // Violet 500
  purpleDark: '#7C3AED'; // Violet 600
  
  // Cinzas
  gray: '#6B7280';       // Gray 500
  grayDark: '#4B5563';   // Gray 600
}
```

### **Ícones Disponíveis**

O sistema utiliza ícones do Lucide React:

```typescript
interface SectorIcon {
  // Transporte
  'truck': 'Caminhão';
  'shipping-truck': 'Caminhão de entrega';
  'package': 'Pacote';
  'pallet': 'Pallet';
  
  // Financeiro
  'calculator': 'Calculadora';
  'credit-card': 'Cartão de crédito';
  'banknote': 'Dinheiro';
  'trending-up': 'Gráfico de crescimento';
  
  // Recursos Humanos
  'users': 'Usuários';
  'user-plus': 'Adicionar usuário';
  'user-check': 'Usuário aprovado';
  'badge': 'Crachá';
  
  // TI
  'laptop': 'Laptop';
  'server': 'Servidor';
  'database': 'Banco de dados';
  'code': 'Código';
  
  // Comercial
  'shopping-cart': 'Carrinho de compras';
  'handshake': 'Aperto de mãos';
  'target': 'Alvo';
  'megaphone': 'Megafone';
  
  // Operacional
  'factory': 'Fábrica';
  'wrench': 'Chave inglesa';
  'cog': 'Engrenagem';
  'settings': 'Configurações';
  
  // Qualidade
  'award': 'Prêmio';
  'shield-check': 'Escudo com check';
  'clipboard-check': 'Prancheta com check';
  'star': 'Estrela';
}
```

---

## 📊 **Estatísticas de Setores**

### **GET /sectors/stats**

Retorna estatísticas gerais dos setores.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSectors": 8,
    "activeSectors": 7,
    "inactiveSectors": 1,
    "totalForms": 25,
    "sectorsWithForms": 6,
    "averageFormsPerSector": 3.57,
    "mostActiveSector": {
      "id": "1",
      "name": "Logística",
      "formsCount": 8
    }
  }
}
```

---

### **GET /sectors/:id/stats**

Retorna estatísticas de um setor específico.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "sector": {
      "id": "1",
      "name": "Logística",
      "description": "Setor responsável pela logística e distribuição"
    },
    "forms": {
      "total": 5,
      "published": 4,
      "draft": 1
    },
    "submissions": {
      "total": 156,
      "pending": 8,
      "approved": 140,
      "rejected": 8
    },
    "users": {
      "total": 12,
      "active": 11,
      "inactive": 1
    },
    "activity": {
      "submissionsThisMonth": 45,
      "submissionsLastMonth": 38,
      "growthRate": 0.18
    }
  }
}
```

---

## 🔍 **Busca e Filtros**

### **Parâmetros de Busca**

```javascript
// Busca por nome
GET /api/sectors?search=logística

// Incluir setores inativos
GET /api/sectors?includeInactive=true

// Paginação
GET /api/sectors?page=2&limit=5

// Busca com filtros
GET /api/sectors?search=finan&includeInactive=false&page=1&limit=10
```

---

## 📋 **Validação de Dados**

### **Esquemas de Validação**

```typescript
interface CreateSectorSchema {
  name: string;           // 1-100 caracteres, obrigatório
  description?: string;   // Opcional
  color?: string;         // Formato hexadecimal (#RRGGBB)
  icon?: string;          // Nome do ícone Lucide
}

interface UpdateSectorSchema {
  name?: string;          // 1-100 caracteres
  description?: string;   // Opcional
  color?: string;         // Formato hexadecimal (#RRGGBB)
  icon?: string;          // Nome do ícone Lucide
  isActive?: boolean;     // Ativar/desativar setor
}
```

### **Exemplo de Validação**

```json
{
  "errors": [
    {
      "field": "name",
      "message": "Nome do setor é obrigatório"
    },
    {
      "field": "color",
      "message": "Cor deve estar no formato hexadecimal"
    }
  ]
}
```

---

## 🔗 **Relacionamentos**

### **Setores e Formulários**

Um setor pode ter múltiplos formulários associados:

```typescript
interface SectorWithForms {
  id: string;
  name: string;
  forms: Array<{
    id: string;
    title: string;
    isPublished: boolean;
    createdAt: string;
  }>;
}
```

### **Setores e Usuários**

Usuários podem estar associados a setores:

```typescript
interface SectorWithUsers {
  id: string;
  name: string;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
  }>;
}
```

---

## 📈 **Relatórios de Setores**

### **GET /sectors/report**

Gera relatório completo de setores.

**Headers:** `Authorization: Bearer <token>`

**Query Params:**
- `format` (opcional): Formato do relatório (`json`, `csv`)

**Response (JSON):**
```json
{
  "success": true,
  "data": {
    "reportDate": "2024-01-15T10:30:00Z",
    "sectors": [
      {
        "id": "1",
        "name": "Logística",
        "formsCount": 5,
        "submissionsCount": 156,
        "usersCount": 12,
        "activityScore": 85
      }
    ],
    "summary": {
      "totalSectors": 8,
      "totalForms": 25,
      "totalSubmissions": 1245,
      "totalUsers": 45
    }
  }
}
```

---

## 🔄 **Importação e Exportação**

### **POST /sectors/import**

Importa setores de um arquivo CSV.

**Headers:** `Authorization: Bearer <token>`

**Body:** `multipart/form-data`
```
file: sectors.csv
```

**Formato do CSV:**
```csv
name,description,color,icon
Logística,Setor de logística,#3B82F6,truck
Financeiro,Setor financeiro,#10B981,calculator
RH,Recursos Humanos,#F59E0B,users
```

**Response:**
```json
{
  "success": true,
  "data": {
    "imported": 3,
    "errors": 0,
    "results": [
      {
        "name": "Logística",
        "status": "created",
        "id": "1"
      }
    ]
  },
  "message": "Importação concluída com sucesso"
}
```

---

### **GET /sectors/export**

Exporta setores para CSV.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```
Content-Type: text/csv
Content-Disposition: attachment; filename="sectors_2024-01-15.csv"

ID,Nome,Descrição,Cor,Ícone,Ativo,Formulários,Data Criação
1,Logística,Setor de logística,#3B82F6,truck,true,5,2024-01-10T00:00:00Z
2,Financeiro,Setor financeiro,#10B981,calculator,true,3,2024-01-10T00:00:00Z
```

---

## 🎯 **Casos de Uso**

### **1. Organização de Formulários**

```javascript
// Buscar formulários de um setor específico
GET /api/forms?sectorId=1

// Criar formulário associado a um setor
POST /api/forms
{
  "title": "Checklist de Expedição",
  "sectorId": "1",
  "formSchema": {...}
}
```

### **2. Dashboard por Setor**

```javascript
// Estatísticas específicas de um setor
GET /api/sectors/1/stats

// Submissões de um setor
GET /api/submissions?sectorId=1
```

### **3. Gestão de Usuários por Setor**

```javascript
// Usuários de um setor específico
GET /api/users?sectorId=1

// Atualizar setor de um usuário
PUT /api/users/1
{
  "sectorId": "2"
}
```

---

Para mais informações sobre outros endpoints, consulte a [documentação completa da API](./index.md).

# 🚗 Vehicle App - JAPHub

**Status:** ⏸️ Em Pausa - Não será desenvolvido por enquanto  
**Tecnologia:** React + TypeScript (estrutura preparada)  
**Propósito:** Gestão de frota de veículos e manutenções

---

## 📋 O que é?

O **Vehicle App** é um módulo separado do JAPFORM para:
- ✅ **Gerenciar frota de veículos** (cadastro, edição, status)
- ✅ **Registrar manutenções** (preventiva, corretiva, inspeção)
- ✅ **Controle de garantias** (peças e serviços)
- ✅ **Histórico completo** de manutenções por veículo
- ✅ **Estatísticas** de custos e manutenções

---

## 📁 Estrutura Atual

```
vehicle-app/
├── src/
│   ├── pages/
│   │   └── VehicleMaintenance.tsx
│   ├── components/
│   │   └── vehicles/
│   │       ├── VehicleList.tsx
│   │       ├── MaintenanceForm.tsx
│   │       ├── MaintenanceHistory.tsx
│   │       └── MaintenanceStats.tsx
│   └── types/
│       └── vehicle.ts
└── README.md
```

---

## ⚠️ Status Atual

**Arquivos movidos do dashboard-app:**
- ✅ Página `VehicleMaintenance.tsx`
- ✅ Componentes de veículos (4 arquivos)
- ✅ Tipos TypeScript (`vehicle.ts`)

**Arquivos removidos do dashboard-app:**
- ✅ Rota `/vehicles/maintenance` removida
- ✅ Menu "Manutenção de Veículos" removido do Sidebar
- ✅ Importações de veículos removidas

---

## 🚧 Próximos Passos (Quando Retomar)

1. **Configurar projeto:**
   - Criar `package.json` com dependências
   - Configurar Vite/React
   - Configurar TypeScript
   - Configurar Tailwind CSS

2. **Integração com Backend:**
   - Criar endpoints `/api/vehicles` e `/api/maintenances`
   - Remover dados mockados
   - Implementar CRUD completo

3. **Autenticação:**
   - Integrar com Auth-App
   - Configurar permissões

4. **Funcionalidades:**
   - Upload de fotos de veículos
   - Notificações de garantia
   - Relatórios e exportação

---

## 📝 Notas

- Este app foi separado do JAPFORM (dashboard-app) para manter foco no desenvolvimento de formulários
- Os arquivos foram preservados e podem ser retomados quando necessário
- Backend já possui estrutura básica em `backend/src/services/vehicle/`

---

**Mantido por:** Equipe JAPHub  
**Última Atualização:** Janeiro 2025

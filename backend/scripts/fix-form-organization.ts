/**
 * Script de migração: corrige organização dos formulários para igualar JotForm
 *
 * - Atualiza sector_id de cada formulário
 * - Atualiza form_schema.settings.stateIds
 * - Desativa formulários de teste/ausentes
 * - Corrige typo no título "ManuteDnção de loja"
 *
 * Uso: npx ts-node scripts/fix-form-organization.ts
 */

import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SECTORS = {
  Comercial: 'a1b2c3d4-1111-4000-a000-000000000001',
  Estoque: 'a1b2c3d4-2222-4000-a000-000000000002',
  Financeiro: '9c00fe5f-17f4-4a33-a778-a2c862c469b5',
  Infraestrutura: 'cf83f358-7416-4168-a05a-26f810866c53',
  Logistica: '50cc4597-36f6-48df-a6ea-73c1f2598675',
  Inovacao: 'a1b2c3d4-3333-4000-a000-000000000003',
  Marketing: 'a1b2c3d4-4444-4000-a000-000000000004',
};

const ALL_STATES = ['AC', 'AM', 'AP', 'RO', 'RR', 'PA'];

interface FormUpdate {
  id: string;
  sectorId: string;
  stateIds: string[];
  title?: string; // rename if needed
}

const FORM_UPDATES: FormUpdate[] = [
  // === COMERCIAL ===
  { id: 'a868fd49-e1c5-4623-9eec-850db9eb8c6a', sectorId: SECTORS.Comercial, stateIds: ALL_STATES }, // Garantia Pneus - Japurá
  { id: 'b687f0d1-2c2f-4293-b31f-f874abb5c5e7', sectorId: SECTORS.Comercial, stateIds: ['RO'] }, // RO - Visita comercial
  { id: 'ef79da1e-c19f-4c84-8deb-b44bc42e68e7', sectorId: SECTORS.Comercial, stateIds: ['PA'] }, // Pará- Visita comercial

  // === ESTOQUE ===
  { id: '701a1ca0-d845-4bc8-ba0b-08e8d0004973', sectorId: SECTORS.Estoque, stateIds: ['AC', 'AM', 'AP', 'RR', 'PA'] }, // Checklist estoque (= Contagem diária)
  { id: '4c79a4f9-3be9-43e1-b841-a8810716db7f', sectorId: SECTORS.Estoque, stateIds: ['AM'] }, // Pedido de Transferência
  { id: 'a22baf56-c2e9-46cf-9fb5-3813c3cf00d9', sectorId: SECTORS.Estoque, stateIds: ['AM'] }, // Transferência interna (= Transferência entre filiais)
  { id: '45602102-3762-450a-bbc3-948931ae3b46', sectorId: SECTORS.Estoque, stateIds: ['AM'] }, // Expedição lojas (= Expedição no AM/Estoque)
  { id: '68446635-2340-43bd-bbdb-e99b94e72e55', sectorId: SECTORS.Estoque, stateIds: ['AM'] }, // Reposição de estoque
  { id: '34011614-c882-4710-8ad5-0e6823b11af4', sectorId: SECTORS.Estoque, stateIds: ['AM'] }, // Pneus Inservíveis
  { id: '1df35bb2-9169-4b6a-8b1b-3d614798ad04', sectorId: SECTORS.Estoque, stateIds: ['PA'] }, // Pará - Saída mercadoria (PA/Estoque)

  // === FINANCEIRO ===
  { id: '7fbf108b-1d67-4d4f-8090-2bee638ec19b', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Crédito (= Análise de crédito)
  { id: '4ff988c7-f9ec-4678-b3db-a34e57ce7632', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Estorno cartão
  { id: 'ce77ffd0-9fea-41d7-bab6-87b64d3aeefc', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Ressarcimento cliente
  { id: 'd72c968b-7bd1-4b0e-bfac-9906864ae4ae', sectorId: SECTORS.Financeiro, stateIds: ['AC', 'AP', 'RO', 'RR', 'PA'] }, // Operação caixa
  { id: 'dbc21b3b-4749-433d-ac37-a66593ba8336', sectorId: SECTORS.Financeiro, stateIds: ['AM'] }, // Clone of Operação caixa (= Erro operação caixa)
  { id: '1321dcae-66a8-44ce-a50d-f761668914d8', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Devolução de compras
  { id: '437e90e2-1b59-4371-bbe7-dd4e28567036', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Devolução de venda
  { id: 'bf0d3169-b04f-46df-ace0-f7f278e8b096', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Substituição e Cancelamento NF (= NF Serviço)
  { id: 'e90a2615-5e4d-45bd-b395-f96abcf636e5', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Deposito a vista
  { id: '9d666d71-474e-4c93-aeb9-5d81d8b99783', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Venda ou Transferência de Imobilizado
  { id: '690fa670-b04a-4f0d-bc5d-ef1974c46788', sectorId: SECTORS.Financeiro, stateIds: ALL_STATES }, // Faturamento ADTCAR
  { id: 'd7151e71-1db1-4418-8454-f26f09ec1d27', sectorId: SECTORS.Financeiro, stateIds: ['AM'] }, // Extratos Pendentes
  { id: '611916c7-b360-4c33-9ebe-d8edb3e4a549', sectorId: SECTORS.Financeiro, stateIds: ['AM'] }, // Retificação de lote
  { id: '7342d6b7-9974-473b-9fe0-d9528ae087f0', sectorId: SECTORS.Financeiro, stateIds: ['AM'] }, // Pendências Bancárias
  { id: '4ef9d8b0-d8a0-4a39-82c9-63fb5dbcce01', sectorId: SECTORS.Financeiro, stateIds: ['AM'] }, // Lançamento NF serviço

  // === INFRAESTRUTURA ===
  { id: 'a248f110-1c49-49af-b100-ac15a09a1758', sectorId: SECTORS.Infraestrutura, stateIds: ALL_STATES }, // Compras material de expediente
  { id: '5e2de3eb-357a-4889-8c7b-a4cfb976bfea', sectorId: SECTORS.Infraestrutura, stateIds: ALL_STATES }, // Pedido de aquisição
  { id: 'beebae44-0952-4faa-8dda-3d14f8c25e1b', sectorId: SECTORS.Infraestrutura, stateIds: ALL_STATES, title: 'Manutenção de loja' }, // FIX TYPO
  { id: 'fb863c39-467c-4866-b3e2-06b292488fe2', sectorId: SECTORS.Infraestrutura, stateIds: ALL_STATES }, // Solicitação TI
  { id: '959cefc4-6eb3-4e7c-869a-d8e5c0798a79', sectorId: SECTORS.Infraestrutura, stateIds: ALL_STATES }, // Transferência de Equipamentos
  { id: 'de7c63eb-47a0-42a5-bb92-a06cd954d915', sectorId: SECTORS.Infraestrutura, stateIds: ['AC', 'AM', 'AP', 'RO', 'RR'] }, // Manutenção Equipamentos Operacionais (PA não tem)
  { id: '3a6befbf-720a-4bf0-a048-9344d9a4a75f', sectorId: SECTORS.Infraestrutura, stateIds: ALL_STATES }, // Manutenção de Veículos
  { id: '2862a045-3c08-4cb0-9aa8-fdd27857b3b4', sectorId: SECTORS.Infraestrutura, stateIds: ['AM'] }, // Compra de Equipamentos Operacionais

  // === LOGISTICA - GENÉRICOS ===
  { id: '7e419994-3c19-474e-8244-2417d11545ea', sectorId: SECTORS.Logistica, stateIds: ALL_STATES }, // Ajuste de Estoque
  { id: 'da9c9af9-b120-43af-9f3f-def34d8c71ae', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // Entregas (genérico, só AM)
  { id: '30046a1f-34f4-46ab-ad8d-99ee305fc37b', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // Expedição (= Expedição Japurá)
  { id: '201c005d-3a17-4966-a931-d6fc5cd71dc2', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // MSM - expedição CD
  { id: '3b0f3cc7-5188-42e9-a2f9-d01a4d0de8e2', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // Expedição CD
  { id: 'dbfe5404-cced-4efd-81ff-ffb30b2a8439', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // Descarga (= Descargas CD)
  { id: 'd8207795-f40c-4013-a936-de7e1730260d', sectorId: SECTORS.Logistica, stateIds: ['AM', 'RO', 'RR', 'PA'] }, // Divergência recebimento
  { id: '160e1888-0b32-47b0-9276-a96ff35125d5', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // Carregamentos CD
  { id: '951d4411-ae3a-402e-9480-7ccb00745aaf', sectorId: SECTORS.Logistica, stateIds: ['AM'] }, // Formação carga interestadual

  // === LOGISTICA - AC (RBO) ===
  { id: 'df45f0df-83e3-4c1a-85cb-c9f0a534c115', sectorId: SECTORS.Logistica, stateIds: ['AC'] }, // ENTREGAS RBO
  { id: '0a1a5ef4-ec0e-4f23-9b1e-c6bc3586fe9e', sectorId: SECTORS.Logistica, stateIds: ['AC'] }, // RBO - Expedição
  { id: 'e69851e1-a854-4f23-8030-e6f594597628', sectorId: SECTORS.Logistica, stateIds: ['AC'] }, // RBO- Descarga
  { id: 'a3079d18-738c-498a-aff4-3a5af56b5f00', sectorId: SECTORS.Logistica, stateIds: ['AC'] }, // RBO - Saída mercadoria

  // === LOGISTICA - RR (BVB) ===
  { id: '271464a5-42af-44df-86ea-8893e8a27328', sectorId: SECTORS.Logistica, stateIds: ['RR'] }, // BVB - Entregas
  { id: '59e0a829-b422-47e1-a3c6-548d2aab03aa', sectorId: SECTORS.Logistica, stateIds: ['RR'] }, // BVB - Expedição
  { id: '7215c36a-0f90-4e1d-bb83-33b77a12bac9', sectorId: SECTORS.Logistica, stateIds: ['RR'] }, // BVB - Descarga
  { id: 'fb8be3b8-0a43-4be6-9d0f-42d4a80c1859', sectorId: SECTORS.Logistica, stateIds: ['RR'] }, // BVB - Saída mercadoria

  // === LOGISTICA - PA ===
  { id: '71166131-fd77-4bce-8f97-83bfe315adfa', sectorId: SECTORS.Logistica, stateIds: ['PA'] }, // Pará - Entregas
  { id: '52a43547-1b02-4d1d-bd02-245d4534d667', sectorId: SECTORS.Logistica, stateIds: ['PA'] }, // PARÁ - Expedição
  { id: 'f7e29f02-4a3c-440b-b59c-26584b8eb3de', sectorId: SECTORS.Logistica, stateIds: ['PA'] }, // Pará - Descarga
  { id: 'dc3200df-3ca3-4a3e-8d37-30428dbd6bf1', sectorId: SECTORS.Logistica, stateIds: ['PA'] }, // Pará - Pedido de Transferência

  // === LOGISTICA - RO ===
  { id: 'f8eaf509-4487-4714-a0f7-07fa992e4622', sectorId: SECTORS.Logistica, stateIds: ['RO', 'AC'] }, // RO/RBO - Pedido de Transferência
  { id: '5432dcd9-1e74-4c61-8aa7-72921310bda0', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // RO - Reposição e encomenda
  { id: 'fa96bcc4-c90c-4236-bfd3-fa97d5a8e7e7', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // RO - Descarga
  { id: 'be396ed5-6a97-4051-93fe-8e22278f15ad', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // PVH - Entregas
  { id: '099cb745-73e8-4170-873e-2d03b0741d2e', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // PVH - Expedição
  { id: '94851996-57b9-4a77-a2f5-d5bd9be8d487', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // PVH - Saídas
  { id: '79193536-cf7a-4590-81b8-f538bcbd36a7', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // VHA - Entregas
  { id: '7f4b6693-9e39-42c0-b2f8-b311b983f9c6', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // VHA - Expedição
  { id: '99fe823e-2b7a-4e06-8a6c-893b128bde3b', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // VHA - Saídas
  { id: 'c02cf703-5d46-4dc7-af60-dfd663e538ce', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // JIPA - Entregas
  { id: 'c6ab84db-ddd7-4397-9064-0f4c3e02a2bf', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // JIPA- Expedição
  { id: '18b3eb5d-237e-49b2-b38a-9f70fbee2f85', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // JIPA - Saídas
  { id: 'f6df9ef8-87bb-44b0-827a-febe0b8cd526', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // Entrega ARIQUEMES
  { id: '3573c6de-ffde-4f17-9ed8-d1ed3a85d4f3', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // Expedição ARIQUEMES
  { id: '53f03095-2db2-40de-bb04-86e315012715', sectorId: SECTORS.Logistica, stateIds: ['RO'] }, // Saídas ARIQUEMES

  // === INOVACAO ===
  { id: '9cbdd9d7-62fa-4e30-adc3-4dd91a791a0e', sectorId: SECTORS.Inovacao, stateIds: ALL_STATES }, // Suporte de Inovação

  // === MARKETING ===
  { id: 'a7d5384c-0dc9-43ce-b553-60d43fd69735', sectorId: SECTORS.Marketing, stateIds: ['AM'] }, // Solicitações do Marketing
];

const DEACTIVATE_IDS = [
  '855f7242-5049-44ad-aae6-f1f1be9ebff7', // - X Transferência interna
  '9e80f336-0400-48ce-b930-00ef8f7fd177', // Cadastro Japurá
  '200316c0-3b9b-40d7-941b-0bb628e25c64', // Comprovante pagamento venda futura
  '7291d372-3287-4120-97f8-47a87ee12409', // Confirmação - ajuste de estoque - Danillo
  'c9c5b780-4c7f-405b-8f31-f779723d262a', // Confirmação Ressarcimento
  '2792373b-21af-42ed-b985-eca5e16e7b33', // Dados do Cliente
  '968b0121-0320-4c2c-9e3b-e11a3c53a50c', // Devoluções Bemol
  '911d5a2b-309d-411d-ad00-a4c90a7e3e3c', // Entregas Bemol
  'b95e863b-db0d-4eea-955b-7ff586fffb6b', // Fleet Track
  '28321fec-9902-48cf-933d-e52b44377761', // Form
  '657c6ff3-6ec3-4d49-90f2-4a89247d8f2c', // Form MVB
  '822807ce-add7-48b8-8877-7c533443e8d8', // Fuel Cost Calculator
  '6517f888-c817-4036-957a-9cf907f91897', // Garantia - Pneus passeio
  'add97721-9ee0-418d-a657-0ccb8f08c86e', // Garantia Pneus (unpublished)
  '47e25554-e6c6-4fec-bed4-eafe061f270c', // Inserção de Pneus - DPI
  '103f0c5c-0021-4d13-b991-ddef160d3d73', // Pedidos Bemol
  'a8d6a398-b010-45e0-8acf-13903446f199', // Pedidos DB
  '95e2e5f9-daba-4a54-8bd4-7384e67722e5', // Pesquisa Clima 2024
  'aab10271-9872-4cf6-9619-796d4a736134', // Pesquisa Clima 2025
  'a4084cbd-fc6e-405b-8a7b-3bcc85164f85', // Pesquisa interna - Inovação na Japurá
  'a655a4e4-cf3c-4825-84af-5ae71835cd8d', // Pesquisa Saúde Mental
  'f141d3c2-d0ae-4a1b-bea6-d464c2e31371', // Programa Oficial de Credenciados Japurá
  '917c1c60-ed49-4d17-8770-fa5081d25fcc', // Teste ressarcimento
  '354e5636-3ffb-4dc3-92b2-7ed1cb262de3', // teste
  '65eecae7-18f3-4a5e-bf37-62433204b54a', // Formulário
  'de4d8cdb-d584-4ecf-9c53-1e3e040bbac9', // Venda futura
  '8bd8d6d8-211f-4903-9db7-f2e43c0dfbb7', // Clone of ENTREGAS RBO
  '09446d46-edb6-4ff6-8338-d8f2e1ea3b9a', // Clone of RBO - Expedição
  '5d6cfee4-21aa-492c-ae0d-2288885689a5', // Clone of RBO - Saída mercadoria
  '8ccfa027-4774-414a-b4fc-f807efab2406', // Clone of RBO- Descarga
];

async function main() {
  console.log('=== Fix Form Organization ===\n');

  // 1. Update active forms: sector + stateIds
  console.log(`Atualizando ${FORM_UPDATES.length} formulários...\n`);

  let updated = 0;
  let errors = 0;

  for (const update of FORM_UPDATES) {
    try {
      const form = await prisma.form.findUnique({ where: { id: update.id } });
      if (!form) {
        console.log(`  ⚠️  Não encontrado: ${update.id}`);
        errors++;
        continue;
      }

      const schema = (form.formSchema as any) || {};
      const settings = schema.settings || {};

      const updatedSettings = {
        ...settings,
        stateIds: update.stateIds,
      };

      const updatedSchema = {
        ...schema,
        settings: updatedSettings,
      };

      const updateData: any = {
        sectorId: update.sectorId,
        formSchema: updatedSchema,
      };

      if (update.title) {
        updateData.title = update.title;
      }

      await prisma.form.update({
        where: { id: update.id },
        data: updateData,
      });

      const titleDisplay = update.title ? ` (renomeado: "${update.title}")` : '';
      console.log(`  ✅ ${form.title}${titleDisplay} → stateIds: [${update.stateIds.join(',')}]`);
      updated++;
    } catch (err: any) {
      console.log(`  ❌ Erro em ${update.id}: ${err.message}`);
      errors++;
    }
  }

  console.log(`\nFormuários atualizados: ${updated}, Erros: ${errors}\n`);

  // 2. Deactivate forms
  console.log(`Desativando ${DEACTIVATE_IDS.length} formulários...\n`);

  let deactivated = 0;

  for (const id of DEACTIVATE_IDS) {
    try {
      const form = await prisma.form.findUnique({ where: { id } });
      if (!form) {
        console.log(`  ⚠️  Não encontrado: ${id}`);
        continue;
      }

      await prisma.form.update({
        where: { id },
        data: { isActive: false, isPublished: false },
      });

      console.log(`  🔴 Desativado: ${form.title}`);
      deactivated++;
    } catch (err: any) {
      console.log(`  ❌ Erro ao desativar ${id}: ${err.message}`);
    }
  }

  console.log(`\nDesativados: ${deactivated}\n`);

  // 3. Verify results
  console.log('=== Verificação ===\n');

  const activeForms = await prisma.form.findMany({
    where: { isActive: true, isPublished: true },
    include: { sector: true },
  });

  const byState: Record<string, number> = {};
  const bySector: Record<string, number> = {};

  for (const form of activeForms) {
    const schema = form.formSchema as any;
    const stateIds = schema?.settings?.stateIds || [];
    const sectorName = (form as any).sector?.name || 'Sem setor';

    bySector[sectorName] = (bySector[sectorName] || 0) + 1;

    for (const state of stateIds) {
      byState[state] = (byState[state] || 0) + 1;
    }
  }

  console.log('Por setor:');
  for (const [sector, count] of Object.entries(bySector).sort()) {
    console.log(`  ${sector}: ${count}`);
  }

  console.log('\nPor estado:');
  for (const [state, count] of Object.entries(byState).sort()) {
    console.log(`  ${state}: ${count}`);
  }

  console.log(`\nTotal ativo+publicado: ${activeForms.length}`);
  console.log('\n=== Concluído ===');

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error('Erro fatal:', err);
  await prisma.$disconnect();
  process.exit(1);
});

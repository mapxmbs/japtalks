/**
 * Seed fictício para JapFleet: 10 veículos, abastecimentos e manutenções.
 * - Mês passado: vários abastecimentos e manutenções.
 * - Este mês: menos abastecimentos e manutenções.
 */
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env['DIRECT_URL'] || process.env['DATABASE_URL'];
if (!databaseUrl) {
  throw new Error('DATABASE_URL ou DIRECT_URL deve estar definido no .env');
}
const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});

const PLATES = ['JAP1001', 'JAP1002', 'JAP1003', 'JAP1004', 'JAP1005', 'JAP1006', 'JAP1007', 'JAP1008', 'JAP1009', 'JAP1010'];
const BRANDS = ['Mercedes-Benz', 'Volvo', 'Scania', 'MAN', 'DAF', 'Iveco', 'Ford', 'Mercedes-Benz', 'Volvo', 'Scania'];
const MODELS = ['Actros', 'FH', 'R450', 'TGX', 'XF', 'S-Way', 'Cargo', 'Axor', 'FM', 'P410'];
const COLORS = ['Branco', 'Prata', 'Azul', 'Vermelho', 'Preto', 'Cinza', 'Branco', 'Prata', 'Azul', 'Verde'];

function lastMonthStart(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function lastMonthEnd(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  d.setDate(0); // último dia do mês anterior
  d.setHours(23, 59, 59, 999);
  return d;
}

function thisMonthStart(): Date {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDateInRange(start: Date, end: Date): Date {
  const ts = start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(ts);
}

async function main() {
  console.log('🌱 Seed JapFleet: veículos, abastecimentos e manutenções...');

  const userId = await prisma.user.findFirst().then((u) => u?.id);
  if (!userId) {
    console.warn('⚠️ Nenhum usuário no banco. Manutenções serão criadas sem performedBy.');
  }

  const now = new Date();
  const lastStart = lastMonthStart();
  const lastEnd = lastMonthEnd();
  const thisStart = thisMonthStart();

  // 1) Criar 10 veículos (upsert por placa para não duplicar)
  const vehicles: { id: string; plate: string; currentMileage: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const plate = PLATES[i]!;
    const mileage = randomBetween(45000, 280000);
    const v = await prisma.vehicle.upsert({
      where: { plate },
      update: { currentMileage: mileage },
      create: {
        plate,
        brand: BRANDS[i]!,
        model: MODELS[i]!,
        year: randomBetween(2018, 2024),
        color: COLORS[i] ?? null,
        fuelType: 'diesel',
        currentMileage: mileage,
        isActive: true,
      },
    });
    vehicles.push({ id: v.id, plate: v.plate, currentMileage: Number(v.currentMileage ?? 0) });
  }
  console.log('✅ 10 veículos criados/atualizados');

  // 2) Abastecimentos do mês passado (vários por veículo)
  const stations = ['Posto Shell BR-101', 'Posto Ipiranga Centro', 'Posto Ale', 'Posto BR', 'Posto Texaco'];
  for (const v of vehicles) {
    const count = randomBetween(3, 6);
    let km = v.currentMileage - randomBetween(2000, 5000);
    for (let i = 0; i < count; i++) {
      const refuelDate = randomDateInRange(lastStart, lastEnd);
      const liters = randomBetween(80, 350);
      const pricePerLiter = 5.2 + Math.random() * 0.8;
      const amount = Math.round(liters * pricePerLiter * 100) / 100;
      km += randomBetween(400, 1200);
      await prisma.fuelEntry.create({
        data: {
          vehicleId: v.id,
          refuelDate,
          liters,
          amount,
          stationName: stations[randomBetween(0, stations.length - 1)] ?? null,
          odometerKm: km,
        },
      });
    }
  }
  console.log('✅ Abastecimentos do mês passado criados');

  // 3) Abastecimentos deste mês (poucos)
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i]!;
    const count = i < 6 ? 1 : 2; // 6 veículos com 1, 4 com 2
    for (let j = 0; j < count; j++) {
      const refuelDate = randomDateInRange(thisStart, now);
      const liters = randomBetween(80, 250);
      const amount = Math.round(liters * 5.5 * 100) / 100;
      await prisma.fuelEntry.create({
        data: {
          vehicleId: v.id,
          refuelDate,
          liters,
          amount,
          stationName: stations[randomBetween(0, stations.length - 1)] ?? null,
          odometerKm: v.currentMileage - randomBetween(0, 800),
        },
      });
    }
  }
  console.log('✅ Abastecimentos deste mês criados');

  // 4) Manutenções do mês passado (várias)
  const providers = ['Oficina São Paulo', 'Auto Center Norte', 'Manutenção Express', 'Rede Diesel'];
  const descriptions = [
    'Revisão dos 50.000 km',
    'Troca de óleo e filtros',
    'Revisão preventiva geral',
    'Troca de pastilhas de freio',
    'Alinhamento e balanceamento',
    'Inspeção de segurança',
  ];
  const maintenanceTypes = ['PREVENTIVE', 'PREVENTIVE', 'CORRECTIVE', 'INSPECTION'] as const;
  const maintenanceCountLastMonth = 14;
  for (let i = 0; i < maintenanceCountLastMonth; i++) {
    const v = vehicles[randomBetween(0, vehicles.length - 1)]!;
    const completedDate = randomDateInRange(lastStart, lastEnd);
    const mileageAtService = v.currentMileage - randomBetween(1000, 4000);
    await prisma.maintenance.create({
      data: {
        vehicleId: v.id,
        maintenanceType: maintenanceTypes[randomBetween(0, 3)]!,
        status: 'COMPLETED',
        completedDate,
        mileageAtService,
        serviceProvider: providers[randomBetween(0, providers.length - 1)] ?? null,
        totalCost: randomBetween(800, 4500),
        description: descriptions[randomBetween(0, descriptions.length - 1)] ?? null,
        ...(userId ? { performedBy: userId } : {}),
      },
    });
  }
  console.log('✅ Manutenções do mês passado criadas');

  // 5) Manutenções deste mês (poucas)
  const maintenanceCountThisMonth = 3;
  for (let i = 0; i < maintenanceCountThisMonth; i++) {
    const v = vehicles[randomBetween(0, vehicles.length - 1)]!;
    const completedDate = randomDateInRange(thisStart, now);
    await prisma.maintenance.create({
      data: {
        vehicleId: v.id,
        maintenanceType: 'PREVENTIVE',
        status: 'COMPLETED',
        completedDate,
        mileageAtService: v.currentMileage - randomBetween(0, 500),
        serviceProvider: providers[randomBetween(0, providers.length - 1)] ?? null,
        totalCost: randomBetween(600, 2500),
        description: descriptions[randomBetween(0, 2)] ?? null,
        ...(userId ? { performedBy: userId } : {}),
      },
    });
  }
  console.log('✅ Manutenções deste mês criadas');

  console.log('🎉 Seed JapFleet concluído.');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed JapFleet:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

-- =============================================================================
-- Seed JapFleet – executar manualmente no Supabase (SQL Editor)
-- Cria 10 veículos, abastecimentos do mês passado/este mês e manutenções.
-- Execute tudo de uma vez (Run).
--
-- Atenção: remove veículos JAP1001–JAP1010 se já existirem (e seus abastecimentos
-- e manutenções em cascata). Se quiser manter outros veículos, não altere o DELETE.
-- =============================================================================

-- 0) Limpar veículos com essas placas (cascade apaga fuel_entries e maintenances)
DELETE FROM vehicles WHERE plate IN ('JAP1001','JAP1002','JAP1003','JAP1004','JAP1005','JAP1006','JAP1007','JAP1008','JAP1009','JAP1010');

-- 1) Inserir 10 veículos (IDs fixos para referência nos próximos inserts)
INSERT INTO vehicles (
  id, plate, brand, model, year, color, fuel_type, current_mileage, is_active, created_at, updated_at
) VALUES
  ('a1000001-0000-4000-8000-000000000001', 'JAP1001', 'Mercedes-Benz', 'Actros', 2022, 'Branco', 'diesel', 125000, true, now(), now()),
  ('a1000002-0000-4000-8000-000000000002', 'JAP1002', 'Volvo', 'FH', 2021, 'Prata', 'diesel', 98000, true, now(), now()),
  ('a1000003-0000-4000-8000-000000000003', 'JAP1003', 'Scania', 'R450', 2023, 'Azul', 'diesel', 45000, true, now(), now()),
  ('a1000004-0000-4000-8000-000000000004', 'JAP1004', 'MAN', 'TGX', 2020, 'Vermelho', 'diesel', 156000, true, now(), now()),
  ('a1000005-0000-4000-8000-000000000005', 'JAP1005', 'DAF', 'XF', 2022, 'Preto', 'diesel', 89000, true, now(), now()),
  ('a1000006-0000-4000-8000-000000000006', 'JAP1006', 'Iveco', 'S-Way', 2021, 'Cinza', 'diesel', 112000, true, now(), now()),
  ('a1000007-0000-4000-8000-000000000007', 'JAP1007', 'Ford', 'Cargo', 2019, 'Branco', 'diesel', 198000, true, now(), now()),
  ('a1000008-0000-4000-8000-000000000008', 'JAP1008', 'Mercedes-Benz', 'Axor', 2020, 'Prata', 'diesel', 134000, true, now(), now()),
  ('a1000009-0000-4000-8000-000000000009', 'JAP1009', 'Volvo', 'FM', 2023, 'Azul', 'diesel', 32000, true, now(), now()),
  ('a1000010-0000-4000-8000-00000000000a', 'JAP1010', 'Scania', 'P410', 2022, 'Verde', 'diesel', 67000, true, now(), now());

-- 1b) Veículo para teste de localização (celular no mapa) – não é removido pelo DELETE acima
INSERT INTO vehicles (id, plate, brand, model, year, color, fuel_type, current_mileage, is_active, created_at, updated_at)
VALUES ('b2000001-0000-4000-8000-000000000001', 'CELULAR', 'Teste', 'Meu Celular (teste)', 2024, 'Azul', null, 0, true, now(), now())
ON CONFLICT (plate) DO UPDATE SET brand = EXCLUDED.brand, model = EXCLUDED.model, updated_at = now();

-- 2) Abastecimentos – mês passado (vários por veículo)
INSERT INTO fuel_entries (id, vehicle_id, refuel_date, liters, amount, station_name, odometer_km, created_at)
VALUES
  (gen_random_uuid(), 'a1000001-0000-4000-8000-000000000001', (date_trunc('month', current_date) - interval '1 month') + interval '5 days', 200, 1100.00, 'Posto Shell BR-101', 122000, now()),
  (gen_random_uuid(), 'a1000001-0000-4000-8000-000000000001', (date_trunc('month', current_date) - interval '1 month') + interval '18 days', 180, 990.00, 'Posto Ipiranga Centro', 124500, now()),
  (gen_random_uuid(), 'a1000002-0000-4000-8000-000000000002', (date_trunc('month', current_date) - interval '1 month') + interval '3 days', 250, 1375.00, 'Posto Ale', 96000, now()),
  (gen_random_uuid(), 'a1000002-0000-4000-8000-000000000002', (date_trunc('month', current_date) - interval '1 month') + interval '20 days', 220, 1210.00, 'Posto BR', 97800, now()),
  (gen_random_uuid(), 'a1000003-0000-4000-8000-000000000003', (date_trunc('month', current_date) - interval '1 month') + interval '10 days', 150, 825.00, 'Posto Texaco', 44200, now()),
  (gen_random_uuid(), 'a1000004-0000-4000-8000-000000000004', (date_trunc('month', current_date) - interval '1 month') + interval '7 days', 280, 1540.00, 'Posto Shell BR-101', 154000, now()),
  (gen_random_uuid(), 'a1000005-0000-4000-8000-000000000005', (date_trunc('month', current_date) - interval '1 month') + interval '12 days', 190, 1045.00, 'Posto Ipiranga Centro', 87600, now()),
  (gen_random_uuid(), 'a1000006-0000-4000-8000-000000000006', (date_trunc('month', current_date) - interval '1 month') + interval '15 days', 210, 1155.00, 'Posto Ale', 110000, now()),
  (gen_random_uuid(), 'a1000007-0000-4000-8000-000000000007', (date_trunc('month', current_date) - interval '1 month') + interval '8 days', 300, 1650.00, 'Posto BR', 195000, now()),
  (gen_random_uuid(), 'a1000008-0000-4000-8000-000000000008', (date_trunc('month', current_date) - interval '1 month') + interval '22 days', 240, 1320.00, 'Posto Texaco', 131000, now()),
  (gen_random_uuid(), 'a1000009-0000-4000-8000-000000000009', (date_trunc('month', current_date) - interval '1 month') + interval '14 days', 120, 660.00, 'Posto Shell BR-101', 30800, now()),
  (gen_random_uuid(), 'a1000010-0000-4000-8000-00000000000a', (date_trunc('month', current_date) - interval '1 month') + interval '25 days', 170, 935.00, 'Posto Ipiranga Centro', 65200, now());

-- 3) Abastecimentos – este mês (poucos)
INSERT INTO fuel_entries (id, vehicle_id, refuel_date, liters, amount, station_name, odometer_km, created_at)
VALUES
  (gen_random_uuid(), 'a1000001-0000-4000-8000-000000000001', date_trunc('month', current_date) + interval '2 days', 180, 990.00, 'Posto Shell BR-101', 124800, now()),
  (gen_random_uuid(), 'a1000003-0000-4000-8000-000000000003', date_trunc('month', current_date) + interval '5 days', 140, 770.00, 'Posto Ale', 44800, now()),
  (gen_random_uuid(), 'a1000005-0000-4000-8000-000000000005', date_trunc('month', current_date) + interval '1 day', 200, 1100.00, 'Posto BR', 88600, now()),
  (gen_random_uuid(), 'a1000007-0000-4000-8000-000000000007', date_trunc('month', current_date) + interval '3 days', 260, 1430.00, 'Posto Texaco', 196500, now()),
  (gen_random_uuid(), 'a1000009-0000-4000-8000-000000000009', date_trunc('month', current_date) + interval '4 days', 100, 550.00, 'Posto Ipiranga Centro', 31200, now());

-- 4) Manutenções – mês passado (várias)
INSERT INTO maintenances (id, vehicle_id, maintenance_type, status, completed_date, mileage_at_service, service_provider, total_cost, description, created_at, updated_at)
VALUES
  (gen_random_uuid(), 'a1000001-0000-4000-8000-000000000001', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '6 days', 122500, 'Oficina São Paulo', 1850.00, 'Revisão dos 50.000 km', now(), now()),
  (gen_random_uuid(), 'a1000002-0000-4000-8000-000000000002', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '10 days', 96500, 'Auto Center Norte', 2200.00, 'Troca de óleo e filtros', now(), now()),
  (gen_random_uuid(), 'a1000003-0000-4000-8000-000000000003', 'INSPECTION', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '14 days', 44000, 'Manutenção Express', 650.00, 'Inspeção de segurança', now(), now()),
  (gen_random_uuid(), 'a1000004-0000-4000-8000-000000000004', 'CORRECTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '18 days', 154200, 'Rede Diesel', 3200.00, 'Troca de pastilhas de freio', now(), now()),
  (gen_random_uuid(), 'a1000005-0000-4000-8000-000000000005', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '8 days', 87200, 'Oficina São Paulo', 1950.00, 'Revisão preventiva geral', now(), now()),
  (gen_random_uuid(), 'a1000006-0000-4000-8000-000000000006', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '22 days', 110500, 'Auto Center Norte', 2100.00, 'Troca de óleo e filtros', now(), now()),
  (gen_random_uuid(), 'a1000007-0000-4000-8000-000000000007', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '12 days', 194000, 'Manutenção Express', 2400.00, 'Revisão dos 50.000 km', now(), now()),
  (gen_random_uuid(), 'a1000008-0000-4000-8000-000000000008', 'INSPECTION', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '25 days', 132000, 'Rede Diesel', 580.00, 'Inspeção de segurança', now(), now()),
  (gen_random_uuid(), 'a1000009-0000-4000-8000-000000000009', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '5 days', 31000, 'Oficina São Paulo', 1650.00, 'Revisão preventiva geral', now(), now()),
  (gen_random_uuid(), 'a1000010-0000-4000-8000-00000000000a', 'PREVENTIVE', 'COMPLETED', (date_trunc('month', current_date) - interval '1 month') + interval '20 days', 66200, 'Auto Center Norte', 1780.00, 'Troca de óleo e filtros', now(), now());

-- 5) Manutenções – este mês (poucas)
INSERT INTO maintenances (id, vehicle_id, maintenance_type, status, completed_date, mileage_at_service, service_provider, total_cost, description, created_at, updated_at)
VALUES
  (gen_random_uuid(), 'a1000002-0000-4000-8000-000000000002', 'PREVENTIVE', 'COMPLETED', date_trunc('month', current_date) + interval '3 days', 97800, 'Manutenção Express', 1200.00, 'Troca de óleo e filtros', now(), now()),
  (gen_random_uuid(), 'a1000004-0000-4000-8000-000000000004', 'PREVENTIVE', 'COMPLETED', date_trunc('month', current_date) + interval '1 day', 155800, 'Rede Diesel', 950.00, 'Revisão preventiva geral', now(), now()),
  (gen_random_uuid(), 'a1000008-0000-4000-8000-000000000008', 'PREVENTIVE', 'COMPLETED', date_trunc('month', current_date) + interval '5 days', 133500, 'Oficina São Paulo', 1100.00, 'Troca de óleo e filtros', now(), now());

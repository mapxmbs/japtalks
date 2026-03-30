const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
let schema = execSync('git show origin/main:backend/prisma/schema.prisma', {
  cwd: path.join(dir, '../..'),
  encoding: 'utf8',
}).replace(/\r\n/g, '\n');

const jr = fs.readFileSync(path.join(dir, '_japreceive_block.prisma'), 'utf8').replace(/\r\n/g, '\n');

const modPermAnchor =
  '  allowedDepartmentIds String[] @default([]) @map("allowed_department_ids") // IDs dos departamentos que pode ver nas assinaturas (gestor/membro veem os seus; aqui o admin concede extras)\n  createdAt     DateTime @default(now()) @map("created_at")';
if (!schema.includes(modPermAnchor)) {
  console.error('ModulePermission anchor not found');
  process.exit(1);
}
const japFields = `  allowedDepartmentIds String[] @default([]) @map("allowed_department_ids") // IDs dos departamentos que pode ver nas assinaturas (gestor/membro veem os seus; aqui o admin concede extras)

  // Permissões específicas do módulo JAPReceive (Cobrança)
  canAccessJapReceive           Boolean @default(false) @map("can_access_jap_receive")
  canAccessJapReceiveAdmin      Boolean @default(false) @map("can_access_jap_receive_admin")
  canAccessJapReceiveDashboard  Boolean @default(false) @map("can_access_jap_receive_dashboard")
  canAccessJapReceiveTitulos    Boolean @default(false) @map("can_access_jap_receive_titulos")
  canAccessJapReceiveRecebiveis Boolean @default(false) @map("can_access_jap_receive_recebiveis")
  canAccessJapReceiveConciliacao Boolean @default(false) @map("can_access_jap_receive_conciliacao")
  canAccessJapReceiveBaixas     Boolean @default(false) @map("can_access_jap_receive_baixas")
  canAccessJapReceiveSerasa     Boolean @default(false) @map("can_access_jap_receive_serasa")
  canAccessJapReceiveJuridico   Boolean @default(false) @map("can_access_jap_receive_juridico")
  canAccessJapReceiveAuditoria  Boolean @default(false) @map("can_access_jap_receive_auditoria")

  createdAt     DateTime @default(now()) @map("created_at")`;
schema = schema.replace(modPermAnchor, japFields);

const wellAnchor = '\nmodel WellnessBooking {';
if (!schema.includes(wellAnchor)) {
  console.error('WellnessBooking anchor not found');
  process.exit(1);
}
schema = schema.replace(wellAnchor, `\n${jr}\n\nmodel WellnessBooking {`);

fs.writeFileSync(path.join(dir, 'schema.prisma'), schema, 'utf8');
console.log('Wrote schema.prisma from origin/main + JAPReceive');

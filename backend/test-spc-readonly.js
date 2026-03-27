require('dotenv').config();
const axios = require('axios');

const user = process.env.SERASA_SPC_USERNAME;
const pass = process.env.SERASA_SPC_PASSWORD;
const inclusaoUrl = process.env.SERASA_SPC_INCLUSAO_URL;

if (!user || !pass || !inclusaoUrl) {
  console.log('ERRO: variaveis SERASA_SPC_USERNAME/PASSWORD/INCLUSAO_URL nao configuradas');
  process.exit(1);
}

const basic = 'Basic ' + Buffer.from(user + ':' + pass).toString('base64');
const ns = 'http://webservice.spc.insumo.spcjava.spcbrasil.org/';

const headers = {
  'Content-Type': 'text/xml; charset=utf-8',
  SOAPAction: '""',
  Authorization: basic,
};

async function test(label, xml) {
  try {
    const r = await axios.post(inclusaoUrl, xml, { headers, timeout: 20000 });
    const txt = String(r.data || '');
    const hasFault = txt.includes('Fault') || txt.includes(':Fault>');
    console.log(label + ': ' + (hasFault ? 'FAULT' : 'OK') + ' http=' + r.status + ' len=' + txt.length);
    console.log(txt.slice(0, 600));
  } catch (e) {
    const status = e.response ? e.response.status : 'N/A';
    const body = e.response ? String(e.response.data || '').slice(0, 400) : e.message;
    console.log(label + ': ERROR http=' + status);
    console.log(body);
  }
}

(async () => {
  const envelope = (op) =>
    '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:web="' + ns + '">' +
    '<soapenv:Header/><soapenv:Body><web:' + op + '/></soapenv:Body></soapenv:Envelope>';

  console.log('URL:', inclusaoUrl);
  console.log('User:', user);
  console.log('---');

  await test('listarNaturezaInclusao', envelope('listarNaturezaInclusao'));
  await test('listarMotivoExclusao', envelope('listarMotivoExclusao'));
  await test('listarTipoDevedor', envelope('listarTipoDevedor'));
})();

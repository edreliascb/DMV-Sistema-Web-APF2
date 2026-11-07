require('dotenv').config();
const readline = require('readline/promises');
const { stdin: input, stdout: output } = require('process');
const { enviarTemplate } = require('../services/whatsapp.service');

(async () => {
  const rl = readline.createInterface({ input, output });
  try {
    console.log('\nDMV - PRUEBA REAL WHATSAPP CON TEMPLATE');
    console.log('Este comando SÍ enviará un mensaje real y puede generar cargos.\n');

    const phone = (await rl.question('Número destino con código país (ej. 519XXXXXXXX): ')).trim();
    const template = (await rl.question('Nombre exacto del template APROBADO en Meta: ')).trim();
    const confirm = (await rl.question('Escribe ENVIAR para confirmar: ')).trim();

    if (confirm !== 'ENVIAR') {
      console.log('Cancelado. No se envió nada.');
      return;
    }

    const result = await enviarTemplate({
      telefono: phone,
      templateName: template,
      bodyParams: []
    });

    console.log('✅ Meta aceptó la solicitud.');
    console.log(`WAMID: ${result?.messages?.[0]?.id || '(sin id)'}`);
  } catch (e) {
    console.error(`❌ ${e.message}`);
    if (e.meta) console.error(`Meta code: ${e.meta.code || ''} subcode: ${e.meta.subcode || ''}`);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
})();

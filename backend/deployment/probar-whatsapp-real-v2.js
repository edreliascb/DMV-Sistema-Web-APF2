require('dotenv').config();
const readline = require('readline/promises');
const { stdin: input, stdout: output } = require('process');

(async () => {
  const rl = readline.createInterface({ input, output });
  try {
    const version = String(process.env.WHATSAPP_GRAPH_VERSION || '').trim();
    const phoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
    const token = String(process.env.WHATSAPP_ACCESS_TOKEN || '').trim();

    if (!version || !phoneId || !token) {
      throw new Error('Falta configuracion de WhatsApp.');
    }

    console.log('\nDMV - PRUEBA REAL DE WHATSAPP');
    console.log('Este comando SI enviara un mensaje real.\n');

    const phone = (await rl.question('Numero destino con codigo de pais, sin +: ')).trim();
    const template = (await rl.question('Nombre exacto del template APROBADO: ')).trim();
    const language = (await rl.question('Idioma del template [es_PE]: ')).trim() || 'es_PE';
    const confirm = (await rl.question('Escribe ENVIAR para confirmar: ')).trim();

    if (confirm !== 'ENVIAR') {
      console.log('Cancelado. No se envio nada.');
      return;
    }

    const url = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneId)}/messages`;
    const body = {
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: {
        name: template,
        language: { code: language }
      }
    };

    const r = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const text = await r.text();
    let data = {};
    try { data = JSON.parse(text || '{}'); } catch {}

    if (!r.ok) {
      throw new Error(data?.error?.message || `Meta HTTP ${r.status}`);
    }

    console.log('✅ Meta acepto el mensaje.');
    console.log(`WAMID: ${data?.messages?.[0]?.id || '(sin id)'}`);
  } catch (e) {
    console.error(`❌ ${e.message}`);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
})();

require('dotenv').config();

async function getJson(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const text = await response.text();
    let data = {};
    try { data = JSON.parse(text || '{}'); } catch {}
    return { response, data };
  } finally {
    clearTimeout(timer);
  }
}

(async () => {
  console.log('\n====================================================');
  console.log(' DMV - PRUEBA SEGURA WHATSAPP BUSINESS');
  console.log('====================================================');
  console.log('No envia mensajes.\n');

  const version = String(process.env.WHATSAPP_GRAPH_VERSION || '').trim();
  const phoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const wabaId = String(process.env.WHATSAPP_WABA_ID || '').trim();
  const token = String(process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const verify = String(process.env.WHATSAPP_VERIFY_TOKEN || '').trim();
  const secret = String(process.env.WHATSAPP_APP_SECRET || '').trim();

  const missing = [];
  if (!version) missing.push('WHATSAPP_GRAPH_VERSION');
  if (!phoneId) missing.push('WHATSAPP_PHONE_NUMBER_ID');
  if (!wabaId) missing.push('WHATSAPP_WABA_ID');
  if (!token) missing.push('WHATSAPP_ACCESS_TOKEN');
  if (!verify) missing.push('WHATSAPP_VERIFY_TOKEN');
  if (!secret) missing.push('WHATSAPP_APP_SECRET');

  if (missing.length) {
    console.log(`❌ Faltan: ${missing.join(', ')}`);
    process.exit(1);
  }

  console.log('✅ Configuracion local completa');

  const phoneUrl = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneId)}?fields=id,display_phone_number,verified_name`;
  try {
    const { response, data } = await getJson(phoneUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
    });

    if (!response.ok || !data.id) {
      console.log(`❌ Meta rechazo Phone Number ID / token (HTTP ${response.status})`);
      console.log(`Motivo: ${data?.error?.message || 'Respuesta no valida'}`);
      process.exit(1);
    }

    console.log('✅ Access Token valido');
    console.log('✅ Phone Number ID valido');
    console.log(`Numero: ${data.display_phone_number || '(no devuelto)'}`);
    console.log(`Nombre: ${data.verified_name || '(no devuelto)'}`);
  } catch (e) {
    console.log(`❌ Error conectando con Meta: ${e.message}`);
    process.exit(1);
  }

  const wabaUrl = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}?fields=id,name`;
  try {
    const { response, data } = await getJson(wabaUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
    });

    if (!response.ok || !data.id) {
      console.log(`❌ WABA ID no validado (HTTP ${response.status})`);
      console.log(`Motivo: ${data?.error?.message || 'Respuesta no valida'}`);
      process.exit(1);
    }
    console.log('✅ WABA ID valido');
    console.log(`WABA: ${data.name || data.id}`);
  } catch (e) {
    console.log(`❌ Error validando WABA: ${e.message}`);
    process.exit(1);
  }

  console.log('');
  console.log('✅ WHATSAPP BUSINESS CONECTADO CORRECTAMENTE');
  console.log('ℹ️ No se envio ningun mensaje.');
  console.log('ℹ️ El siguiente paso es publicar el webhook por HTTPS y luego hacer una prueba real.');
})();

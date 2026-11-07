require('dotenv').config();
const fs = require('fs');
const path = require('path');

const { obtenerConfiguracionSUNAT, validarConfiguracionSUNAT } = require('../services/sunat.service');
const { obtenerConfiguracionWhatsApp, validarConfiguracionEnvio } = require('../services/whatsapp.service');
const { obtenerConfiguracionGRE, validarConfiguracionGRE } = require('../services/gre-sunat.service');

function status(ok) { return ok ? '✅' : '❌'; }
function warn(msg) { console.log(`⚠️ ${msg}`); }

async function fetchText(url, options = {}) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 30000);
  try {
    const r = await fetch(url, { ...options, signal: controller.signal });
    const text = await r.text();
    return { ok: r.ok, status: r.status, text };
  } finally {
    clearTimeout(t);
  }
}

async function probarSunat() {
  console.log('\n--- SUNAT CPE ---');
  const c = obtenerConfiguracionSUNAT();
  let v;
  try { v = validarConfiguracionSUNAT(); }
  catch (e) {
    console.log(`❌ Certificado/configuración: ${e.message}`);
    return false;
  }

  console.log(`${status(v.ok)} Configuración y certificado`);
  console.log(`Modo: ${c.modo}`);
  console.log(`Endpoint: ${c.endpoint_wsdl}`);

  try {
    const r = await fetchText(c.endpoint_wsdl, { headers: { 'User-Agent': 'DMV-Integration-Check/1.0' } });
    console.log(`${status(r.ok)} Conectividad WSDL SUNAT (HTTP ${r.status})`);
    if (!r.ok) return false;
  } catch (e) {
    console.log(`❌ Conectividad SUNAT: ${e.message}`);
    return false;
  }

  if (c.modo === 'BETA') {
    console.log('ℹ️ BETA: esta prueba NO envía comprobantes.');
    console.log('ℹ️ El envío BETA se hará desde el flujo controlado de comprobantes.');
  } else {
    console.log('⚠️ PRODUCCIÓN activa: no se envió ningún comprobante en esta prueba.');
  }
  return v.ok;
}

async function probarGre() {
  console.log('\n--- GRE SUNAT REST ---');
  const c = obtenerConfiguracionGRE();
  const v = validarConfiguracionGRE({ produccion: c.modo === 'PRODUCCION' });
  console.log(`${status(v.ok)} Configuración GRE`);
  console.log(`Modo: ${c.modo}`);

  if (c.modo !== 'PRODUCCION') {
    warn('GRE sigue en VALIDACION_LOCAL. No se probará OAuth real.');
    return v.ok;
  }
  if (!v.ok) {
    console.log(`❌ Faltan: ${v.faltantes.join(', ')}`);
    return false;
  }

  const clientId = String(process.env.GRE_CLIENT_ID || '').trim();
  const params = new URLSearchParams({
    grant_type: 'password',
    scope: c.token_scope,
    client_id: clientId,
    client_secret: String(process.env.GRE_CLIENT_SECRET || ''),
    username: `${c.ruc}${String(process.env.GRE_SOL_USUARIO || process.env.SUNAT_SOL_USUARIO || '').trim()}`,
    password: String(process.env.GRE_SOL_CLAVE || process.env.SUNAT_SOL_CLAVE || '')
  });

  try {
    const r = await fetchText(c.token_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: params
    });
    let data = {};
    try { data = JSON.parse(r.text || '{}'); } catch {}
    const ok = r.ok && Boolean(data.access_token);
    console.log(`${status(ok)} OAuth SUNAT GRE (HTTP ${r.status})`);
    if (!ok) {
      console.log(`Motivo: ${data.error_description || data.msg || data.error || 'SUNAT no devolvió token.'}`);
    } else {
      console.log('✅ Token recibido. No se muestra ni se guarda.');
      console.log('ℹ️ No se envió ninguna GRE.');
    }
    return ok;
  } catch (e) {
    console.log(`❌ OAuth GRE: ${e.message}`);
    return false;
  }
}

async function probarWhatsapp() {
  console.log('\n--- WHATSAPP CLOUD API ---');
  const c = obtenerConfiguracionWhatsApp();
  const v = validarConfiguracionEnvio();

  console.log(`${status(v.ok)} Configuración mínima de envío`);
  console.log(`Graph API: ${c.graph_version}`);
  console.log(`Webhook seguro: ${c.listo_webhook ? 'LISTO' : 'PENDIENTE'}`);

  if (!v.ok) {
    console.log(`❌ Faltan: ${v.faltantes.join(', ')}`);
    return false;
  }

  const phoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const token = String(process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const url = `https://graph.facebook.com/${c.graph_version}/${encodeURIComponent(phoneId)}?fields=id,display_phone_number,verified_name`;

  try {
    const r = await fetchText(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json'
      }
    });
    let data = {};
    try { data = JSON.parse(r.text || '{}'); } catch {}

    const ok = r.ok && data.id;
    console.log(`${status(ok)} Token + Phone Number ID (HTTP ${r.status})`);
    if (ok) {
      console.log(`Número: ${data.display_phone_number || '(Meta no lo devolvió)'}`);
      console.log(`Nombre: ${data.verified_name || '(Meta no lo devolvió)'}`);
      console.log('ℹ️ No se envió ningún mensaje.');
    } else {
      console.log(`Motivo: ${data?.error?.message || 'Meta rechazó la consulta.'}`);
    }
    return Boolean(ok) && c.listo_webhook;
  } catch (e) {
    console.log(`❌ WhatsApp Cloud API: ${e.message}`);
    return false;
  }
}

(async () => {
  console.log('\n====================================================');
  console.log(' DMV - PRUEBA SEGURA DE INTEGRACIONES REALES');
  console.log('====================================================');
  console.log('No envía factura, GRE ni mensaje de WhatsApp.\n');

  const sunat = await probarSunat();
  const gre = await probarGre();
  const wa = await probarWhatsapp();

  console.log('\n====================================================');
  console.log(' RESULTADO');
  console.log('====================================================');
  console.log(`SUNAT CPE : ${sunat ? 'LISTO' : 'PENDIENTE'}`);
  console.log(`GRE SUNAT : ${gre ? 'LISTO' : 'PENDIENTE'}`);
  console.log(`WhatsApp  : ${wa ? 'LISTO' : 'PENDIENTE'}`);
  console.log('');

  if (!sunat || !gre || !wa) process.exitCode = 1;
})();

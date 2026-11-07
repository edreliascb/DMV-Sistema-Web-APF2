require('dotenv').config();
const { obtenerConfiguracionWhatsApp, validarConfiguracionEnvio } = require('../services/whatsapp.service');

const c = obtenerConfiguracionWhatsApp();
const v = validarConfiguracionEnvio();

console.log('\n==============================================');
console.log(' DMV - VERIFICACIÓN WHATSAPP CLOUD API');
console.log('==============================================\n');
console.log(`Proveedor          : ${c.proveedor}`);
console.log(`Graph API          : ${c.graph_version}`);
console.log(`Phone Number ID    : ${c.phone_number_id_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
console.log(`WABA ID            : ${c.waba_id_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
console.log(`Access Token       : ${c.access_token_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
console.log(`Verify Token       : ${c.verify_token_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
console.log(`App Secret         : ${c.app_secret_configurado ? 'CONFIGURADO' : 'NO CONFIGURADO'}`);
console.log(`Firma webhook      : ${c.firma_webhook_requerida ? 'REQUERIDA' : 'NO REQUERIDA'}`);
console.log(`Template cotización: ${c.templates.cotizacion || '(sin configurar)'}`);
console.log(`Template venta     : ${c.templates.venta || '(sin configurar)'}`);
console.log(`Template servicio  : ${c.templates.servicio || '(sin configurar)'}`);
console.log(`Template comprob.  : ${c.templates.comprobante || '(sin configurar)'}`);
console.log('');
if (!v.ok) {
    console.log(`❌ Faltan valores para enviar: ${v.faltantes.join(', ')}`);
    process.exitCode = 1;
} else if (!c.listo_webhook) {
    console.log('⚠️ Envío configurado, pero el webhook todavía no está completo/seguro.');
    process.exitCode = 1;
} else {
    console.log('✅ Configuración base lista para integración real con Meta.');
}
console.log('\nNo se muestran tokens ni secretos.\n');

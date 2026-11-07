require('dotenv').config();

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const errores = [];
const advertencias = [];
const ok = [];

function valor(nombre) {
    return String(process.env[nombre] || '').trim();
}

function exigir(condicion, mensaje) {
    if (condicion) ok.push(mensaje);
    else errores.push(mensaje);
}

function advertir(condicion, mensaje) {
    if (!condicion) advertencias.push(mensaje);
}

console.log('');
console.log('==============================================');
console.log(' DMV - VALIDACIÓN PREVIA A PRODUCCIÓN');
console.log('==============================================');
console.log('');

exigir(Boolean(valor('DB_SERVER')), 'DB_SERVER configurado');
exigir(Boolean(valor('DB_DATABASE')), 'DB_DATABASE configurado');
exigir(valor('JWT_SECRET').length >= 32, 'JWT_SECRET con al menos 32 caracteres');

const cors = valor('CORS_ORIGINS');
exigir(Boolean(cors), 'CORS_ORIGINS configurado');
exigir(!cors.includes('*'), 'CORS sin comodín *');

advertir(valor('NODE_ENV') === 'production', 'NODE_ENV todavía no está en production');
advertir(fs.existsSync(path.join(ROOT, '.env.example')), '.env.example no existe');
advertir(fs.existsSync(path.join(ROOT, '.gitignore')), '.gitignore no existe');

const app = fs.readFileSync(path.join(ROOT, 'backend', 'app.js'), 'utf8');
exigir(!app.includes('/api/gre-local'), 'Ruta experimental /api/gre-local eliminada');
exigir(!app.includes('/api/whatsapp-local'), 'Ruta experimental /api/whatsapp-local eliminada');

const waRoutes = fs.readFileSync(path.join(ROOT, 'backend', 'routes', 'whatsapp.routes.js'), 'utf8');
exigir(!waRoutes.includes("'/notificar'"), 'Ruta experimental /api/whatsapp/notificar eliminada');

const greModo = valor('GRE_MODE') || 'VALIDACION_LOCAL';
if (greModo === 'PRODUCCION') {
    for (const k of ['SUNAT_RUC','SUNAT_RAZON_SOCIAL','SUNAT_UBIGEO','SUNAT_CERT_P12','SUNAT_CERT_PASSWORD','GRE_CLIENT_ID','GRE_CLIENT_SECRET']) {
        exigir(Boolean(valor(k)), `${k} configurado para GRE PRODUCCION`);
    }
    exigir(Boolean(valor('GRE_SOL_USUARIO') || valor('SUNAT_SOL_USUARIO')), 'Usuario SOL configurado para GRE PRODUCCION');
    exigir(Boolean(valor('GRE_SOL_CLAVE') || valor('SUNAT_SOL_CLAVE')), 'Clave SOL configurada para GRE PRODUCCION');
}

const waTieneAlgo = Boolean(valor('WHATSAPP_PHONE_NUMBER_ID') || valor('WHATSAPP_ACCESS_TOKEN'));
if (waTieneAlgo) {
    exigir(Boolean(valor('WHATSAPP_PHONE_NUMBER_ID')), 'WHATSAPP_PHONE_NUMBER_ID configurado');
    exigir(Boolean(valor('WHATSAPP_ACCESS_TOKEN')), 'WHATSAPP_ACCESS_TOKEN configurado');
    exigir(Boolean(valor('WHATSAPP_VERIFY_TOKEN')), 'WHATSAPP_VERIFY_TOKEN configurado');
    if (valor('WHATSAPP_REQUIRE_SIGNATURE').toLowerCase() === 'true') {
        exigir(Boolean(valor('WHATSAPP_APP_SECRET')), 'WHATSAPP_APP_SECRET configurado para validar firma webhook');
    }
}

for (const m of ok) console.log(`✅ ${m}`);
for (const m of advertencias) console.log(`⚠️ ${m}`);
for (const m of errores) console.log(`❌ ${m}`);

console.log('');
console.log(`Correctos     : ${ok.length}`);
console.log(`Advertencias  : ${advertencias.length}`);
console.log(`Errores       : ${errores.length}`);
console.log('');
console.log('Nunca se imprimen valores de JWT, tokens, Clave SOL ni contraseñas.');

if (errores.length) process.exitCode = 1;

const fs = require('fs');
const path = require('path');

require('dotenv').config({
    path: path.resolve(process.cwd(), '.env')
});

function has(name) {
    return Boolean(String(process.env[name] || '').trim());
}

function safe(name) {
    return has(name) ? 'CONFIGURADO' : 'PENDIENTE';
}

const checks = [];
const warnings = [];

function ok(label, condition, warning) {
    checks.push({ label, condition });
    if (!condition && warning) warnings.push(warning);
}

ok('DB_SERVER', has('DB_SERVER'));
ok('DB_DATABASE', has('DB_DATABASE'));
ok('JWT_SECRET >= 32 caracteres',
    String(process.env.JWT_SECRET || '').length >= 32);
ok('CORS_ORIGINS', has('CORS_ORIGINS'));
ok('NODE_ENV=production',
    process.env.NODE_ENV === 'production',
    'NODE_ENV debe cambiarse a production solo el día del despliegue.');

const cors = String(process.env.CORS_ORIGINS || '');
ok('CORS sin comodín *',
    !cors.split(',').map(x => x.trim()).includes('*'));

const greReal =
    has('GRE_CLIENT_ID') &&
    has('GRE_CLIENT_SECRET') &&
    has('GRE_SOL_USUARIO') &&
    has('GRE_SOL_CLAVE');

const waReal =
    has('WHATSAPP_PHONE_NUMBER_ID') &&
    has('WHATSAPP_ACCESS_TOKEN');

console.log('');
console.log('==============================================');
console.log(' DMV - RELEASE PRECHECK EMPRESARIAL');
console.log('==============================================');
console.log('');

for (const c of checks) {
    console.log(`${c.condition ? '✅' : '⚠️'} ${c.label}`);
}

console.log('');
console.log(`GRE real               : ${greReal ? 'LISTO' : 'PENDIENTE CREDENCIALES'}`);
console.log(`WhatsApp real          : ${waReal ? 'LISTO' : 'PENDIENTE CREDENCIALES'}`);
console.log(`NODE_ENV               : ${process.env.NODE_ENV || '(sin configurar)'}`);

console.log('');
if (warnings.length) {
    console.log('Advertencias:');
    for (const w of warnings) {
        console.log(`- ${w}`);
    }
}

const critical =
    !has('DB_SERVER') ||
    !has('DB_DATABASE') ||
    String(process.env.JWT_SECRET || '').length < 32 ||
    !has('CORS_ORIGINS') ||
    cors.split(',').map(x => x.trim()).includes('*');

console.log('');
if (critical) {
    console.log('❌ PRECHECK NO APROBADO.');
    process.exit(1);
}

console.log('✅ PRECHECK APROBADO PARA CONTINUAR CON PREPARACIÓN.');
console.log('ℹ️ NODE_ENV=production y credenciales externas pueden mantenerse pendientes');
console.log('   hasta el momento real de despliegue.');

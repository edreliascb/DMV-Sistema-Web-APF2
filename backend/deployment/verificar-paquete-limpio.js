const fs = require('fs');
const path = require('path');

const root = process.cwd();
const forbidden = [
    '.env',
    'node_modules',
    '.git',
    'storage/gre-local',
    'storage/gre-auth',
    'storage/gre-envios',
    'storage/gre-estado',
    'storage/whatsapp/simulaciones'
];

console.log('');
console.log('==============================================');
console.log(' DMV - CHECKLIST PAQUETE LIMPIO');
console.log('==============================================');
console.log('');

let issues = 0;

for (const item of forbidden) {
    const exists = fs.existsSync(path.join(root, item));
    if (exists) {
        console.log(`⚠️ No incluir en ZIP final: ${item}`);
        issues++;
    } else {
        console.log(`✅ Ausente o fuera del paquete final: ${item}`);
    }
}

console.log('');
console.log('Archivos que SÍ deben incluirse:');
console.log('- package.json');
console.log('- package-lock.json');
console.log('- backend/');
console.log('- frontend/');
console.log('- database/');
console.log('- docs/');
console.log('- .env.example');
console.log('- evidencias/ (solo evidencias de entrega, sin secretos)');
console.log('');
console.log('ℹ️ Este comando no borra nada. Solo indica qué debe excluirse del ZIP final.');

if (issues === 0) {
    console.log('✅ Estructura lista para empaquetado limpio.');
}

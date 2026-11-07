const fs = require('fs');
const path = require('path');

const root = process.cwd();
const out = path.join(root, 'evidencias', 'apf3-final');
fs.mkdirSync(out, { recursive: true });

const required = [
    'docs/produccion/ARQUITECTURA_PRODUCCION.md',
    'docs/produccion/DESPLIEGUE_PRODUCCION.md',
    'docs/produccion/GESTION_SOLICITUDES_SERVICIO.md',
    'docs/produccion/GESTION_CAMBIOS_Y_REVERSION.md',
    'docs/produccion/PLAN_CONTINGENCIA.md',
    'docs/produccion/RESULTADOS_VALIDACION.md',
    'docs/produccion/SPRINT6_REVIEW_RETROSPECTIVA.md'
];

const status = required.map(file => ({
    file,
    exists: fs.existsSync(path.join(root, file))
}));

const payload = {
    generatedAt: new Date().toISOString(),
    project: 'DMV Suministros e Ingeniería',
    stage: 'APF3 - versión final',
    documentation: status,
    allPresent: status.every(x => x.exists)
};

const jsonPath = path.join(out, 'evidencia-documental-apf3.json');
fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2), 'utf8');

console.log('');
console.log('==============================================');
console.log(' DMV - EVIDENCIA DOCUMENTAL APF3');
console.log('==============================================');
console.log('');
for (const x of status) {
    console.log(`${x.exists ? '✅' : '❌'} ${x.file}`);
}
console.log('');
console.log(`Informe: ${jsonPath}`);
console.log('');
if (!payload.allPresent) {
    console.error('❌ Evidencia documental incompleta.');
    process.exit(1);
}
console.log('✅ Evidencia documental APF3 completa.');

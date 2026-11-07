const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = process.cwd();
const out = path.join(root, 'evidencias', 'release');
fs.mkdirSync(out, { recursive: true });

const files = [
    'package.json',
    'package-lock.json',
    'backend/app.js',
    'backend/tests/validar-apf3.js',
    'backend/deployment/validar-produccion.js',
    'backend/deployment/generar-evidencia.js',
    'docs/produccion/ARQUITECTURA_PRODUCCION.md',
    'docs/produccion/DESPLIEGUE_PRODUCCION.md',
    'docs/produccion/GESTION_SOLICITUDES_SERVICIO.md',
    'docs/produccion/GESTION_CAMBIOS_Y_REVERSION.md',
    'docs/produccion/PLAN_CONTINGENCIA.md',
    'docs/produccion/RESULTADOS_VALIDACION.md',
    'docs/produccion/SPRINT6_REVIEW_RETROSPECTIVA.md'
];

function sha256(file) {
    const data = fs.readFileSync(file);
    return crypto.createHash('sha256').update(data).digest('hex');
}

const manifest = {
    generatedAt: new Date().toISOString(),
    project: 'DMV Suministros e Ingeniería',
    releaseStatus: 'PREPARACION_PRODUCCION',
    files: []
};

for (const rel of files) {
    const abs = path.join(root, rel);
    manifest.files.push({
        file: rel,
        exists: fs.existsSync(abs),
        sha256: fs.existsSync(abs) ? sha256(abs) : null
    });
}

const output = path.join(out, 'release-manifest.json');
fs.writeFileSync(output, JSON.stringify(manifest, null, 2), 'utf8');

console.log('');
console.log('==============================================');
console.log(' DMV - RELEASE MANIFEST');
console.log('==============================================');
console.log('');
for (const f of manifest.files) {
    console.log(`${f.exists ? '✅' : '❌'} ${f.file}`);
}
console.log('');
console.log(`Manifest: ${output}`);

if (manifest.files.some(x => !x.exists)) {
    process.exit(1);
}

console.log('✅ Manifest de release generado.');

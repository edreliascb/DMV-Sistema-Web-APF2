require('dotenv').config();

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const BASE = String(process.env.TEST_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = path.join(ROOT, 'evidencias', 'despliegue');
fs.mkdirSync(outDir, { recursive: true });

async function consultar(ruta) {
    try {
        const r = await fetch(`${BASE}${ruta}`, { signal: AbortSignal.timeout(8000) });
        const text = await r.text();
        let body = null;
        try { body = text ? JSON.parse(text) : null; } catch { body = text.slice(0, 500); }
        return { ok: r.ok, status: r.status, body };
    } catch (e) {
        return { ok: false, status: 0, error: e.message };
    }
}

function esc(v) {
    return String(v ?? '').replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

(async () => {
    console.log('');
    console.log('==============================================');
    console.log(' DMV - EVIDENCIA DE DESPLIEGUE APF3');
    console.log('==============================================');
    console.log('');

    const test = spawnSync(process.execPath, ['--test', 'backend/tests/estructura.test.js'], {
        cwd: ROOT,
        encoding: 'utf8'
    });

    const [health, api, openapi] = await Promise.all([
        consultar('/api/health'),
        consultar('/api'),
        consultar('/api-docs/openapi.json')
    ]);

    const reporte = {
        generado_en: new Date().toISOString(),
        sistema: 'DMV Suministros e Ingeniería',
        proyecto: 'APF3',
        entorno: String(process.env.NODE_ENV || 'development'),
        servidor_objetivo: BASE,
        plataforma: {
            hostname: os.hostname(),
            sistema_operativo: `${os.platform()} ${os.release()}`,
            arquitectura: os.arch(),
            node: process.version
        },
        configuracion: {
            base_datos_configurada: Boolean(process.env.DB_SERVER && process.env.DB_DATABASE),
            cors_configurado: Boolean(process.env.CORS_ORIGINS),
            jwt_configurado: Boolean(process.env.JWT_SECRET),
            sunat_modo: process.env.SUNAT_MODE || 'NO_CONFIGURADO',
            gre_modo: process.env.GRE_MODE || 'VALIDACION_LOCAL',
            whatsapp_configurado: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN)
        },
        pruebas_estructurales: {
            ok: test.status === 0,
            exit_code: test.status,
            salida: `${test.stdout || ''}${test.stderr || ''}`.slice(0, 20000)
        },
        endpoints: {
            health,
            api,
            openapi
        }
    };

    const aprobado = reporte.pruebas_estructurales.ok && health.ok && api.ok && openapi.ok;
    reporte.despliegue_validado = aprobado;

    const jsonPath = path.join(outDir, `despliegue-${stamp}.json`);
    const htmlPath = path.join(outDir, `despliegue-${stamp}.html`);
    fs.writeFileSync(jsonPath, JSON.stringify(reporte, null, 2), 'utf8');

    const filas = [
        ['Pruebas estructurales', reporte.pruebas_estructurales.ok ? 'APROBADO' : 'FALLÓ'],
        ['API Health', health.ok ? `HTTP ${health.status}` : `FALLÓ (${health.error || health.status})`],
        ['API principal', api.ok ? `HTTP ${api.status}` : `FALLÓ (${api.error || api.status})`],
        ['OpenAPI', openapi.ok ? `HTTP ${openapi.status}` : `FALLÓ (${openapi.error || openapi.status})`],
        ['Base de datos configurada', reporte.configuracion.base_datos_configurada ? 'SÍ' : 'NO'],
        ['Entorno', reporte.entorno],
        ['GRE', reporte.configuracion.gre_modo],
        ['SUNAT', reporte.configuracion.sunat_modo],
        ['WhatsApp real configurado', reporte.configuracion.whatsapp_configurado ? 'SÍ' : 'NO']
    ];

    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Evidencia de despliegue DMV</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#14213d}h1{margin-bottom:4px}table{border-collapse:collapse;width:100%;max-width:900px}th,td{border:1px solid #ccd4e0;padding:10px;text-align:left}th{background:#eef3f8}.ok{color:#137333;font-weight:700}.bad{color:#b3261e;font-weight:700}pre{white-space:pre-wrap;background:#f6f8fa;padding:16px;border-radius:8px}</style></head><body><h1>DMV Suministros e Ingeniería</h1><p>Evidencia técnica de despliegue APF3</p><p><strong>Fecha:</strong> ${esc(reporte.generado_en)}<br><strong>Servidor:</strong> ${esc(BASE)}<br><strong>Node:</strong> ${esc(process.version)}<br><strong>Resultado:</strong> <span class="${aprobado?'ok':'bad'}">${aprobado?'VALIDADO':'CON OBSERVACIONES'}</span></p><table><thead><tr><th>Comprobación</th><th>Resultado</th></tr></thead><tbody>${filas.map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table><h2>Pruebas estructurales</h2><pre>${esc(reporte.pruebas_estructurales.salida)}</pre><p>Este informe no incluye contraseñas, tokens, Clave SOL ni secretos.</p></body></html>`;
    fs.writeFileSync(htmlPath, html, 'utf8');

    console.log(`Informe JSON: ${jsonPath}`);
    console.log(`Informe HTML: ${htmlPath}`);
    console.log('');
    console.log(aprobado ? '✅ Evidencia de despliegue generada y validada.' : '❌ Evidencia generada con observaciones. Revisa el servidor y las pruebas.');
    if (!aprobado) process.exitCode = 1;
})();

const fs = require('fs');
const path = require('path');
const readline = require('readline');

require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const ROOT = path.resolve(__dirname, '..', '..');
const EVID_DIR = path.join(ROOT, 'evidencias', 'validacion');
const BASE_URL = (process.env.TEST_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const TIMEOUT_MS = 7000;

const results = [];

function nowIso() { return new Date().toISOString(); }
function stamp() { return nowIso().replace(/[:.]/g, '-'); }

function push(name, ok, expected, actual, detail = '', status = 'PASS') {
  results.push({ name, ok, expected, actual, detail, status, fecha: nowIso() });
  const icon = status === 'SKIP' ? '⏭' : ok ? '✅' : '❌';
  console.log(`${icon} ${name}${detail ? ` — ${detail}` : ''}`);
}

async function request(method, endpoint, { token, body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
    let data = null;
    const ctype = response.headers.get('content-type') || '';
    if (ctype.includes('application/json')) {
      try { data = await response.json(); } catch { data = null; }
    } else {
      try { data = await response.text(); } catch { data = null; }
    }
    return { status: response.status, ok: response.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

async function checkStatus(name, method, endpoint, expectedStatuses, opts = {}) {
  try {
    const r = await request(method, endpoint, opts);
    const expected = Array.isArray(expectedStatuses) ? expectedStatuses : [expectedStatuses];
    const ok = expected.includes(r.status);
    push(name, ok, expected.join(' o '), r.status, ok ? '' : JSON.stringify(r.data)?.slice(0, 180));
    return r;
  } catch (e) {
    push(name, false, String(expectedStatuses), 'ERROR', e.name === 'AbortError' ? 'Tiempo de espera agotado' : e.message);
    return null;
  }
}

function ask(question, defaultValue = '') {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(`${question}${defaultValue ? ` [${defaultValue}]` : ''}: `, answer => {
      rl.close();
      resolve((answer || defaultValue).trim());
    });
  });
}

function askPassword(question) {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) return ask(question);
  return new Promise(resolve => {
    process.stdout.write(`${question}: `);
    let value = '';
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = ch => {
      if (ch === '\r' || ch === '\n') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off('data', onData);
        process.stdout.write('\n');
        resolve(value);
        return;
      }
      if (ch === '\u0003') process.exit(130);
      if (ch === '\u007f' || ch === '\b') {
        if (value.length) {
          value = value.slice(0, -1);
          process.stdout.write('\b \b');
        }
        return;
      }
      value += ch;
      process.stdout.write('*');
    };
    stdin.on('data', onData);
  });
}

async function login(usuario, password) {
  return request('POST', '/api/auth/login', { body: { usuario, password } });
}

function htmlEscape(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function saveEvidence(meta = {}) {
  fs.mkdirSync(EVID_DIR, { recursive: true });
  const id = stamp();
  const summary = {
    proyecto: 'DMV Suministros e Ingeniería - APF3',
    base_url: BASE_URL,
    ejecutado_en: nowIso(),
    ...meta,
    total: results.filter(r => r.status !== 'SKIP').length,
    aprobadas: results.filter(r => r.status !== 'SKIP' && r.ok).length,
    fallidas: results.filter(r => r.status !== 'SKIP' && !r.ok).length,
    omitidas: results.filter(r => r.status === 'SKIP').length,
    resultados: results
  };
  const jsonPath = path.join(EVID_DIR, `validacion-${id}.json`);
  const htmlPath = path.join(EVID_DIR, `validacion-${id}.html`);
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2));

  const rows = results.map(r => `<tr><td>${r.status === 'SKIP' ? 'OMITIDA' : r.ok ? 'APROBADA' : 'FALLIDA'}</td><td>${htmlEscape(r.name)}</td><td>${htmlEscape(r.expected)}</td><td>${htmlEscape(r.actual)}</td><td>${htmlEscape(r.detail)}</td></tr>`).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Validación APF3 - DMV</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#172033}h1{margin-bottom:4px}table{border-collapse:collapse;width:100%;margin-top:20px}th,td{border:1px solid #d8dee9;padding:8px;text-align:left;font-size:13px}th{background:#eef2f7}.ok{font-weight:bold}</style></head><body><h1>DMV - Evidencia de Validación APF3</h1><p>Fecha: ${htmlEscape(summary.ejecutado_en)}</p><p>Servidor: ${htmlEscape(BASE_URL)}</p><p><strong>Aprobadas:</strong> ${summary.aprobadas} &nbsp; <strong>Fallidas:</strong> ${summary.fallidas} &nbsp; <strong>Omitidas:</strong> ${summary.omitidas}</p><table><thead><tr><th>Estado</th><th>Prueba</th><th>Esperado</th><th>Obtenido</th><th>Detalle</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
  fs.writeFileSync(htmlPath, html);
  return { jsonPath, htmlPath, summary };
}

async function main() {
  console.log('\n==============================================');
  console.log(' DMV SUMINISTROS E INGENIERÍA - APF3');
  console.log(' VALIDACIÓN FUNCIONAL AUTOMATIZADA');
  console.log('==============================================\n');
  console.log(`Servidor objetivo: ${BASE_URL}\n`);

  const health = await checkStatus('API Health disponible', 'GET', '/api/health', 200);
  if (!health || health.status !== 200) {
    console.log('\nNo se pudo contactar al servidor. Ejecuta "npm run dev" en otra terminal y vuelve a ejecutar "npm run validar".');
    const ev = saveEvidence({ nota: 'Servidor no disponible' });
    console.log(`\nEvidencia: ${ev.htmlPath}`);
    process.exitCode = 1;
    return;
  }

  await checkStatus('API principal APF3 disponible', 'GET', '/api', 200);
  await checkStatus('OpenAPI disponible', 'GET', '/api-docs/openapi.json', 200);
  await checkStatus('Login vacío devuelve error controlado', 'POST', '/api/auth/login', 400, { body: {} });
  await checkStatus('Ruta protegida rechaza acceso sin JWT', 'GET', '/api/clientes', 401);

  const adminUser = process.env.TEST_ADMIN_USER || await ask('Usuario administrador', 'admin');
  const adminPass = process.env.TEST_ADMIN_PASSWORD || await askPassword('Contraseña del administrador (no se guarda)');

  let adminToken = null;
  let adminData = null;
  try {
    const r = await login(adminUser, adminPass);
    const ok = r.status === 200 && r.data?.token && r.data?.usuario?.rol === 'ADMINISTRADOR';
    push('Login ADMINISTRADOR', !!ok, '200 + JWT + rol ADMINISTRADOR', r.status, ok ? adminUser : (r.data?.mensaje || 'Respuesta inválida'));
    if (ok) { adminToken = r.data.token; adminData = r.data.usuario; }
  } catch (e) {
    push('Login ADMINISTRADOR', false, '200', 'ERROR', e.message);
  }

  if (adminToken) {
    const safeAdminChecks = [
      ['Perfil JWT', '/api/protected/perfil'],
      ['Ruta exclusiva ADMINISTRADOR', '/api/protected/admin'],
      ['Clientes', '/api/clientes'],
      ['Productos', '/api/productos'],
      ['Categorías administrables', '/api/categorias'],
      ['Cotizaciones', '/api/cotizaciones'],
      ['Alertas stock bajo', '/api/productos/alertas/stock-bajo'],
      ['Ventas', '/api/ventas'],
      ['Servicios técnicos', '/api/servicios'],
      ['Proveedores', '/api/proveedores'],
      ['Compras', '/api/compras'],
      ['Órdenes de compra', '/api/abastecimiento/ordenes'],
      ['Almacén e inventario físico', '/api/almacen/resumen'],
      ['Existencias por almacén', '/api/almacen/existencias'],
      ['Ajustes de inventario', '/api/almacen/ajustes'],
      ['Transferencias de almacén', '/api/almacen/transferencias'],
      ['Inventarios físicos', '/api/almacen/inventarios'],
      ['Caja actual', '/api/caja/actual'],
      ['Resumen financiero', '/api/finanzas/resumen'],
      ['Cuentas por cobrar', '/api/finanzas/cuentas-cobrar'],
      ['Cuentas por pagar', '/api/finanzas/cuentas-pagar'],
      ['Cuadre de caja', '/api/finanzas/cuadre/actual'],
      ['Rendimiento de técnicos', '/api/rendimiento-tecnicos'],
      ['Usuarios y Roles', '/api/usuarios'],
      ['Reportes', '/api/reportes/resumen'],
      ['Solicitudes TI', '/api/solicitudes'],
      ['Control de Cambios', '/api/cambios'],
      ['Capacidad y Rendimiento', '/api/capacidad/resumen'],
      ['Configuración SUNAT', '/api/comprobantes/configuracion'],
      ['Configuración GRE SUNAT', '/api/gre-sunat/configuracion'],
      ['Guías de Remisión Electrónica', '/api/gre-sunat'],
      ['Comprobantes SUNAT', '/api/comprobantes'],
      ['Resumen Diario SUNAT', '/api/resumenes-sunat'],
      ['Boletas pendientes Resumen Diario', '/api/resumenes-sunat/pendientes'],
      ['Configuración RUC/DNI', '/api/datos-peru/configuracion'],
      ['Configuración WhatsApp', '/api/whatsapp/configuracion'],
      ['Historial WhatsApp', '/api/whatsapp/historial'],
      ['Dashboard operativo', '/api/dashboard/resumen'],
      ['Auditoría y Bitácora', '/api/auditoria']
    ];
    for (const [name, endpoint] of safeAdminChecks) {
      await checkStatus(name, 'GET', endpoint, 200, { token: adminToken });
    }
  } else {
    push('Pruebas autenticadas ADMINISTRADOR', true, 'JWT admin', 'OMITIDAS', 'No se obtuvo token administrador', 'SKIP');
  }

  const testTecnico = (await ask('¿Deseas validar también el rol TÉCNICO? (S/N)', 'S')).toUpperCase().startsWith('S');
  if (testTecnico) {
    const techUser = process.env.TEST_TECNICO_USER || await ask('Usuario técnico', 'tecnico1');
    const techPass = process.env.TEST_TECNICO_PASSWORD || await askPassword('Contraseña del técnico (no se guarda)');
    if (!techPass) {
      push('Validación rol TÉCNICO', true, 'Credenciales técnico', 'OMITIDA', 'No se ingresó contraseña', 'SKIP');
    } else {
      try {
        const r = await login(techUser, techPass);
        const ok = r.status === 200 && r.data?.token && r.data?.usuario?.rol === 'TECNICO';
        push('Login TÉCNICO', !!ok, '200 + JWT + rol TECNICO', r.status, ok ? techUser : (r.data?.mensaje || 'Respuesta inválida'));
        if (ok) {
          const token = r.data.token;
          const idTecnico = Number(r.data.usuario.id_usuario);
          await checkStatus('Técnico accede a su área', 'GET', '/api/protected/tecnico', 200, { token });
          await checkStatus('Técnico NO accede a administración', 'GET', '/api/protected/admin', 403, { token });
          await checkStatus('Técnico NO accede a clientes', 'GET', '/api/clientes', 403, { token });
          await checkStatus('Técnico NO accede a usuarios', 'GET', '/api/usuarios', 403, { token });
          await checkStatus('Técnico NO accede a reportes administrativos', 'GET', '/api/reportes/resumen', 403, { token });
          await checkStatus('Técnico NO accede a control de cambios', 'GET', '/api/cambios', 403, { token });
          const srv = await checkStatus('Técnico puede consultar servicios', 'GET', '/api/servicios', 200, { token });
          if (srv?.status === 200) {
            const list = Array.isArray(srv.data?.servicios) ? srv.data.servicios : [];
            const foreign = list.filter(s => Number(s.id_tecnico) !== idTecnico);
            push('Técnico solo recibe servicios asignados a él', foreign.length === 0, `id_tecnico=${idTecnico}`, foreign.length ? `${foreign.length} servicio(s) ajeno(s)` : `${list.length} servicio(s) correctos`, list.length === 0 ? 'Sin servicios asignados: validación de filtro igualmente correcta' : '');
          }
        }
      } catch (e) {
        push('Validación rol TÉCNICO', false, 'Pruebas completas', 'ERROR', e.message);
      }
    }
  } else {
    push('Validación rol TÉCNICO', true, 'Opcional', 'OMITIDA', 'El usuario decidió omitirla', 'SKIP');
  }

  const ev = saveEvidence({ administrador: adminData ? adminData.usuario : null });
  console.log('\n==============================================');
  console.log(`APROBADAS: ${ev.summary.aprobadas}`);
  console.log(`FALLIDAS : ${ev.summary.fallidas}`);
  console.log(`OMITIDAS : ${ev.summary.omitidas}`);
  console.log('==============================================');
  console.log(`\nInforme HTML: ${ev.htmlPath}`);
  console.log(`Informe JSON: ${ev.jsonPath}\n`);

  if (ev.summary.fallidas > 0) process.exitCode = 1;
}

main().catch(err => {
  console.error('\n❌ Error de validación:', err.message || err);
  process.exitCode = 1;
});

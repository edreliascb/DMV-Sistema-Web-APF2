const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');

function exists(rel) {
  return fs.existsSync(path.join(ROOT, rel));
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

test('estructura principal del proyecto APF3', () => {
  const required = [
    'backend/app.js',
    'backend/config/db.js',
    'backend/middleware/auth.middleware.js',
    'frontend/index.html',
    'frontend/js/app.js',
    'database/dmv.sql',
    'package.json',
    '.env.example',
    '.gitignore'
  ];
  for (const rel of required) {
    assert.equal(exists(rel), true, `Falta ${rel}`);
  }
});

test('módulos APF3 críticos presentes', () => {
  const modules = [
    'usuarios',
    'reportes',
    'solicitudes',
    'cambios',
    'capacidad',
    'comprobantes',
    'dashboard',
    'auditoria',
    'whatsapp',
    'finanzas',
    'rendimiento-tecnicos',
    'categorias',
    'abastecimiento',
    'almacen',
    'gre-sunat'
  ];
  for (const mod of modules) {
    assert.equal(exists(`backend/controllers/${mod}.controller.js`), true, `Falta controlador ${mod}`);
    assert.equal(exists(`backend/routes/${mod}.routes.js`), true, `Falta ruta ${mod}`);
  }
});

test('app.js monta las rutas principales', () => {
  const app = read('backend/app.js');
  const mounts = [
    '/api/auth', '/api/clientes', '/api/productos', '/api/ventas', '/api/servicios',
    '/api/proveedores', '/api/compras', '/api/caja', '/api/usuarios', '/api/reportes',
    '/api/solicitudes', '/api/cambios', '/api/capacidad', '/api/comprobantes',
    '/api/dashboard', '/api/auditoria', '/api/whatsapp', '/api/finanzas', '/api/rendimiento-tecnicos', '/api/categorias', '/api/abastecimiento', '/api/almacen', '/api/gre-sunat', '/api/resumenes-sunat', '/api-docs'
  ];
  for (const mount of mounts) {
    assert.ok(app.includes(mount), `app.js no monta ${mount}`);
  }
});

test('controles de seguridad base presentes', () => {
  const app = read('backend/app.js');
  const auth = read('backend/middleware/auth.middleware.js');
  const login = read('backend/controllers/auth.controller.js');

  assert.ok(app.includes('helmet'), 'Helmet no aparece en app.js');
  assert.ok(app.includes('cors'), 'CORS no aparece en app.js');
  assert.ok(app.includes('rateLimit'), 'Rate limit no aparece en app.js');
  assert.ok(auth.includes('jwt.verify'), 'No se verifica JWT');
  assert.ok(auth.includes('Bearer'), 'No se valida formato Bearer');
  assert.ok(login.includes('bcrypt.compare'), 'No se compara password con bcrypt');
  assert.ok(login.includes('jwt.sign'), 'No se genera JWT');
});

test('configuración de ejemplo no contiene secretos reales', () => {
  const envExample = read('.env.example');

  assert.ok(envExample.includes('DB_DATABASE=DMV_APF2_DB'));
  assert.ok(envExample.includes('JWT_SECRET='));

  // SUNAT real: solo se permiten ambientes oficiales BETA o PRODUCCION.
  assert.match(envExample, /^SUNAT_MODE=(BETA|PRODUCCION)$/m);
  assert.match(envExample, /^SUNAT_RUC=$/m);
  assert.match(envExample, /^SUNAT_SOL_USUARIO=$/m);
  assert.match(envExample, /^SUNAT_SOL_CLAVE=$/m);
  assert.match(envExample, /^SUNAT_CERT_PASSWORD=$/m);

  // Consulta RUC/DNI puede trabajar en integración REAL o en modo de preparación local.
  assert.match(envExample, /^DATOS_PERU_MODE=(SIMULACION|REAL)$/m);

  // WhatsApp Cloud API real: secretos vacíos en la plantilla.
  assert.match(envExample, /^WHATSAPP_PHONE_NUMBER_ID=$/m);
  assert.match(envExample, /^WHATSAPP_ACCESS_TOKEN=$/m);
  assert.match(envExample, /^WHATSAPP_VERIFY_TOKEN=$/m);
  assert.match(envExample, /^WHATSAPP_APP_SECRET=$/m);
  assert.match(envExample, /^WHATSAPP_REQUIRE_SIGNATURE=true$/m);

  // Nueva GRE SUNAT: REST + OAuth 2.0. La plantilla no contiene credenciales reales.
  assert.match(envExample, /^GRE_MODE=VALIDACION_LOCAL$/m);
  assert.match(envExample, /^GRE_SERIE_REMITENTE=T001$/m);
  assert.match(envExample, /^GRE_CLIENT_ID=$/m);
  assert.match(envExample, /^GRE_CLIENT_SECRET=$/m);
  assert.match(envExample, /^GRE_SOL_USUARIO=$/m);
  assert.match(envExample, /^GRE_SOL_CLAVE=$/m);

  assert.equal(envExample.includes('Admin123*'), false, 'No dejar contraseña de admin conocida');
  assert.equal(envExample.includes('Tecnico123*'), false, 'No dejar contraseña de técnico conocida');
});

test('script SQL utiliza la base DMV_APF2_DB', () => {
  const sql = read('database/dmv.sql');
  assert.ok(sql.includes('DMV_APF2_DB'), 'dmv.sql debe usar DMV_APF2_DB');
});

test('todos los JavaScript tienen sintaxis válida', () => {
  const roots = [path.join(ROOT, 'backend'), path.join(ROOT, 'frontend', 'js')];
  const files = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && ent.name.endsWith('.js')) files.push(full);
    }
  };
  roots.forEach(walk);
  assert.ok(files.length > 0, 'No se encontraron archivos JS');
  for (const file of files) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  }
});

test('flujo Servicio -> Venta -> Caja -> SUNAT implementado', () => {
  assert.equal(
    exists('backend/services/ventas-servicios.service.js'),
    true,
    'Falta el esquema de ventas de servicios'
  );

  const ventasRoutes = read('backend/routes/ventas.routes.js');
  const ventasController = read('backend/controllers/ventas.controller.js');
  const frontend = read('frontend/js/app.js');
  const sunat = read('backend/services/sunat.service.js');

  assert.ok(
    ventasRoutes.includes('/desde-servicio/:id'),
    'Falta endpoint para cobrar servicios'
  );

  assert.ok(
    ventasController.includes('crearVentaDesdeServicio'),
    'Falta lógica transaccional de venta desde servicio'
  );

  assert.ok(
    frontend.includes('abrirCobroServicio'),
    'Falta interfaz de cobro de servicios'
  );

  assert.ok(
    sunat.includes("'ZZ'"),
    'SUNAT debe contemplar unidad de medida de servicios'
  );
});


test('SUNAT usa Resumen Diario real para boletas', () => {
  assert.equal(exists('backend/controllers/resumenes-sunat.controller.js'), true, 'Falta controlador de Resumen Diario');
  assert.equal(exists('backend/routes/resumenes-sunat.routes.js'), true, 'Falta ruta de Resumen Diario');
  assert.equal(exists('frontend/js/sunat-resumen.js'), true, 'Falta interfaz de Resumen Diario');

  const service = read('backend/services/sunat.service.js');
  const comprobantes = read('backend/controllers/comprobantes.controller.js');
  const resumenes = read('backend/controllers/resumenes-sunat.controller.js');

  assert.ok(service.includes('sendSummary'), 'Falta envío sendSummary');
  assert.ok(service.includes('getStatus'), 'Falta consulta getStatus');
  assert.ok(service.includes('SummaryDocuments'), 'Falta XML UBL de SummaryDocuments');
  assert.ok(service.includes("statusCode === '98'"), 'Falta manejo del estado 98 en proceso');
  assert.ok(comprobantes.includes('BOLETA_REQUIERE_RESUMEN_DIARIO'), 'Las boletas no deben usar sendBill individual');
  assert.ok(resumenes.includes('PENDIENTE_RESUMEN'), 'Falta gestión de boletas pendientes de resumen');
});


test('finanzas empresariales: crédito, pagos parciales y cuadre real', () => {
  assert.equal(exists('backend/services/finanzas.service.js'), true, 'Falta esquema financiero');
  assert.equal(exists('frontend/js/finanzas.js'), true, 'Falta interfaz financiera');
  const fin = read('backend/controllers/finanzas.controller.js');
  const caja = read('backend/controllers/caja.controller.js');
  const index = read('frontend/index.html');
  assert.ok(fin.includes('PagosVentas'), 'Falta cuentas por cobrar');
  assert.ok(fin.includes('PagosProveedores'), 'Falta cuentas por pagar');
  assert.ok(fin.includes('saldo_pendiente'), 'Falta control de saldo pendiente');
  assert.ok(fin.includes('VENCIDO'), 'Falta control de vencimientos');
  assert.ok(fin.includes('obtenerCuadreActual'), 'Falta cuadre de caja');
  assert.ok(caja.includes('diferencia_cierre'), 'Falta diferencia de cierre real');
  assert.ok(index.includes('data-section="finanzas"'), 'Falta módulo Finanzas en menú');
});


test('rendimiento técnico, historial 360 y alertas operativas', () => {
  assert.equal(exists('backend/controllers/rendimiento-tecnicos.controller.js'), true, 'Falta rendimiento de técnicos');
  assert.equal(exists('frontend/js/rendimiento-tecnicos.js'), true, 'Falta interfaz de rendimiento');
  assert.equal(exists('frontend/js/clientes-360.js'), true, 'Falta historial 360 de clientes');
  const clientes = read('backend/controllers/clientes.controller.js');
  const dashboard = read('backend/controllers/dashboard.controller.js');
  const index = read('frontend/index.html');
  assert.ok(clientes.includes('obtenerHistorialCliente'), 'Falta endpoint historial 360');
  assert.ok(dashboard.includes('cobrar_vencidas'), 'Faltan alertas financieras');
  assert.ok(dashboard.includes('servicios_atrasados'), 'Falta alerta de servicios atrasados');
  assert.ok(index.includes('data-section="rendimiento"'), 'Falta Rendimiento en menú');
  const docs = read('backend/docs/openapi.js');
  assert.ok(docs.includes('/rendimiento-tecnicos'), 'OpenAPI no documenta rendimiento técnico');
  assert.ok(docs.includes('/clientes/{id}/historial'), 'OpenAPI no documenta historial 360');
});


test('cotizaciones profesionales y categorías administrables', () => {
  assert.equal(exists('backend/controllers/categorias.controller.js'), true, 'Falta controlador de categorías');
  assert.equal(exists('backend/routes/categorias.routes.js'), true, 'Falta ruta de categorías');
  assert.equal(exists('frontend/js/categorias.js'), true, 'Falta interfaz de categorías');
  assert.equal(exists('frontend/js/cotizaciones-profesional.js'), true, 'Falta resumen profesional de cotizaciones');

  const cot = read('backend/controllers/cotizaciones.controller.js');
  const routes = read('backend/routes/cotizaciones.routes.js');
  const docs = read('backend/services/documentos.service.js');
  const migration = read('backend/migrations/apf3.migration.js');
  const dashboard = read('backend/controllers/dashboard.controller.js');

  assert.ok(cot.includes('validez_dias'), 'Cotización no controla vigencia');
  assert.ok(cot.includes('fecha_vencimiento'), 'Cotización no controla vencimiento');
  assert.ok(cot.includes("estado = 'VENCIDA'"), 'Cotización no vence automáticamente');
  assert.ok(routes.includes('/:id/pdf'), 'Falta descarga PDF de cotización');
  assert.ok(docs.includes('Valida hasta'), 'PDF no muestra vencimiento');
  assert.ok(migration.includes('condiciones_comerciales'), 'Migración no contempla condiciones comerciales');
  assert.ok(dashboard.includes('cotizaciones_por_vencer'), 'Dashboard no alerta cotizaciones por vencer');
});


test('abastecimiento: órdenes, recepción, compra y evaluación de proveedores', () => {
  assert.equal(exists('backend/services/abastecimiento.service.js'), true, 'Falta esquema de abastecimiento');
  assert.equal(exists('backend/controllers/abastecimiento.controller.js'), true, 'Falta controlador de abastecimiento');
  assert.equal(exists('backend/routes/abastecimiento.routes.js'), true, 'Falta ruta de abastecimiento');
  assert.equal(exists('frontend/js/abastecimiento.js'), true, 'Falta interfaz de órdenes de compra');

  const service = read('backend/services/abastecimiento.service.js');
  const controller = read('backend/controllers/abastecimiento.controller.js');
  const routes = read('backend/routes/abastecimiento.routes.js');
  const index = read('frontend/index.html');
  const docs = read('backend/docs/openapi.js');

  assert.ok(service.includes('OrdenesCompra'), 'Falta tabla OrdenesCompra');
  assert.ok(service.includes('RecepcionesCompra'), 'Falta tabla RecepcionesCompra');
  assert.ok(service.includes('EvaluacionesProveedor'), 'Falta tabla EvaluacionesProveedor');
  assert.ok(controller.includes('ENTRADA_RECEPCION'), 'La recepción debe registrar Kardex');
  assert.ok(controller.includes('stock_aplicado'), 'La compra desde recepción debe evitar doble stock');
  assert.ok(routes.includes('/recepciones/:id/registrar-compra'), 'Falta conversión de recepción a compra');
  assert.ok(index.includes('data-section="abastecimiento"'), 'Falta Órdenes de Compra en menú');
  assert.ok(docs.includes('/abastecimiento/ordenes'), 'OpenAPI no documenta abastecimiento');
});


test('almacén: existencias, transferencias, ajustes e inventario físico controlado', () => {
  assert.equal(exists('backend/services/almacen.service.js'), true, 'Falta servicio de almacén');
  assert.equal(exists('backend/controllers/almacen.controller.js'), true, 'Falta controlador de almacén');
  assert.equal(exists('backend/routes/almacen.routes.js'), true, 'Falta ruta de almacén');
  assert.equal(exists('frontend/js/almacen.js'), true, 'Falta interfaz de almacén');

  const service = read('backend/services/almacen.service.js');
  const controller = read('backend/controllers/almacen.controller.js');
  const routes = read('backend/routes/almacen.routes.js');
  const productos = read('backend/controllers/productos.controller.js');
  const index = read('frontend/index.html');

  assert.ok(service.includes('StockAlmacen'), 'Falta stock por almacén');
  assert.ok(service.includes('TransferenciasAlmacen'), 'Faltan transferencias entre almacenes');
  assert.ok(service.includes('InventariosFisicos'), 'Falta inventario físico');
  assert.ok(service.includes('TrazabilidadInventario'), 'Falta trazabilidad por lote/serie');
  assert.ok(controller.includes('aprobacion_excepcional'), 'Falta control de aprobación excepcional');
  assert.ok(routes.includes('/inventarios/:id/aprobar'), 'Falta aprobación del inventario físico');
  assert.ok(productos.includes('ajuste directo de stock está deshabilitado'), 'El stock directo debe estar bloqueado');
  assert.ok(index.includes('data-section="almacen"'), 'Falta Almacén en el menú');
});

test('GRE SUNAT usa API REST OAuth 2.0, ticket y CDR', () => {
  assert.equal(exists('backend/services/gre-sunat.service.js'), true, 'Falta servicio GRE SUNAT');
  assert.equal(exists('backend/services/gre-schema.service.js'), true, 'Falta esquema GRE SUNAT');
  assert.equal(exists('backend/controllers/gre-sunat.controller.js'), true, 'Falta controlador GRE SUNAT');
  assert.equal(exists('backend/routes/gre-sunat.routes.js'), true, 'Falta ruta GRE SUNAT');
  assert.equal(exists('frontend/js/gre-sunat.js'), true, 'Falta interfaz GRE SUNAT');

  const service = read('backend/services/gre-sunat.service.js');
  const controller = read('backend/controllers/gre-sunat.controller.js');
  const routes = read('backend/routes/gre-sunat.routes.js');
  const app = read('backend/app.js');

  assert.ok(service.includes('api-seguridad.sunat.gob.pe'), 'Falta OAuth oficial SUNAT');
  assert.ok(service.includes('api-cpe.sunat.gob.pe'), 'Falta API CPE SUNAT');
  assert.ok(service.includes('oauth2/token'), 'Falta endpoint de token OAuth 2.0');
  assert.ok(service.includes('arcGreZip'), 'Falta envío ZIP GRE en Base64');
  assert.ok(service.includes('hashZip'), 'Falta hash SHA-256 del ZIP');
  assert.ok(service.includes('/comprobantes/envios/'), 'Falta consulta del ticket GRE');
  assert.ok(service.includes('DespatchAdvice'), 'Falta XML UBL DespatchAdvice');
  assert.ok(service.includes("'VALIDACION_LOCAL'"), 'Falta modo seguro de validación local');
  assert.ok(controller.includes('desdeVenta'), 'Falta GRE desde venta');
  assert.ok(controller.includes('desdeTransferencia'), 'Falta GRE desde transferencia');
  assert.ok(routes.includes('/:id/consultar'), 'Falta consulta de ticket/CDR');
  assert.ok(app.includes('/api/gre-sunat'), 'Falta montar GRE en app.js');
});


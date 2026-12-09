const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {EventEmitter} = require('node:events');
function cargar(rel, dependencias) {
    const module = {exports:{}};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'), {module,require:n=>{if(!(n in dependencias))throw Error(n);return dependencias[n];},process:{env:{JWT_SECRET:'solo-prueba'}},console:{warn(){},error(){}}});
    return module.exports;
}
function escenario(opciones={}) {
    const claims = {id_usuario:1,usuario:'admin',rol:'ADMINISTRADOR',exp:Math.floor(Date.now()/1000)+600,...opciones.claims};
    let consultas=0, llamadas=0;
    const auth=cargar('middleware/auth.middleware.js', {
        jsonwebtoken:{verify(token,secret,opts){assert.equal(secret,'solo-prueba');assert.equal(opts.algorithms.join(','),'HS256');if(opciones.firmaInvalida)throw Error('firma');return claims;}},
        '../config/db':{async ejecutarConsulta(sql,params){consultas++;assert.match(sql,/WHERE u\.id_usuario = \?/);assert.equal(params[0],1);if(opciones.falloDB)throw Error('BD');return opciones.filas ?? [{id_usuario:1,usuario:'admin',nombre_rol:'ADMINISTRADOR',estado:true}];}}
    });
    const req={headers:{authorization:opciones.header===null?undefined:'Bearer prueba'}};
    const res={statusCode:200,status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;}};
    return {auth,req,res,next:()=>{llamadas++;},conteo:()=>({consultas,llamadas})};
}
async function comprobar(opciones,esperado,consultas,llamadas){const e=escenario(opciones);await e.auth.verificarToken(e.req,e.res,e.next);assert.equal(e.res.statusCode,esperado);assert.deepEqual(e.conteo(),{consultas,llamadas});return e;}
test('sesión activa y válida',()=>comprobar({},200,1,1));
test('sin token no consulta SQL',()=>comprobar({header:null},401,0,0));
test('firma rechazada no consulta SQL',()=>comprobar({firmaInvalida:true},401,0,0));
test('sesión vencida',()=>comprobar({claims:{exp:1}},401,0,0));
test('identificador inválido',()=>comprobar({claims:{id_usuario:0}},401,0,0));
test('cuenta eliminada',()=>comprobar({filas:[]},401,1,0));
test('cuenta deshabilitada',()=>comprobar({filas:[{id_usuario:1,usuario:'admin',nombre_rol:'ADMINISTRADOR',estado:false}]},401,1,0));
test('cambio de rol invalida sesión anterior',()=>comprobar({filas:[{id_usuario:1,usuario:'admin',nombre_rol:'VENTAS',estado:true}]},401,1,0));
test('cambio de nombre invalida sesión',()=>comprobar({filas:[{id_usuario:1,usuario:'otro',nombre_rol:'ADMINISTRADOR',estado:true}]},401,1,0));
test('fallo SQL no permite acceso',()=>comprobar({falloDB:true},503,1,0));
test('dos middlewares en la misma solicitud no duplican la consulta',async()=>{const e=await comprobar({},200,1,1);await e.auth.verificarToken(e.req,e.res,e.next);assert.deepEqual(e.conteo(),{consultas:1,llamadas:2});});
test('rol no autorizado recibe 403',async()=>{const e=await comprobar({},200,1,1);e.auth.permitirRoles('VENTAS')(e.req,e.res,e.next);assert.equal(e.res.statusCode,403);assert.equal(e.conteo().llamadas,1);});
async function audit(method,status,usuario){const inserts=[];const servicio=cargar('services/auditoria.service.js',{'../config/db':{async ejecutarConsulta(sql,params){if(params)inserts.push(Array.from(params));return [];}}});const req={method,originalUrl:'/api/empresa-perfil/fiscal?secreto=NO_GUARDAR',headers:{'x-forwarded-for':'IP-FALSA','user-agent':'navegador'},ip:'IP-EXPRESS',body:{clave:'NO_GUARDAR'},usuario};const res=new EventEmitter();res.statusCode=status;servicio.middlewareAuditoria(req,res,()=>{});res.emit('finish');await new Promise(r=>setImmediate(r));return inserts;}
test('lectura exitosa no llena bitácora',async()=>assert.equal((await audit('GET',200,{id_usuario:1})).length,0));
test('lectura autenticada denegada queda registrada',async()=>{const [a]=await audit('GET',403,{id_usuario:1,rol:'VENTAS'});assert.equal(a[3],'CONFIGURACION EMPRESARIAL');assert.equal(a[4],'ACCESO DENEGADO');assert.equal(a[8],403);});
test('auditoría no guarda cuerpo, query ni IP reenviada arbitraria',async()=>{const [a]=await audit('POST',200,{id_usuario:1});assert.equal(a[6],'/api/empresa-perfil/fiscal');assert.equal(a[9],'IP-EXPRESS');assert.ok(!JSON.stringify(a).includes('NO_GUARDAR'));});
test('menú conserva todas las secciones empresariales y no duplica identificadores',()=>{
    const html=fs.readFileSync(path.join(__dirname,'../../frontend/index.html'),'utf8');
    const nav=html.match(/<nav class="sidebar-nav">([\s\S]*?)<\/nav>/);
    assert.ok(nav, 'Falta navegación principal');
    const ids=Array.from(nav[1].matchAll(/data-section="([^"]+)"/g),m=>m[1]);
    const requeridos = ["bi-dmv", "dashboard", "reportes", "portal-clientes-dmv", "crm-dmv", "clientes", "cotizaciones", "ventas", "comprobantes", "gre", "productos", "fichas-dmv", "almacen", "proveedores", "calidad-dmv", "portal-proveedores-dmv", "evaluacion-proveedores-dmv", "compras", "abastecimiento", "despachos-dmv", "proyectos-dmv", "servicios", "taller-dmv", "mantenimiento-dmv", "garantias-dmv", "rendimiento", "rrhh-dmv", "activos-dmv", "documentos-dmv", "finanzas", "caja", "respaldos-dmv", "solicitudes", "cambios", "capacidad", "auditoria", "usuarios", "whatsapp"];
    assert.equal(new Set(ids).size, ids.length, 'Secciones duplicadas');
    for (const id of requeridos) assert.ok(ids.includes(id), `Falta sección ${id}`);
    assert.match(html,/js\/empresa-perfil\.js/);
    assert.match(html,/js\/clientes-eliminar\.js/);
    assert.match(html,/css\/dmv-menu-empresarial\.css/);
});

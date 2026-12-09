const test=require('node:test');const assert=require('node:assert/strict');const p=require('../services/empresa-perfil.service');const s=require('../services/sol-seguro.service');
const env={DMV_SOL_ENCRYPTION_KEY:'ab'.repeat(32),SUNAT_RUC:p.RUC_DMV};const sol={usuario:'USUARIO_TEST',clave:'clave ficticia 123'};const fiscal={ruc:p.RUC_DMV,razon_social:'DMV',nombre_comercial:'',direccion:'Calle ejemplo',ubigeo:'150117',departamento:'LIMA',provincia:'LIMA',distrito:'LOS OLIVOS',serie_factura:'F001',serie_boleta:'B001'};
test('cifrado reversible con clave correcta',()=>assert.deepEqual(s.descifrar(s.cifrar(sol,p.RUC_DMV,env),p.RUC_DMV,env),sol));
test('no persiste texto plano y nonce único',()=>{const a=s.cifrar(sol,p.RUC_DMV,env),b=s.cifrar(sol,p.RUC_DMV,env);assert.notEqual(a.iv,b.iv);assert.ok(!JSON.stringify(a).includes(sol.clave));});
test('rechaza llave incorrecta y RUC diferente',()=>{const a=s.cifrar(sol,p.RUC_DMV,env);assert.throws(()=>s.descifrar(a,p.RUC_DMV,{DMV_SOL_ENCRYPTION_KEY:'cd'.repeat(32)}));assert.throws(()=>s.descifrar(a,'20614517892',env));});
test('rechaza ausencia de llave y credenciales incompletas',()=>{assert.throws(()=>s.cifrar(sol,p.RUC_DMV,{}));assert.throws(()=>s.cifrar({usuario:'x',clave:''},p.RUC_DMV,env));});
test('bloquea emisor ajeno',()=>assert.throws(()=>p.prepararFiscal({fiscal,sol},null,{...env,SUNAT_RUC:'20614517892'})));
test('preserva secreto cuando no se reemplaza',()=>{const a=p.prepararFiscal({fiscal,sol},null,env);assert.deepEqual(p.prepararFiscal({fiscal},a,env).sol_cifrado,a.sol_cifrado);});
test('perfil público no contiene secreto',()=>{const a=p.prepararFiscal({fiscal,sol},null,env);assert.equal(p.fiscalPublico(a).sol_cifrado,undefined);});

const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function cliente(){const text=fs.readFileSync(path.join(__dirname,'../../frontend/js/app.js'),'utf8');const start=text.indexOf('function tokenVencidoLocal('),end=text.indexOf('/* =========================================================',start);const ctx={Date,atob,token:null,API:'/api',logout:0,avisos:0};ctx.cerrarSesion=()=>{ctx.logout++;ctx.token=null;};ctx.mostrarMensajeLogin=()=>{ctx.avisos++;};vm.createContext(ctx);vm.runInContext(text.slice(start,end),ctx);return ctx;}
function jwt(exp){return 'a.'+Buffer.from(JSON.stringify({exp})).toString('base64url')+'.b';}
test('sesión vencida no realiza llamadas',async()=>{const c=cliente();c.token=jwt(1);c.fetch=()=>{throw Error('no debe llamar');};await assert.rejects(()=>c.apiFetch('/clientes'),/Inicia sesión/);assert.equal(c.logout,1);});
test('401 anterior no cierra nueva sesión',async()=>{const c=cliente();c.token=jwt(Date.now()/1000+200);let responder;c.fetch=()=>new Promise(r=>{responder=r;});const pending=c.apiFetch('/clientes');c.token=jwt(Date.now()/1000+300);responder({status:401,ok:false,json:async()=>({mensaje:'expiró'})});await assert.rejects(()=>pending);assert.equal(c.logout,0);assert.ok(c.token);});

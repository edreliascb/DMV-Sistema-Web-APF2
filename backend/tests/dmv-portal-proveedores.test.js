 'use strict';const {test}=require('node:test'),a=require('node:assert/strict'),v=require('../services/dmv-portal-proveedores.service');
test('credencial de proveedor exclusiva y aleatoria',()=>{const k=v.credencial();a.equal(k.length,48);a.ok(v.valid(k));a.notEqual(k,v.credencial());a.equal(v.valid(v.secret()),false);a.equal(v.hash(k).length,64);});
test('sesiones distintas de JWT y de clientes',()=>{for(const t of ['a.b.c','pc28_'+v.secret(),'pv29_'+v.secret()])a.equal(v.bearer('Bearer '+t),null);const t='pp29_'+v.secret();a.equal(v.bearer('Bearer '+t),v.hash(t));});
test('paginación acotada',()=>{a.equal(v.page(2),25);for(const n of [0,-1,10001,1.5,'1 OR 1=1'])a.throws(()=>v.page(n));});
const local={secure:false,headers:{host:'localhost:3000'},socket:{remoteAddress:'127.0.0.1'}};
test('Portal publico seguro',()=>{
    const req={...local,secure:true};

    a.equal(v.disponible(req,{
        NODE_ENV:'production'
    }),false);

    a.equal(v.disponible(req,{
        NODE_ENV:'production',
        DMV_PORTAL_PROVEEDORES_PUBLICO:'false'
    }),false);

    a.equal(v.disponible(req,{
        NODE_ENV:'production',
        DMV_PORTAL_PROVEEDORES_PUBLICO:'true'
    }),true);

    a.equal(v.disponible({...req,secure:false},{
        NODE_ENV:'production',
        DMV_PORTAL_PROVEEDORES_PUBLICO:'true'
    }),false);
});
test('solo localhost directo',()=>{a.ok(v.disponible(local,{}));a.equal(v.disponible({...local,headers:{host:'localhost','x-forwarded-for':'8.8.8.8'}},{}),false);a.equal(v.disponible({...local,socket:{remoteAddress:'8.8.8.8'}},{}),false);});
for(const tipo of ['ordenes','pendientes','recepciones','partidas'])test('SQL acotado a proveedor autenticado: '+tipo,()=>{const h=v.hash(v.secret());const [s,p]=v.consulta(tipo,h,2);a.match(s,/c\.id_proveedor=o\.id_proveedor/);a.match(s,/a\.id_proveedor=c\.id_proveedor/);a.match(s,/a\.sesion_hash=\? AND a\.activo=1 AND a\.expira>SYSUTCDATETIME\(\) AND c\.estado=1/);a.match(s,/o\.estado IN \('APROBADA','PARCIAL'/);a.deepEqual(p,[h,25]);a.doesNotMatch(s,/SELECT \*|observaciones|clave_hash|EvaluacionesProveedor|SOLICITADA|CANCELADA/);});
test('pendientes excluye partidas completas',()=>a.match(v.consulta('pendientes','a'.repeat(64),1)[0],/d\.cantidad_recibida<d\.cantidad_solicitada/));
test('rechaza tipos ajenos y token inválido',()=>{for(const k of ['__proto__','evaluaciones','clientes','ordenes;DROP TABLE'])a.throws(()=>v.consulta(k,'a'.repeat(64),1));a.throws(()=>v.consulta('ordenes','abc',1));});
test('login válido guarda hashes y vence en 30 minutos',async()=>{const k=v.credencial();let args;const t=await v.login(async(s,p)=>{a.match(s,/a\.activo=1 AND c\.estado=1/);a.match(s,/DATEADD\(minute,30/);args=p;return [{id_proveedor:3}];},k);a.equal(args[0],v.hash(t));a.equal(args[1],v.hash(k));a.notEqual(args[1],k);});
test('login rechaza claves de cliente sin consultar',async()=>{a.equal(await v.login(()=>{throw Error('no');},v.secret()),null);a.equal(await v.login(async()=>[],v.credencial()),null);});
test('sesión exige una cuenta activa',async()=>{const h='a'.repeat(64);a.equal(await v.sesion(async()=>[],h),null);a.equal(await v.sesion(async()=>[{},{}],h),null);a.equal(await v.sesion(()=>{throw Error('no');},null),null);a.equal((await v.sesion(async(s,p)=>{a.deepEqual(p,[h]);a.match(s,/a\.expira>SYSUTCDATETIME/);return [{proveedor:'X'}];},h)).proveedor,'X');});

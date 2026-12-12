 'use strict';
const crypto=require('node:crypto');
const bad=(message,status=400)=>Object.assign(new Error(message),{status});
const id=v=>{if(!/^[1-9]\d{0,9}$/.test(String(v))||Number(v)>2147483647)throw bad('Identificador inválido.');return Number(v);};
const page=v=>{const n=id(v??1);if(n>10000)throw bad('Página inválida.');return (n-1)*25;};
const secret=()=>crypto.randomBytes(32).toString('base64url');
const credencial=()=> 'pv29_'+secret();
const valid=v=>typeof v==='string'&&/^pv29_[A-Za-z0-9_-]{43}$/.test(v);
const hash=v=>crypto.createHash('sha256').update(v,'utf8').digest('hex');
const bearer=v=>typeof v==='string'&&/^Bearer pp29_[A-Za-z0-9_-]{43}$/.test(v)?hash(v.slice(7)):null;
function disponible(req,env=process.env){
 if(env.DMV_PORTAL_PROVEEDORES_PUBLICO==='true'&&req.secure===true)return true;
 return env.NODE_ENV!=='production'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress)&&!req.headers['x-forwarded-for']&&!req.headers['x-forwarded-host']&&!req.headers['x-forwarded-proto']&&/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.headers.host||'');
}
const session=`a.sesion_hash=? AND a.activo=1 AND a.expira>SYSUTCDATETIME() AND c.estado=1`;
const scope=`JOIN dbo.DmvPortalProveedores a ON a.id_proveedor=c.id_proveedor WHERE ${session}`;
const datasets=Object.freeze({
 ordenes:`SELECT o.numero_orden referencia,CONVERT(char(10),o.fecha_emision,23) fecha,CONVERT(char(10),o.fecha_entrega_estimada,23) entrega,o.estado,o.total FROM dbo.OrdenesCompra o JOIN dbo.Proveedores c ON c.id_proveedor=o.id_proveedor ${scope} AND o.estado IN ('APROBADA','PARCIAL','RECIBIDA') ORDER BY o.id_orden DESC`,
 pendientes:`SELECT o.numero_orden referencia,p.codigo,p.nombre producto,d.cantidad_solicitada solicitada,d.cantidad_recibida recibida,d.cantidad_solicitada-d.cantidad_recibida pendiente,CONVERT(char(10),o.fecha_entrega_estimada,23) fecha FROM dbo.OrdenCompraDetalle d JOIN dbo.OrdenesCompra o ON o.id_orden=d.id_orden JOIN dbo.Productos p ON p.id_producto=d.id_producto JOIN dbo.Proveedores c ON c.id_proveedor=o.id_proveedor ${scope} AND o.estado IN ('APROBADA','PARCIAL') AND d.cantidad_recibida<d.cantidad_solicitada ORDER BY o.id_orden DESC,d.id_detalle`,
 recepciones:`SELECT r.id_recepcion referencia,o.numero_orden orden,CONVERT(char(10),r.fecha_recepcion,23) fecha,r.estado FROM dbo.RecepcionesCompra r JOIN dbo.OrdenesCompra o ON o.id_orden=r.id_orden JOIN dbo.Proveedores c ON c.id_proveedor=o.id_proveedor ${scope} AND o.estado IN ('APROBADA','PARCIAL','RECIBIDA') ORDER BY r.id_recepcion DESC`,
 partidas:`SELECT o.numero_orden referencia,p.codigo,p.nombre producto,d.cantidad_solicitada solicitada,d.cantidad_recibida recibida,d.costo_unitario costo,d.subtotal total FROM dbo.OrdenCompraDetalle d JOIN dbo.OrdenesCompra o ON o.id_orden=d.id_orden JOIN dbo.Productos p ON p.id_producto=d.id_producto JOIN dbo.Proveedores c ON c.id_proveedor=o.id_proveedor ${scope} AND o.estado IN ('APROBADA','PARCIAL','RECIBIDA') ORDER BY o.id_orden DESC,d.id_detalle`
});
function consulta(tipo,tokenHash,p){if(!Object.hasOwn(datasets,tipo)||typeof tokenHash!=='string'||!/^[a-f0-9]{64}$/.test(tokenHash))throw bad('Consulta inválida.');return [datasets[tipo]+' OFFSET ? ROWS FETCH NEXT 26 ROWS ONLY',[tokenHash,page(p)]];}
async function sesion(q,h){if(!h)return null;const r=await q(`SELECT c.razon_social proveedor,CONVERT(varchar(33),a.expira,126)+'Z' expira FROM dbo.Proveedores c JOIN dbo.DmvPortalProveedores a ON a.id_proveedor=c.id_proveedor WHERE ${session}`,[h]);return r.length===1?r[0]:null;}
async function login(q,clave){if(!valid(clave))return null;const token='pp29_'+secret();const rows=await q(`UPDATE a SET sesion_hash=?,expira=DATEADD(minute,30,SYSUTCDATETIME()) OUTPUT INSERTED.id_proveedor FROM dbo.DmvPortalProveedores a JOIN dbo.Proveedores c ON c.id_proveedor=a.id_proveedor WHERE a.clave_hash=? AND a.activo=1 AND c.estado=1`,[hash(token),hash(clave)]);return rows.length===1?token:null;}
module.exports={id,page,secret,credencial,valid,hash,bearer,disponible,consulta,sesion,login,bad};

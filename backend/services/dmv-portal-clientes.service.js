 'use strict';
const crypto=require('node:crypto');
const bad=(message,status=400)=>Object.assign(new Error(message),{status});
const id=v=>{if(!/^[1-9]\d{0,9}$/.test(String(v))||Number(v)>2147483647)throw bad('Identificador inválido.');return Number(v);};
const page=v=>{const n=id(v??1);if(n>10000)throw bad('Página inválida.');return (n-1)*25;};
const secret=()=>crypto.randomBytes(32).toString('base64url');
const valid=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
const hash=v=>crypto.createHash('sha256').update(v,'utf8').digest('hex');
const bearer=v=>typeof v==='string'&&/^Bearer pc28_[A-Za-z0-9_-]{43}$/.test(v)?hash(v.slice(7)):null;
function disponible(req,env=process.env){
 if(env.DMV_PORTAL_CLIENTES_PUBLICO==='true'&&req.secure===true)return true;
 return env.NODE_ENV!=='production'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress)&&!req.headers['x-forwarded-for']&&!req.headers['x-forwarded-host']&&!req.headers['x-forwarded-proto']&&/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.headers.host||'');
}
const session=`a.sesion_hash=? AND a.activo=1 AND a.expira>SYSUTCDATETIME() AND c.estado=1`;
const scope=`JOIN dbo.DmvPortalClientes a ON a.id_cliente=c.id_cliente WHERE ${session}`;
const datasets=Object.freeze({
 cotizaciones:`SELECT k.id_cotizacion referencia,CONVERT(char(10),k.fecha,23) fecha,k.estado,k.total FROM dbo.Cotizaciones k JOIN dbo.Clientes c ON c.id_cliente=k.id_cliente ${scope} AND k.estado IN ('APROBADA','CONVERTIDA','VENDIDA') ORDER BY k.id_cotizacion DESC`,
 ventas:`SELECT v.id_venta referencia,CONVERT(char(10),v.fecha,23) fecha,v.estado,v.total FROM dbo.Ventas v JOIN dbo.Clientes c ON c.id_cliente=v.id_cliente ${scope} AND v.estado='COMPLETADA' ORDER BY v.id_venta DESC`,
 despachos:`SELECT d.id_despacho referencia,v.id_venta venta,CONVERT(char(10),d.fecha_programada,23) fecha,d.estado FROM dbo.DmvDespachos d JOIN dbo.Ventas v ON v.id_venta=d.id_venta JOIN dbo.Clientes c ON c.id_cliente=v.id_cliente ${scope} AND v.estado='COMPLETADA' AND d.estado<>'CANCELADO' ORDER BY d.id_despacho DESC`,
 servicios:`SELECT s.id_servicio referencia,CONVERT(char(10),s.fecha_registro,23) fecha,s.estado FROM dbo.Servicios s JOIN dbo.Clientes c ON c.id_cliente=s.id_cliente ${scope} ORDER BY s.id_servicio DESC`,
 garantias:`SELECT r.id_registro referencia,s.id_servicio servicio,CONVERT(char(10),r.garantia_hasta,23) fecha,CASE WHEN r.garantia_hasta<CONVERT(date,DATEADD(hour,-5,SYSUTCDATETIME())) THEN 'VENCIDA' ELSE 'VIGENTE' END estado FROM dbo.DmvTallerRegistros r JOIN dbo.Servicios s ON s.id_servicio=r.id_servicio JOIN dbo.Clientes c ON c.id_cliente=s.id_cliente ${scope} AND r.tipo='GARANTIA' AND s.estado<>'CANCELADO' ORDER BY r.id_registro DESC`
});
function consulta(tipo,tokenHash,p){if(!Object.hasOwn(datasets,tipo)||typeof tokenHash!=='string'||!/^[a-f0-9]{64}$/.test(tokenHash))throw bad('Consulta inválida.');return [datasets[tipo]+' OFFSET ? ROWS FETCH NEXT 26 ROWS ONLY',[tokenHash,page(p)]];}
async function sesion(q,h){if(!h)return null;const r=await q(`SELECT c.nombres_razon_social cliente,CONVERT(varchar(33),a.expira,126)+'Z' expira FROM dbo.Clientes c JOIN dbo.DmvPortalClientes a ON a.id_cliente=c.id_cliente WHERE ${session}`,[h]);return r.length===1?r[0]:null;}
async function login(q,clave){if(!valid(clave))return null;const token='pc28_'+secret();const rows=await q(`UPDATE a SET sesion_hash=?,expira=DATEADD(minute,30,SYSUTCDATETIME()) OUTPUT INSERTED.id_cliente FROM dbo.DmvPortalClientes a JOIN dbo.Clientes c ON c.id_cliente=a.id_cliente WHERE a.clave_hash=? AND a.activo=1 AND c.estado=1`,[hash(token),hash(clave)]);return rows.length===1?token:null;}
module.exports={id,page,secret,valid,hash,bearer,disponible,consulta,sesion,login,bad};

'use strict';
// Consultas exclusivamente de lectura. No se crean tablas ni se invocan servicios externos.
const V="estado = 'COMPLETADA'", C="estado = 'REGISTRADA'";
function periodo(meses, ahora=new Date()) {
  if (![6,12].includes(meses)) throw new RangeError('Periodo inválido');
  const partes=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ahora);
  const p=Object.fromEntries(partes.map(x=>[x.type,x.value]));
  const base=Number(p.year)*12+Number(p.month)-1;
  const mes=n=>`${Math.floor(n/12)}-${String(n%12+1).padStart(2,'0')}`;
  const claves=Array.from({length:meses},(_,i)=>mes(base-meses+1+i));
  return {claves,desde:claves[0]+'-01',mesActual:mes(base),hoy:`${p.year}-${p.month}-${p.day}`,hasta:mes(base+1)+'-01'};
}
function importe(n){if(n===null||n===undefined||!Number.isFinite(Number(n)))throw new Error('Dato inválido');return Number(n);}
function mensual(filas,claves){const m=new Map(filas.map(f=>[f.mes, {total:importe(f.total),cantidad:importe(f.cantidad)}]));return claves.map(mes=>({mes,...(m.get(mes)||{total:0,cantidad:0})}));}
function variacion(actual,anterior){return anterior>0?Math.round((actual/anterior-1)*1000)/10:null;}
function consultas(p){
 const serie=(tabla,estado)=>[`SELECT CONVERT(char(7),fecha,120) mes, COUNT(*) cantidad, COALESCE(SUM(total),0) total FROM ${tabla} WHERE ${estado} AND fecha >= CONVERT(date,?) AND fecha < CONVERT(date,?) GROUP BY CONVERT(char(7),fecha,120) ORDER BY mes`,[p.desde,p.hasta]];
 const saldo=(tabla,estado)=>[`SELECT COUNT(*) cantidad, COALESCE(SUM(saldo_pendiente),0) total, COALESCE(SUM(CASE WHEN fecha_vencimiento < CONVERT(date,?) THEN saldo_pendiente ELSE 0 END),0) vencido, COALESCE(SUM(CASE WHEN fecha_vencimiento >= CONVERT(date,?) AND fecha_vencimiento < DATEADD(day,8,CONVERT(date,?)) THEN saldo_pendiente ELSE 0 END),0) proximo FROM ${tabla} WHERE ${estado} AND saldo_pendiente>0`,[p.hoy,p.hoy,p.hoy]];
 return {
  ventas:serie('Ventas',V),compras:serie('Compras',C),cobrar:saldo('Ventas',V),pagar:saldo('Compras',C),
  stock:[`SELECT COUNT(*) activos, COALESCE(SUM(CASE WHEN stock<=stock_minimo THEN 1 ELSE 0 END),0) bajo FROM Productos WHERE estado=1`,[]],
  reposicion:[`SELECT TOP (8) codigo,nombre,stock,stock_minimo FROM Productos WHERE estado=1 AND stock<=stock_minimo ORDER BY stock-stock_minimo, id_producto`,[]],
  cotizaciones:[`SELECT COUNT(*) pendientes, COALESCE(SUM(total),0) total FROM Cotizaciones WHERE estado IN ('PENDIENTE','APROBADA') AND (fecha_vencimiento IS NULL OR fecha_vencimiento >= CONVERT(date,?))`,[p.hoy]],
  servicios:[`SELECT COUNT(*) abiertos, COALESCE(SUM(CASE WHEN estado='PENDIENTE' THEN 1 ELSE 0 END),0) pendientes FROM Servicios WHERE estado IN ('PENDIENTE','ASIGNADO','EN PROCESO')`,[]],
  ranking:[`SELECT TOP (8) p.codigo,p.nombre, SUM(CAST(d.cantidad AS bigint)) unidades, SUM(d.subtotal) total FROM DetalleVenta d INNER JOIN Ventas v ON v.id_venta=d.id_venta INNER JOIN Productos p ON p.id_producto=d.id_producto WHERE v.estado='COMPLETADA' AND v.fecha>=CONVERT(date,?) AND v.fecha<CONVERT(date,?) GROUP BY p.id_producto,p.codigo,p.nombre ORDER BY SUM(d.subtotal) DESC,p.id_producto`,[p.desde,p.hasta]],
  caja:[`SELECT COALESCE(SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE 0 END),0) ingresos, COALESCE(SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto ELSE 0 END),0) egresos FROM MovimientosCaja WHERE fecha>=CONVERT(date,?) AND fecha<CONVERT(date,?)`,[p.mesActual+'-01',p.hasta]]
 };
}
async function generarGerencia(ejecutarConsulta, meses=6, ahora=new Date()){
 const p=periodo(meses,ahora), q=consultas(p), datos={}, noDisponibles=[];
 // Secuencial: limita la presión de consultas sobre SQL Server.
 for(const [k,[sql,args]] of Object.entries(q)){
  try {const filas=await ejecutarConsulta(sql,args);if(!Array.isArray(filas))throw new Error('Respuesta inválida');
   if(k==='ventas'||k==='compras')datos[k]=mensual(filas,p.claves);
   else if(k==='ranking'||k==='reposicion')datos[k]=filas;
   else {if(filas.length!==1)throw new Error('Agregado ausente');datos[k]=Object.fromEntries(Object.entries(filas[0]).map(([a,b])=>[a,importe(b)]));}
  }catch(_){datos[k]=null;noDisponibles.push(k);}
 }
 const resumen={};for(const k of ['ventas','compras']){const s=datos[k];resumen[k]=s?{...s.at(-1),variacion:variacion(s.at(-1).total,s.at(-2).total)}:null;}
 return {success:true,periodo:p,datos,resumen,noDisponibles,generado_en:ahora.toISOString()};
}
module.exports={periodo,mensual,variacion,consultas,generarGerencia};

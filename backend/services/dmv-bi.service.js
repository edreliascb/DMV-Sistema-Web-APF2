 'use strict';
function periodo(meses,ahora=new Date()){
 if(![3,6,12].includes(meses))throw new RangeError('Periodo inválido');
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit'}).formatToParts(ahora).map(x=>[x.type,x.value]));
 const n=Number(p.year)*12+Number(p.month)-1, key=i=>`${Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}`;
 return {anterior:key(n-2*meses)+'-01',desde:key(n-meses)+'-01',hasta:key(n)+'-01',claves:Array.from({length:2*meses},(_,i)=>key(n-2*meses+i)),meses};
}
function num(x){if(x===null||x===undefined||!Number.isFinite(Number(x)))throw new Error('Dato numérico inválido');return Number(x);}
function ratio(a,b){return b>0?a/b*100:null;}
function cambio(a,b){return b>0?(a/b-1)*100:null;}
function mensual(rows,p){const map=new Map(rows.map(x=>[x.mes,{total:num(x.total),cantidad:num(x.cantidad)}]));return p.claves.map(mes=>({mes,...(map.get(mes)||{total:0,cantidad:0})}));}
function resumen(s,p){if(!s)return null;const sum=a=>a.reduce((o,x)=>({total:o.total+x.total,cantidad:o.cantidad+x.cantidad}),{total:0,cantidad:0});const actual=sum(s.slice(p.meses)),anterior=sum(s.slice(0,p.meses));return {actual,anterior,variacion:cambio(actual.total,anterior.total),ticket:actual.cantidad>0?actual.total/actual.cantidad:null};}
function consultas(p){const args=[p.desde,p.hasta], rango='fecha>=CONVERT(date,?) AND fecha<CONVERT(date,?)';const serie=(t,e)=>[`SELECT CONVERT(char(7),fecha,120) mes,COUNT_BIG(*) cantidad,COALESCE(SUM(total),0) total FROM dbo.${t} WHERE estado='${e}' AND ${rango} GROUP BY CONVERT(char(7),fecha,120)`,[p.anterior,p.hasta]];return {
 ventas:serie('Ventas','COMPLETADA'),compras:serie('Compras','REGISTRADA'),
 clientes:[`SELECT TOP (10) c.nombres_razon_social cliente, SUM(v.total) total, COUNT_BIG(*) cantidad FROM dbo.Ventas v JOIN dbo.Clientes c ON c.id_cliente=v.id_cliente WHERE v.estado='COMPLETADA' AND v.fecha>=CONVERT(date,?) AND v.fecha<CONVERT(date,?) GROUP BY c.id_cliente,c.nombres_razon_social ORDER BY SUM(v.total) DESC,c.id_cliente`,args],
 origen:[`SELECT origen,COUNT_BIG(*) cantidad,COALESCE(SUM(total),0) total FROM dbo.Ventas WHERE estado='COMPLETADA' AND ${rango} GROUP BY origen ORDER BY SUM(total) DESC,origen`,args],
 conversion:[`SELECT COUNT_BIG(*) total,COUNT_BIG(CASE WHEN EXISTS_V=1 THEN 1 END) convertidas FROM (SELECT CASE WHEN EXISTS(SELECT 1 FROM dbo.Ventas v WHERE v.id_cotizacion=c.id_cotizacion AND v.estado='COMPLETADA') THEN 1 ELSE 0 END EXISTS_V FROM dbo.Cotizaciones c WHERE c.fecha>=CONVERT(date,?) AND c.fecha<CONVERT(date,?)) x`,args],
 crm:[`SELECT estado,COUNT_BIG(*) cantidad FROM dbo.DmvOportunidades WHERE creado>=DATEADD(hour,5,CONVERT(datetime2,CONVERT(date,?))) AND creado<DATEADD(hour,5,CONVERT(datetime2,CONVERT(date,?))) GROUP BY estado`,args],
 calidad:[`SELECT COUNT_BIG(*) inspecciones,COALESCE(SUM(CAST(cantidad AS bigint)),0) unidades,COALESCE(SUM(CAST(defectos AS bigint)),0) defectos FROM dbo.DmvInspecciones WHERE id_detalle_compra IS NOT NULL AND creado>=DATEADD(hour,5,CONVERT(datetime2,CONVERT(date,?))) AND creado<DATEADD(hour,5,CONVERT(datetime2,CONVERT(date,?)))`,args]
 };}
async function generar(q,meses,ahora=new Date()){
 const p=periodo(meses,ahora),datos={},noDisponibles=[];
 for(const [k,[sql,params]] of Object.entries(consultas(p))){try{const r=await q(sql,params);if(!Array.isArray(r))throw Error('Consulta inválida');if(k==='ventas'||k==='compras')datos[k]=mensual(r,p);else if(k==='conversion'||k==='calidad'){if(r.length!==1)throw Error('Agregado ausente');datos[k]=Object.fromEntries(Object.entries(r[0]).map(([a,b])=>[a,num(b)]));}else datos[k]=r.map(x=>({...x,cantidad:x.cantidad===undefined?undefined:num(x.cantidad),total:x.total===undefined?undefined:num(x.total)}));}catch{datos[k]=null;noDisponibles.push(k);}}
 const ventas=resumen(datos.ventas,p),compras=resumen(datos.compras,p);
 if(datos.conversion)datos.conversion.tasa=ratio(datos.conversion.convertidas,datos.conversion.total);
 if(datos.calidad)datos.calidad.tasa=ratio(datos.calidad.defectos,datos.calidad.unidades);
 if(datos.clientes)datos.clientes=datos.clientes.map(x=>({...x,participacion:ventas?ratio(x.total,ventas.actual.total):null}));
 return {periodo:p,ventas,compras,datos,noDisponibles,generado:ahora.toISOString()};
}
module.exports={periodo,num,ratio,cambio,mensual,resumen,consultas,generar};

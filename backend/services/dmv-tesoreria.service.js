'use strict';
// Solo lectura. Los importes provienen de registros operativos, no de extractos bancarios.
const tramos=['VENCIDO_31','VENCIDO_1_30','HOY_7','DIAS_8_30','MAS_30','SIN_FECHA'];
const tipos=['COBRAR','PAGAR'];
function periodo(meses=6,ahora=new Date()){
 if(![3,6,12].includes(meses))throw new RangeError('Selecciona 3, 6 o 12 meses.');
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ahora).map(x=>[x.type,x.value]));
 const hoy=`${p.year}-${p.month}-${p.day}`,base=Number(p.year)*12+Number(p.month)-1;
 const mes=n=>`${Math.floor(n/12)}-${String(n%12+1).padStart(2,'0')}`;
 const claves=Array.from({length:meses},(_,i)=>mes(base-meses+1+i));
 return {hoy,desde:claves[0]+'-01',claves};
}
const cuentas=`SELECT 'COBRAR' tipo,v.id_venta id, c.nombres_razon_social tercero,v.saldo_pendiente saldo,v.fecha_vencimiento vencimiento,v.total,v.total_pagado FROM dbo.Ventas v LEFT JOIN dbo.Clientes c ON c.id_cliente=v.id_cliente WHERE v.estado='COMPLETADA' UNION ALL SELECT 'PAGAR',c.id_compra,p.razon_social,c.saldo_pendiente,c.fecha_vencimiento,c.total,c.total_pagado FROM dbo.Compras c LEFT JOIN dbo.Proveedores p ON p.id_proveedor=c.id_proveedor WHERE c.estado='REGISTRADA'`;
function consultas(p){return {
 antiguedad:[`WITH cuentas AS (${cuentas}), clasif AS (SELECT tipo,saldo,CASE WHEN vencimiento IS NULL THEN 'SIN_FECHA' WHEN vencimiento<DATEADD(day,-30,CONVERT(date,?)) THEN 'VENCIDO_31' WHEN vencimiento<CONVERT(date,?) THEN 'VENCIDO_1_30' WHEN vencimiento<DATEADD(day,8,CONVERT(date,?)) THEN 'HOY_7' WHEN vencimiento<DATEADD(day,31,CONVERT(date,?)) THEN 'DIAS_8_30' ELSE 'MAS_30' END tramo FROM cuentas WHERE saldo>0) SELECT tipo,tramo,COUNT(*) cantidad,SUM(saldo) importe FROM clasif GROUP BY tipo,tramo`,[p.hoy,p.hoy,p.hoy,p.hoy]],
 agenda:[`WITH cuentas AS (${cuentas}) SELECT TOP (50) tipo,id,tercero,saldo,CONVERT(char(10),vencimiento,23) vencimiento,DATEDIFF(day,CONVERT(date,?),vencimiento) dias FROM cuentas WHERE saldo>0 AND (vencimiento IS NULL OR vencimiento<DATEADD(day,31,CONVERT(date,?))) ORDER BY CASE WHEN vencimiento IS NULL THEN 1 ELSE 0 END,vencimiento,tipo,id`,[p.hoy,p.hoy]],
 flujo:[`SELECT CONVERT(char(7),fecha,120) mes, SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE 0 END) ingresos,SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto ELSE 0 END) egresos FROM dbo.MovimientosCaja WHERE fecha>=CONVERT(date,?) AND fecha<DATEADD(day,1,CONVERT(date,?)) GROUP BY CONVERT(char(7),fecha,120) ORDER BY mes`,[p.desde,p.hoy]],
 metodos:[`SELECT COALESCE(NULLIF(LTRIM(RTRIM(metodo_pago)),''),'NO_ESPECIFICADO') metodo,COUNT(*) cantidad,SUM(CASE WHEN tipo_movimiento='INGRESO' THEN monto ELSE 0 END) ingresos,SUM(CASE WHEN tipo_movimiento='EGRESO' THEN monto ELSE 0 END) egresos FROM dbo.MovimientosCaja WHERE fecha>=CONVERT(date,?) AND fecha<DATEADD(day,1,CONVERT(date,?)) GROUP BY COALESCE(NULLIF(LTRIM(RTRIM(metodo_pago)),''),'NO_ESPECIFICADO') ORDER BY metodo`,[p.desde,p.hoy]],
 calidad:[`WITH cuentas AS (${cuentas}) SELECT tipo, SUM(CASE WHEN saldo IS NULL OR total_pagado IS NULL THEN 1 ELSE 0 END) sin_datos,SUM(CASE WHEN saldo<0 OR total_pagado<0 OR ABS(total-total_pagado-saldo)>0.01 THEN 1 ELSE 0 END) descuadres,SUM(CASE WHEN saldo>0 AND vencimiento IS NULL THEN 1 ELSE 0 END) sin_fecha FROM cuentas GROUP BY tipo`,[]],
 excluidos:[`SELECT 'COBRAR' tipo,COUNT(*) cantidad,COALESCE(SUM(saldo_pendiente),0) importe FROM dbo.Ventas WHERE estado<>'COMPLETADA' AND saldo_pendiente>0 UNION ALL SELECT 'PAGAR',COUNT(*),COALESCE(SUM(saldo_pendiente),0) FROM dbo.Compras WHERE estado<>'REGISTRADA' AND saldo_pendiente>0`,[]]
};}
function num(x){if(x===null||x===undefined||!Number.isFinite(Number(x)))throw new Error('Dato numérico no disponible');return Number(x);}
function cent(x){return Math.round(num(x)*100);}
function antiguedad(filas){const r=Object.fromEntries(tipos.map(t=>[t,Object.fromEntries(tramos.map(k=>[k,{cantidad:0,importe:0}]))]));for(const f of filas){if(!tipos.includes(f.tipo)||!tramos.includes(f.tramo))throw new Error('Tramo inválido');r[f.tipo][f.tramo]={cantidad:num(f.cantidad),importe:cent(f.importe)/100};}return r;}
function serie(filas,claves){const m=new Map(filas.map(f=>[f.mes,{ingresos:cent(f.ingresos),egresos:cent(f.egresos)}]));return claves.map(mes=>{const x=m.get(mes)||{ingresos:0,egresos:0};return {mes,ingresos:x.ingresos/100,egresos:x.egresos/100,neto:(x.ingresos-x.egresos)/100};});}
async function generar(q,meses,ahora=new Date()){
 const p=periodo(meses,ahora),datos={},noDisponibles=[];
 for(const [k,[sql,args]] of Object.entries(consultas(p))){try{const filas=await q(sql,args);if(!Array.isArray(filas))throw new Error('Respuesta inválida');datos[k]=k==='antiguedad'?antiguedad(filas):k==='flujo'?serie(filas,p.claves):filas;}catch(_){datos[k]=null;noDisponibles.push(k);}}
 return {success:true,periodo:p,datos,noDisponibles};
}
module.exports={periodo,consultas,antiguedad,serie,generar,tramos};

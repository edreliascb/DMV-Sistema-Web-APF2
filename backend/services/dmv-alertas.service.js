'use strict';
// Consultas agregadas de solo lectura; cada registro se cuenta como máximo una vez por categoría.
function hoy(ahora=new Date()) {const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ahora).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
const definiciones=[
 ['stock','Productos con stock bajo','productos', 'dbo.Productos','estado=1 AND stock<=stock_minimo',null],
 ['cotizaciones','Cotizaciones pendientes de vencer','cotizaciones','dbo.Cotizaciones',"estado='PENDIENTE'",'fecha_vencimiento'],
 ['cobros','Cuentas por cobrar','finanzas','dbo.Ventas',"estado='COMPLETADA' AND saldo_pendiente>0",'fecha_vencimiento'],
 ['pagos','Cuentas por pagar','finanzas','dbo.Compras',"estado='REGISTRADA' AND saldo_pendiente>0",'fecha_vencimiento'],
 ['proyectos','Proyectos con fecha límite','proyectos-dmv','dbo.DmvProyectos',"estado IN ('PLANIFICADO','EN_CURSO','PAUSADO')",'fin'],
 ['mantenimientos','Mantenimientos programados','mantenimiento-dmv','dbo.DmvMantenimientos',"estado='PROGRAMADO'",'fecha'],
 ['garantias','Garantías próximas a vencer','garantias-dmv','dbo.DmvTallerRegistros',"tipo='GARANTIA'",'garantia_hasta'],
 ['servicios','Servicios pendientes de atención','servicios','dbo.Servicios',"estado='PENDIENTE'",null]
];
function consultas(fecha){return definiciones.map(([id,titulo,modulo,tabla,filtro,campo])=>{
 const base={id,titulo,modulo};
 if(!campo)return {...base,sql:`SELECT COUNT_BIG(*) prioridad,CAST(0 AS bigint) proximos FROM ${tabla} WHERE ${filtro}`,args:[]};
 // Las garantías históricas vencidas no generan una alerta permanente.
 const inicio=id==='garantias'?` AND ${campo}>=CONVERT(date,?)`:'';
 return {...base,sql:`SELECT COUNT_BIG(CASE WHEN ${campo}<CONVERT(date,?) THEN 1 END) prioridad,COUNT_BIG(CASE WHEN ${campo}>=CONVERT(date,?) THEN 1 END) proximos FROM ${tabla} WHERE ${filtro} AND ${campo}<DATEADD(day,8,CONVERT(date,?))${inicio}`,args:[fecha,fecha,fecha,...(inicio?[fecha]:[])]};
});}
function cantidad(x){if(x===null||x===undefined||x===''||!['number','string','bigint'].includes(typeof x)||!Number.isSafeInteger(Number(x))||Number(x)<0)throw Error('Conteo inválido');return Number(x);}
async function generar(q,ahora=new Date()){
 const fecha=hoy(ahora),categorias=[];
 for(const {sql,args,...base} of consultas(fecha)){
  try{const filas=await q(sql,args);if(!Array.isArray(filas)||filas.length!==1)throw Error('Conteo no disponible');const prioridad=cantidad(filas[0].prioridad),proximos=cantidad(filas[0].proximos);categorias.push({...base,prioridad,proximos,disponible:true});}
  catch{categorias.push({...base,prioridad:null,proximos:null,disponible:false});}
 }
 const total=categorias.reduce((a,c)=>a+(c.prioridad??0)+(c.proximos??0),0);
 return {fecha,total,completo:categorias.every(c=>c.disponible),categorias};
}
module.exports={hoy,consultas,cantidad,generar};

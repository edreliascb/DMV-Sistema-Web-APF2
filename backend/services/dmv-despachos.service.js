'use strict';
const ESTADOS=['PROGRAMADO','EN_RUTA','INCIDENCIA','ENTREGADO','CANCELADO'];
const FLUJO={PROGRAMADO:['EN_RUTA','CANCELADO'],EN_RUTA:['INCIDENCIA','ENTREGADO'],INCIDENCIA:['EN_RUTA','CANCELADO'],ENTREGADO:[],CANCELADO:[]};
function check(ok,msg){if(!ok)throw Object.assign(Error(msg),{status:400});}
function text(v,max,min=0){check(typeof v==='string'&&!/[\x00-\x1f\x7f]/.test(v),'Texto inválido.');v=v.trim();check(v.length>=min&&v.length<=max,'Longitud inválida.');return v;}
function id(v,max=2147483646){check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=max,'Identificador inválido.');return Number(v);}
function date(v){check(typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v),'Fecha inválida.');let d=new Date(v+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Fecha inválida.');return v;}
function choice(v,a){check(a.includes(v),'Opción inválida.');return v;}
function plan(b){check(b&&typeof b==='object','Datos inválidos.');return [id(b.id_venta),id(b.id_activo),id(b.id_trabajador),date(b.fecha_programada),text(b.destino,250,4),text(b.ruta,120,2),text(b.nota,300,3)];}
function transition(b){check(b&&typeof b==='object','Datos inválidos.');let from=choice(b.actual,ESTADOS),to=choice(b.estado,ESTADOS);check(FLUJO[from].includes(to),'Transición no permitida.');let receptor=text(b.receptor??'',120,to==='ENTREGADO'?3:0);check(to==='ENTREGADO'||!receptor,'Receptor solo para entrega.');return [id(b.version),from,to,receptor,text(b.nota,300,3)];}
module.exports={ESTADOS,FLUJO,text,id,date,choice,plan,transition};

 'use strict';
const ESTADOS=['NUEVA','CONTACTADA','NEGOCIACION','GANADA','PERDIDA'];
const ABIERTAS=ESTADOS.slice(0,3);
const FLUJO={NUEVA:['CONTACTADA','PERDIDA'],CONTACTADA:['NEGOCIACION','GANADA','PERDIDA'],NEGOCIACION:['GANADA','PERDIDA'],GANADA:[],PERDIDA:[]};
function check(ok,msg){if(!ok)throw Object.assign(Error(msg),{status:400});}
function text(v,max,min=0){check(typeof v==='string'&&!/[\x00-\x1f\x7f]/.test(v),'Texto inválido.');v=v.trim();check(v.length>=min&&v.length<=max,'Longitud de texto inválida.');return v;}
function id(v,max=2147483646){check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=max,'Identificador inválido.');return Number(v);}
function optionalId(v){return v===null||v===''||v===undefined?null:id(v);}
function date(v){if(v===null||v===''||v===undefined)return null;check(typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v),'Fecha inválida.');let d=new Date(v+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Fecha inválida.');return v;}
function amount(v){check(typeof v==='string'&&/^\d{1,10}(\.\d{1,2})?$/.test(v),'Importe inválido. Usa hasta 10 enteros y 2 decimales.');return v;}
function choice(v,a){check(a.includes(v),'Opción inválida.');return v;}
function create(b){check(b&&typeof b==='object','Datos inválidos.');return [id(b.id_cliente),id(b.id_responsable),optionalId(b.id_cotizacion),text(b.titulo,160,3),amount(b.monto),date(b.proxima_fecha),text(b.proxima_accion??'',180),text(b.nota,300,3)];}
function follow(b){check(b&&typeof b==='object','Datos inválidos.');const actual=choice(b.actual,ABIERTAS),estado=choice(b.estado,ESTADOS);check(actual===estado||FLUJO[actual].includes(estado),'Transición no permitida.');const fecha=date(b.proxima_fecha),accion=text(b.proxima_accion??'',180);check(ABIERTAS.includes(estado)||(!fecha&&!accion),'Una oportunidad cerrada no admite agenda pendiente.');return [id(b.version),actual,estado,fecha,accion,choice(b.canal,['LLAMADA','CORREO','REUNION','WHATSAPP','INTERNO']),text(b.nota,300,3)];}
module.exports={ESTADOS,ABIERTAS,FLUJO,text,id,date,amount,choice,create,follow};

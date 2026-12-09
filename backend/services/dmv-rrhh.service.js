'use strict';
function check(ok,m){if(!ok)throw Object.assign(new Error(m),{status:400});}
function text(v,max,min=0){check(typeof v==='string'&&!/[\x00-\x1f\x7f]/.test(v),'Texto inválido.');v=v.trim();check(v.length>=min&&v.length<=max,'Longitud inválida.');return v;}
function id(v,max=2147483646){check((typeof v==='string'&&/^\d+$/.test(v)||typeof v==='number')&&Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=max,'Identificador inválido.');return Number(v);}
function date(v){check(typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v),'Fecha inválida.');const d=new Date(v+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Fecha inválida.');return v;}
function choice(v,options){check(options.includes(v),'Opción inválida.');return v;}
function worker(b){const codigo=text(b.codigo,30,2).toUpperCase();check(/^[A-Z0-9_-]+$/.test(codigo),'Código inválido.');check(typeof b.activo==='boolean','Estado inválido.');return [codigo,text(b.nombre,160,3),text(b.area,80,2),text(b.cargo,80,2),date(b.ingreso),text(b.horario,100),b.activo?1:0];}
function attendance(b){const estado=choice(b.estado,['PRESENTE','AUSENTE','JUSTIFICADO']);const time=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);if(estado==='PRESENTE')check(time(b.entrada)&&time(b.salida)&&b.salida>b.entrada,'Horas inválidas; solo turnos del mismo día.');else check(!b.entrada&&!b.salida,'No corresponde registrar horas.');return [id(b.id_trabajador),date(b.fecha),b.entrada||null,b.salida||null,estado,text(b.nota??'',300)];}
function leave(b){const inicio=date(b.inicio),fin=date(b.fin);check(fin>=inicio,'Fechas invertidas.');return [id(b.id_trabajador),choice(b.tipo,['PERMISO','VACACIONES']),inicio,fin,text(b.nota??'',300)];}
function activity(b){const p=b.id_proyecto?id(b.id_proyecto):null,s=b.id_servicio?id(b.id_servicio):null;check(!(p&&s),'Selecciona un solo origen.');return [id(b.id_trabajador),text(b.titulo,160,3),date(b.fecha),p,s,text(b.nota??'',300)];}
function transition(kind,from,to){const graph=kind==='permisos'?{PENDIENTE:['APROBADO','RECHAZADO','CANCELADO'],APROBADO:['CANCELADO']}:{PENDIENTE:['EN_CURSO','CANCELADO'],EN_CURSO:['FINALIZADO','CANCELADO']};check((graph[from]||[]).includes(to),'Transición no permitida.');return to;}
module.exports={id,text,date,worker,attendance,leave,activity,transition};

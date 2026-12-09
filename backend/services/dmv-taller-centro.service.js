'use strict';
const {id}=require('./dmv-taller.service');
function check(ok,msg){if(!ok){const e=new Error(msg);e.status=400;throw e;}}
function text(v,max,required=true){check(typeof v==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v),'Texto inválido.');const s=v.trim();check(s.length<=max&&(!required||s.length>0),'Texto obligatorio o demasiado largo.');return s;}
function date(v){check(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&v>='1900-01-01'&&v<='2100-12-31','Fecha inválida.');const d=new Date(v+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Fecha inválida.');return v;}
function filtro(q={}){const buscar=text(q.buscar??'',100,false);const pagina=Number(q.pagina??1);check(Number.isInteger(pagina)&&pagina>=1&&pagina<=100000,'Página inválida.');return {buscar,pagina,offset:(pagina-1)*30};}
function programar(b){return {id_servicio:id(b.id_servicio),fecha:date(b.fecha),actividad:text(b.actividad,180),detalle:text(b.detalle,1000)};}
function cerrar(b){check(['REALIZADO','CANCELADO'].includes(b.estado),'Estado inválido.');return {estado:b.estado,resultado:text(b.resultado,1000)};}
module.exports={filtro,programar,cerrar};

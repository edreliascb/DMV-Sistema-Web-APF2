 'use strict';
function check(ok,msg){if(!ok)throw Object.assign(Error(msg),{status:400});}
function id(x){check((typeof x==='number'||typeof x==='string'&&/^\d+$/.test(x))&&Number.isSafeInteger(Number(x))&&Number(x)>0&&Number(x)<2147483647,'Identificador inválido.');return Number(x);}
function text(x,max,min=0){check(typeof x==='string'&&!/[\x00-\x1f\x7f]/.test(x),'Texto inválido.');x=x.trim();check(x.length>=min&&x.length<=max,'Longitud de texto inválida.');return x;}
function score(x){check((typeof x==='number'||typeof x==='string'&&/^[1-5]$/.test(x))&&Number.isInteger(Number(x))&&Number(x)>=1&&Number(x)<=5,'Calificación de 1 a 5.');return Number(x);}
function date(x){check(typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x),'Fecha inválida.');const d=new Date(x+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===x,'Fecha inválida.');return x;}
function price(x){check(typeof x==='string'&&/^\d{1,10}(\.\d{1,2})?$/.test(x)&&Number(x)>0,'Precio positivo, máximo 2 decimales.');return x;}
function evaluation(b){check(b&&typeof b==='object','Datos inválidos.');return [id(b.id_compra),score(b.calidad),score(b.entrega),score(b.precio),score(b.atencion),text(b.nota,400,3)];}
function offer(b){check(b&&typeof b==='object','Datos inválidos.');const a=date(b.fecha),z=date(b.vigencia);check(z>=a,'La vigencia no puede preceder a la fecha de oferta.');return [id(b.id_proveedor),id(b.id_producto),price(b.costo),a,z,text(b.referencia,120,3),text(b.nota??'',300)];}
module.exports={id,text,score,date,price,evaluation,offer};

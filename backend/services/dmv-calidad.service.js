 'use strict';
function check(ok,msg){if(!ok)throw Object.assign(Error(msg),{status:400});}
function integer(x,min=1){check((typeof x==='number'||typeof x==='string'&&/^\d+$/.test(x))&&Number.isSafeInteger(Number(x))&&Number(x)>=min&&Number(x)<=2147483647,'Cantidad o identificador inválido.');return Number(x);}
function text(x,max,min=0){check(typeof x==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(x),'Texto inválido.');x=x.trim();check(x.length>=min&&x.length<=max,'Longitud de texto inválida.');return x;}
function choice(x,values){check(values.includes(x),'Opción inválida.');return x;}
function inspection(b){check(b&&typeof b==='object','Datos inválidos.');const tipo=choice(b.tipo,['COMPRA','SERVICIO']),id=integer(b.id),criterio=text(b.criterio,200,3),nota=text(b.nota,1000,3);if(tipo==='COMPRA'){const cantidad=integer(b.cantidad),defectos=integer(b.defectos,0);check(defectos<=cantidad,'Los defectos no pueden superar las unidades inspeccionadas.');return {tipo,id,cantidad,defectos,resultado:defectos?'NO_CONFORME':'CONFORME',criterio,nota};}return {tipo,id,cantidad:null,defectos:null,resultado:choice(b.resultado,['CONFORME','NO_CONFORME']),criterio,nota};}
module.exports={integer,text,choice,inspection};

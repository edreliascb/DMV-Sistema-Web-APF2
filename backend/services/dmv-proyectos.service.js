'use strict';
const estados=['PLANIFICADO','EN_CURSO','PAUSADO','FINALIZADO','CANCELADO'];
const transiciones={PLANIFICADO:['EN_CURSO','CANCELADO'],EN_CURSO:['PAUSADO','FINALIZADO','CANCELADO'],PAUSADO:['EN_CURSO','CANCELADO'],FINALIZADO:[],CANCELADO:[]};
function validar(cond,m){if(!cond){const e=new Error(m);e.status=400;throw e;}}
function texto(v,max){validar(typeof v==='string'&&v.trim().length>0&&v.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(v),'Texto obligatorio o longitud invalida.');return v.trim();}
function id(v){validar((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=2147483647,'Identificador invalido.');return Number(v);}
function fecha(v){validar(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v),'Fecha invalida.');const d=new Date(v+'T00:00:00Z');validar(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v&&v>='1900-01-01'&&v<='2100-12-31','Fecha invalida.');return v;}
function rango(b){const inicio=fecha(b.inicio),fin=fecha(b.fin);validar(fin>=inicio,'La fecha final no puede ser anterior al inicio.');return {inicio,fin};}
function decimal(v,escala,max,min=0){validar((typeof v==='string'||typeof v==='number')&&new RegExp('^\\d+(?:\\.\\d{1,'+escala+'})?$').test(String(v)),'Importe o cantidad invalida.');const n=Number(v);validar(Number.isFinite(n)&&n>=min&&n<=max,'Importe o cantidad fuera de rango.');return String(v);}
function proyecto(b){return {nombre:texto(b.nombre,180),descripcion:texto(b.descripcion,1000),id_cliente:id(b.id_cliente),id_responsable:id(b.id_responsable),...rango(b),presupuesto:decimal(b.presupuesto,2,999999999999.99)};}
function actividad(b){return {nombre:texto(b.nombre,180),...rango(b)};}
function avance(v){validar(typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=100,'Avance entre 0 y 100.');return v;}
function costo(b){validar(['MATERIAL','MANO_OBRA','TRANSPORTE','OTRO'].includes(b.tipo),'Tipo de costo invalido.');const prod=b.id_producto===null||b.id_producto===undefined||b.id_producto===''?null:id(b.id_producto);validar(prod===null||b.tipo==='MATERIAL','Producto solo permitido para materiales.');return {tipo:b.tipo,descripcion:texto(b.descripcion,250),id_producto:prod,cantidad:decimal(b.cantidad,3,99999999,0.001),unitario:decimal(b.unitario,2,99999999),fecha:fecha(b.fecha)};}
function estado(v){validar(estados.includes(v),'Estado invalido.');return v;}
module.exports={id,proyecto,actividad,avance,costo,estado,transiciones};

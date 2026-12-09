'use strict';
const tipos=['EQUIPO','DIAGNOSTICO','TRABAJO','PRUEBA','GARANTIA'];
const costos=['REPUESTO','MANO_OBRA','TRANSPORTE','OTRO'];
function check(c,m){if(!c){const e=new Error(m);e.status=400;throw e;}}
function id(v){check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=2147483647,'Identificador inválido.');return Number(v);}
function text(v,max,required=true){check(typeof v==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v),'Texto inválido.');const t=v.trim();check(t.length<=max&&(!required||t.length>0),'Texto obligatorio o demasiado largo.');return t;}
function date(v){check(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&v>='1900-01-01'&&v<='2100-12-31','Fecha inválida.');const d=new Date(v+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Fecha inválida.');return v;}
function decimal(v,scale,max,min){check((typeof v==='number'||typeof v==='string')&&new RegExp('^\\d+(?:\\.\\d{1,'+scale+'})?$').test(String(v))&&Number(v)>=min&&Number(v)<=max,'Cantidad o importe inválido.');return String(v);}
function registro(b){check(tipos.includes(b.tipo),'Tipo de registro inválido.');const garantia=b.tipo==='GARANTIA'?date(b.garantia_hasta):null;check(b.tipo==='GARANTIA'||!b.garantia_hasta,'Fecha de garantía solo para garantía.');return {tipo:b.tipo,detalle:text(b.detalle,2000),garantia_hasta:garantia};}
function costo(b){check(costos.includes(b.tipo),'Tipo de costo inválido.');const producto=b.id_producto==null||b.id_producto===''?null:id(b.id_producto);check(producto===null||b.tipo==='REPUESTO','Producto solo permitido para repuestos.');return {tipo:b.tipo,descripcion:text(b.descripcion,250),id_producto:producto,cantidad:decimal(b.cantidad,3,999999,0.001),unitario:decimal(b.unitario,2,9999999,0),fecha:date(b.fecha)};}
function permisoEstado(estado,accion){return ['PENDIENTE','ASIGNADO','EN PROCESO'].includes(estado)||estado==='FINALIZADO'&&accion==='GARANTIA';}
module.exports={id,registro,costo,permisoEstado};

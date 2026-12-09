 'use strict';
function validar(ok,m){if(!ok)throw Object.assign(new Error(m),{status:400});}
function text(v,max,min=0){validar(typeof v==='string'&&!/[\x00-\x1f\x7f]/.test(v),'Texto inválido.');v=v.trim();validar(v.length>=min&&v.length<=max,'Longitud inválida.');return v;}
function id(v,max=2147483646){validar((typeof v==='string'&&/^\d+$/.test(v)||typeof v==='number')&&Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=max,'Identificador inválido.');return Number(v);}
function date(v){validar(typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v),'Fecha inválida.');const d=new Date(v+'T00:00:00Z');validar(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'Fecha inválida.');return v;}

const TIPOS=['MAQUINARIA','HERRAMIENTA','VEHICULO','EQUIPO_INFORMATICO','MOBILIARIO','OTRO'];
const ESTADOS=['OPERATIVO','MANTENIMIENTO','FUERA_SERVICIO','BAJA'];
function check(ok,msg){if(!ok)throw Object.assign(new Error(msg),{status:400});}
function choice(v,opts){check(opts.includes(v),'Opción inválida.');return v;}
function optionalDate(v){return v==null||v===''?null:date(v);}
function money(v){check(typeof v==='string'&&/^\d{1,10}(\.\d{1,2})?$/.test(v),'Importe inválido (PEN).');return v;}
function asset(b){check(b&&typeof b==='object','Datos inválidos.');const codigo=text(b.codigo,30,2).toUpperCase();check(/^[A-Z0-9_-]+$/.test(codigo),'Código inválido.');const compra=optionalDate(b.adquisicion),ultimo=optionalDate(b.ultimo_mantenimiento),proximo=optionalDate(b.proximo_mantenimiento);check(!ultimo||!proximo||proximo>ultimo,'Próximo mantenimiento debe ser posterior al último.');check(!compra||!ultimo||ultimo>=compra,'Mantenimiento anterior a adquisición.');check(!compra||!proximo||proximo>=compra,'Fecha de mantenimiento anterior a adquisición.');const estado=choice(b.estado,ESTADOS),trabajador=b.id_trabajador==null||b.id_trabajador===''?null:id(b.id_trabajador);check(estado!=='BAJA'||(!trabajador&&!proximo),'Un activo de baja no puede tener responsable ni mantenimiento programado.');const vida=b.vida_meses==null||b.vida_meses===''?null:id(b.vida_meses,1200);return [codigo,text(b.nombre,160,3),choice(b.tipo,TIPOS),text(b.marca??'',80),text(b.modelo??'',80),text(b.serie??'',100),text(b.ubicacion,120,2),trabajador,estado,compra,money(b.costo),vida,ultimo,proximo,text(b.nota,300,3)];}
module.exports={asset,TIPOS,ESTADOS,choice,id,text};

'use strict';
const crypto=require('node:crypto');
const tipos=['CONTRATO','ACTA','CERTIFICADO','INFORME_TECNICO','ORDEN_COMPRA','OTRO'];
function check(ok,m){if(!ok)throw Object.assign(Error(m),{status:400});}
function texto(v,max,min=0){check(typeof v==='string'&&!/[\x00-\x1f\x7f]/.test(v),'Texto inválido.');const s=v.trim();check(s.length>=min&&s.length<=max,'Longitud de texto inválida.');return s;}
function entero(v,min=1,max=2147483646){check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>=min&&Number(v)<=max,'Identificador inválido.');return Number(v);}
function archivo(b){check(b&&typeof b==='object'&&!Array.isArray(b),'Solicitud inválida.');const nombre=texto(b.nombre_archivo,180,5);check(/\.pdf$/i.test(nombre)&&!/[\\/:*?"<>|]/.test(nombre),'Selecciona un archivo PDF con nombre válido.');const s=b.contenido;check(typeof s==='string'&&s.length<=699052&&s.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(s),'PDF inválido o mayor a 512 KiB.');const buf=Buffer.from(s,'base64');check(buf.length>=16&&buf.length<=524288&&buf.toString('base64')===s&&/^%PDF-[12]\.\d/.test(buf.subarray(0,8).toString('ascii'))&&/%%EOF\s*$/.test(buf.subarray(-1024).toString('latin1')),'Firma PDF inválida.');return {nombre,contenido:s,bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex'),nota:texto(b.nota??'',500)};}
function nuevo(b){const f=archivo(b);check(tipos.includes(b.tipo),'Tipo documental inválido.');return {...f,titulo:texto(b.titulo,180,3),tipo:b.tipo,referencia:texto(b.referencia??'',120)};}
function filtro(q){const tipo=q.tipo??'TODOS';check(tipo==='TODOS'||tipos.includes(tipo),'Tipo documental inválido.');return {tipo,buscar:texto(q.buscar??'',100),offset:(entero(q.pagina??1,1,100000)-1)*25};}
module.exports={tipos,entero,archivo,nuevo,filtro};

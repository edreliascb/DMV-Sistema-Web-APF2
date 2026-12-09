'use strict';
function check(ok,msg){if(!ok){const e=Error(msg);e.status=400;throw e;}}
function text(v,max){check(typeof v==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v),'Texto inválido.');const s=v.trim();check(s.length<=max,'Texto demasiado largo.');return s;}
function entero(v,min=1,max=2147483646){check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max,'Identificador o versión inválida.');return Number(v);}
const campos={marca:100,modelo:100,fabricante:120,material:160,dimensiones:160,peso:80,potencia:100,tension:100,capacidad:160,garantia:160,especificaciones:2500,seguridad:1500};
// Solo JPEG rasterizado por el cliente. No acepta SVG, URLs ni HTML.
function foto(v){check(typeof v==='string'&&v.length<=240000&&v.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(v),'Foto JPEG inválida o demasiado grande (máximo 180 KB).');const b=Buffer.from(v,'base64');check(b.length>=16&&b.toString('base64')===v&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217,'Formato JPEG inválido.');return v;}
function perfil(b){check(b&&typeof b==='object'&&!Array.isArray(b),'Solicitud inválida.');const out={version:entero(b.version,0)};for(const [k,n] of Object.entries(campos))out[k]=text(b[k]??'',n);out.accion_foto=b.accion_foto??'CONSERVAR';check(['CONSERVAR','QUITAR','REEMPLAZAR'].includes(out.accion_foto),'Acción de foto inválida.');out.foto=out.accion_foto==='REEMPLAZAR'?foto(b.foto):null;return out;}
function filtro(q){const pagina=entero(q.pagina??1,1,100000);const estado=q.estado??'TODOS';check(['TODOS','CON_FICHA','SIN_FICHA'].includes(estado),'Filtro inválido.');return {buscar:text(q.buscar??'',100),estado,offset:(pagina-1)*24};}
module.exports={campos,entero,foto,perfil,filtro};

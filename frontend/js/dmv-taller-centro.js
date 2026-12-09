(() => {
'use strict';
const $=id=>document.getElementById(id),root=$('dmvTallerCentro');if(!root)return;
const money=new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'});
const modes={
 'taller-dmv':{title:'Taller industrial',subtitle:'Órdenes de servicio, diagnósticos, trabajos y costos técnicos.',path:'servicios',kpis:[['total','Servicios registrados'],['abiertos','Servicios abiertos'],['finalizados','Finalizados']],heads:['Orden','Cliente','Descripción','Técnico','Estado','Registros','Costo técnico','Acción']},
 'mantenimiento-dmv':{title:'Mantenimiento preventivo',subtitle:'Programación de intervenciones y seguimiento de vencimientos.',path:'mantenimientos',kpis:[['total','Mantenimientos'],['programados','Programados'],['vencidos','Vencidos'],['realizados','Realizados']],heads:['Servicio','Cliente','Actividad','Fecha prevista','Estado','Resultado','Acciones']},
 'garantias-dmv':{title:'Garantías y conformidades',subtitle:'Consulta de garantías y registros de pruebas existentes. No sustituye un acta firmada.',path:'garantias',kpis:[['vigentes','Registros de garantía vigentes'],['vencidas','Registros de garantía vencidos'],['pruebas','Registros de pruebas']],heads:['Servicio','Cliente','Tipo','Detalle','Garantía hasta','Situación','Acción']}
};
let mode=null,page=1,generation=0,busy=false;
const active=()=>!!token&&usuarioActual?.rol==='ADMINISTRADOR'&&mode&&!root.classList.contains('hidden');
function msg(t){$('dtcStatus').textContent=t;}
function clear(){generation++;mode=null;page=1;busy=false;for(const id of ['dtcKpis','dtcHead','dtcBody','dtcService','dtcDetail'])$(id).replaceChildren();$('dtcForm').reset();$('dtcSchedule').hidden=true;$('dtcSearch').value='';$('dtcPage').textContent='';$('dtcPrev').disabled=$('dtcNext').disabled=true;msg('');}
window.dmvTallerCentroLimpiar=clear;
function el(tag,text,cls){const x=document.createElement(tag);if(text!=null)x.textContent=String(text);if(cls)x.className=cls;return x;}
function td(tr,x){const c=tr.insertCell();c.textContent=String(x??'—');return c;}
function btn(text,fn){const b=el('button',text,'btn-table');b.type='button';b.addEventListener('click',fn);return b;}
function open(id){window.dmvTallerAbrir?.(Number(id));}
function headers(m){const tr=document.createElement('tr');for(const label of m.heads)tr.append(el('th',label));$('dtcHead').replaceChildren(tr);}
function setKpis(data){const cards=modes[mode].kpis.map(([key,label])=>{const c=el('article',null,'dtc-kpi');c.append(el('small',label),el('strong',data[key]??'—'));return c;});$('dtcKpis').replaceChildren(...cards);}
function closeSchedule(r,estado){if(!active()||busy)return;const resultado=window.prompt(estado==='REALIZADO'?'Describe el resultado de la intervención:':'Indica el motivo de cancelación:');if(resultado===null)return;if(!resultado.trim()||resultado.length>1000){msg('Escribe un resultado o motivo de hasta 1000 caracteres.');return;}run(async ok=>{await apiFetch('/taller-dmv/mantenimientos/'+r.id_mantenimiento+'/cerrar',{method:'POST',body:JSON.stringify({estado,resultado})});if(ok()){await load(ok);if(ok())msg('Mantenimiento actualizado.');}});}
function render(r){const m=modes[mode],body=$('dtcBody');setKpis(r.indicadores);body.replaceChildren();if(!r.filas.length){const c=body.insertRow().insertCell();c.colSpan=m.heads.length;c.textContent=mode==='taller-dmv'?'No hay servicios con estos filtros. Registra una orden en Servicios Técnicos.':mode==='garantias-dmv'?'Todavía no hay garantías ni pruebas registradas. Agrega registros desde Taller industrial.':'No hay mantenimientos programados con estos filtros.';}
for(const x of r.filas){const tr=body.insertRow();if(mode==='taller-dmv'){for(const z of ['#'+x.id_servicio,x.cliente,x.descripcion,x.tecnico?.trim()||'Sin asignar',x.estado,x.registros,money.format(Number(x.total))])td(tr,z);td(tr,'').append(btn('Abrir taller',()=>open(x.id_servicio)));}else if(mode==='garantias-dmv'){for(const z of ['#'+x.id_servicio,x.cliente,x.tipo==='PRUEBA'?'Prueba / conformidad técnica':'Garantía',x.detalle,x.garantia_hasta,x.situacion])td(tr,z);td(tr,'').append(btn('Ver taller',()=>open(x.id_servicio)));}else{for(const z of ['#'+x.id_servicio,x.cliente,x.actividad+' · '+x.detalle,x.fecha,x.situacion,x.resultado])td(tr,z);const c=td(tr,'');if(x.estado==='PROGRAMADO')c.append(btn('Realizado',()=>closeSchedule(x,'REALIZADO')),btn('Cancelar',()=>closeSchedule(x,'CANCELADO')));c.append(btn('Ver taller',()=>open(x.id_servicio)));}}
$('dtcPage').textContent='Página '+page;$('dtcPrev').disabled=page<=1;$('dtcNext').disabled=!r.siguiente;}
async function run(fn){if(busy||!active())return;busy=true;const g=generation,t=token;const ok=()=>g===generation&&token===t&&active();const submit=$('dtcForm').querySelector('button[type=submit]');submit.disabled=true;msg('Consultando…');try{await fn(ok);}catch(e){if(ok())msg(e.message||'No se pudo completar la operación.');}finally{if(g===generation){busy=false;submit.disabled=false;}}}
async function load(ok){const p=new URLSearchParams({buscar:$('dtcSearch').value,pagina:String(page)});const r=await apiFetch('/taller-dmv/'+modes[mode].path+'?'+p);if(ok())render(r);}
async function catalog(ok){const r=await apiFetch('/taller-dmv/catalogo');if(!ok())return;const sel=$('dtcService');sel.replaceChildren(new Option('Selecciona un servicio (últimos 500)',''));for(const s of r.servicios)sel.append(new Option('#'+s.id_servicio+' · '+s.cliente+' · '+s.descripcion,s.id_servicio));}
function refresh(reset=false){run(async ok=>{if(reset)page=1;await load(ok);if(ok())msg('');});}
$('dtcRefresh').addEventListener('click',()=>refresh());$('dtcSearchForm').addEventListener('submit',e=>{e.preventDefault();refresh(true);});
for(const [id,delta] of [['dtcPrev',-1],['dtcNext',1]])$(id).addEventListener('click',()=>run(async ok=>{page+=delta;try{await load(ok);}catch(e){page-=delta;throw e;}if(ok())msg('');}));
$('dtcForm').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget,b=Object.fromEntries(new FormData(form));run(async ok=>{await apiFetch('/taller-dmv/mantenimientos',{method:'POST',body:JSON.stringify(b)});if(ok()){form.reset();page=1;await load(ok);if(ok())msg('Mantenimiento programado.');}});});
window.dmvTallerCentroCargar=key=>{clear();if(!modes[key])return;mode=key;const m=modes[key];$('dtcTitle').textContent=m.title;$('dtcSubtitle').textContent=m.subtitle;headers(m);$('dtcSchedule').hidden=key!=='mantenimiento-dmv';run(async ok=>{await load(ok);if(ok()&&key==='mantenimiento-dmv')await catalog(ok);if(ok())msg('');});};
})();

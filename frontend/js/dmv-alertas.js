(()=>{'use strict';
const $=id=>document.getElementById(id),root=$('dmvAlertas');if(!root)return;
const panel=$('daPanel'),bell=$('daBell'),count=$('daCount'),status=$('daStatus'),rows=$('daRows'),refresh=$('daRefresh'),app=$('appView');
let session=null,generation=0,busy=false,last=0;
const allowed=()=>Boolean(token&&usuarioActual?.rol==='ADMINISTRADOR'&&!app.classList.contains('hidden'));
const e=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
// El resumen de Vista general comparte una única consulta con la campana.
const general=$('dmvDashboardGeneral');
const summary=e('section',null,'da-summary');summary.id='dmvDashboardAlertas';summary.hidden=true;
summary.setAttribute('aria-label','Alertas empresariales del Dashboard');
const summaryHead=e('div',null,'da-summary-head'),heading=e('div');
heading.append(e('small','CONTROL OPERATIVO'),e('h3','Alertas empresariales'),e('p','Stock, vencimientos y operaciones que requieren atención.'));
const summaryRefresh=e('button','Actualizar','da-summary-refresh');summaryRefresh.type='button';summaryRefresh.onclick=()=>load();summaryHead.append(heading,summaryRefresh);
const summaryStatus=e('p','Sin consultar.','da-summary-status');summaryStatus.setAttribute('role','status');
const summaryGrid=e('div',null,'da-summary-grid');summary.append(summaryHead,summaryStatus,summaryGrid);
if(general){const welcome=general.querySelector('.welcome');if(welcome)welcome.after(summary);else general.prepend(summary);}
const names=[['stock','Stock bajo'],['cotizaciones','Cotizaciones'],['cobros','Cuentas por cobrar'],['pagos','Cuentas por pagar'],['proyectos','Proyectos'],['mantenimientos','Mantenimientos'],['garantias','Garantías'],['servicios','Servicios']];
function summaryState(message){summaryStatus.textContent=message;summaryGrid.replaceChildren();for(const [,title] of names){const item=e('div',null,'da-summary-card');item.append(e('span',title),e('strong','—'),e('small','Sin datos confirmados'));summaryGrid.append(item);}}
function openModule(c){if(!allowed())return;const nav=Array.from(document.querySelectorAll('.nav-item[data-section]')).find(n=>n.dataset.section===c.modulo&&!n.classList.contains('hidden')&&!n.hidden);if(nav){close();nav.click();}else{status.textContent='Módulo no disponible en esta instalación.';summaryStatus.textContent=status.textContent;}}
function renderSummary(data){summaryStatus.textContent=status.textContent;summaryGrid.replaceChildren();for(const [id,title] of names){const c=data.categorias.find(x=>x.id===id);const available=c?.disponible===true;const n=available?c.prioridad+c.proximos:null;const item=e('div',null,'da-summary-card'+(available&&c.prioridad?' da-summary-priority':''));item.append(e('span',title),e('strong',available?String(n):'—'),e('small',!available?'No disponible':n===0?'Sin incidencias':`${c.prioridad} ${['stock','servicios'].includes(id)?'por atender':'vencidos'} · ${c.proximos} próximos`));if(c){const go=e('button','Ir al módulo','da-link');go.type='button';go.onclick=()=>openModule(c);item.append(go);}summaryGrid.append(item);}}
function close(focus=false){panel.hidden=true;bell.setAttribute('aria-expanded','false');if(focus&&!root.hidden)bell.focus();}
function reset(){generation++;busy=false;last=0;close();rows.replaceChildren();count.textContent='—';status.textContent='Sin consultar.';refresh.disabled=false;summaryRefresh.disabled=false;summaryState('Sin consultar.');}
function sync(){const t=allowed()?token:null;if(t!==session){session=t;reset();}root.hidden=!t;summary.hidden=!t;if(t&&last===0&&!busy)load();}
function render(data){
 if(!Array.isArray(data.categorias)||!Number.isSafeInteger(data.total))throw Error('Respuesta no válida.');
 count.textContent=data.total>99?'99+':String(data.total);if(!data.completo)count.textContent=data.total?`${count.textContent}*`:'?';
 status.textContent=(data.completo?`${data.total} incidencias operativas`:`${data.total} incidencias confirmadas · consulta parcial`)+` · ${data.fecha}`;
 rows.replaceChildren();
 for(const c of data.categorias){
  if(c.disponible&&c.prioridad===0&&c.proximos===0)continue;
  const card=e('div',null,'da-item');const head=e('div',null,'da-item-head');head.append(e('strong',c.titulo));
  const info=c.disponible?(c.prioridad?`${c.prioridad} ${['stock','servicios'].includes(c.id)?'por atender':'vencidos'}`:'')+(c.prioridad&&c.proximos?' · ':'')+(c.proximos?`${c.proximos} hoy o en 7 días`:''):'Consulta no disponible';
  head.append(e('span',c.disponible?String(c.prioridad+c.proximos):'—',c.disponible&&c.prioridad?'da-pill da-urgent':'da-pill'));card.append(head,e('p',info));
  const go=e('button','Ir al módulo','da-link');go.type='button';go.onclick=()=>openModule(c);card.append(go);rows.append(card);
 }
 if(!rows.childElementCount)rows.append(e('p','No hay alertas en las categorías consultadas.','da-empty'));
 renderSummary(data);
}
async function load(){if(busy||!allowed())return;busy=true;refresh.disabled=true;summaryRefresh.disabled=true;const g=generation,t=token;const valid=()=>generation===g&&token===t&&allowed();status.textContent='Consultando SQL Server…';summaryStatus.textContent=status.textContent;try{const d=await apiFetch('/alertas-dmv');if(valid()){render(d);last=Date.now();}}catch{if(valid()){rows.replaceChildren();status.textContent='No se pudieron consultar las alertas. Vuelve a intentar.';count.textContent='?';summaryState(status.textContent);last=Date.now();}}finally{if(g===generation){busy=false;refresh.disabled=false;summaryRefresh.disabled=false;}}}
bell.onclick=()=>{if(!allowed())return;if(!panel.hidden){close();return;}panel.hidden=false;bell.setAttribute('aria-expanded','true');if(Date.now()-last>60000)load();};
$('daClose').onclick=()=>close(true);refresh.onclick=load;
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!panel.hidden){ev.preventDefault();close(true);}});
document.addEventListener('click',ev=>{if(!panel.hidden&&!root.contains(ev.target))close();});
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});
// Actualizar únicamente en una pestaña visible y con sesión administrativa activa.
setInterval(()=>{sync();if(!document.hidden&&allowed()&&Date.now()-last>300000)load();},300000);
sync();
})();

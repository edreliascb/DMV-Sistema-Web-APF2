/* Dashboard de solo lectura, sin dependencias ni datos simulados. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), root=$('dmvGerencia');
 if(!root)return;
 const tabs=$('dmvDashboardTabs'), general=$('dmvDashboardGeneral'), tabGeneral=$('dmvTabGeneral'), tabGerencia=$('dmvTabGerencia');
 if(!tabs||!general||!tabGeneral||!tabGerencia)return;
 let sec=0, vista='general';
 const autorizado=()=>typeof usuarioActual!=='undefined'&&usuarioActual?.rol==='ADMINISTRADOR'&&typeof token!=='undefined'&&!!token;
 function pintar(v){vista=v;general.hidden=v!=='general';root.hidden=v!=='gerencia';for(const [el,selected] of [[tabGeneral,v==='general'],[tabGerencia,v==='gerencia']]){el.setAttribute('aria-selected',String(selected));el.tabIndex=selected?0:-1;}}
 function regresar(){sec++;pintar('general');$('dmvGActualizar').disabled=false;}
 function seleccionar(v){if(v==='gerencia'&&!autorizado()){clear();return;}if(v==='general'){regresar();return;}pintar('gerencia');load();}
 tabGeneral.addEventListener('click',()=>seleccionar('general'));
 tabGerencia.addEventListener('click',()=>seleccionar('gerencia'));
 tabs.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const v=e.key==='Home'?'general':e.key==='End'?'gerencia':vista==='general'?'gerencia':'general';seleccionar(v);(vista==='general'?tabGeneral:tabGerencia).focus();});
 // Al salir del Dashboard vuelve a la bienvenida, e invalida consultas en curso.
 const dashboard=$('dashboardSection');
 if(dashboard)new MutationObserver(()=>{if(dashboard.classList.contains('hidden'))regresar();}).observe(dashboard,{attributes:true,attributeFilter:['class']});
 const money=new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}), number=new Intl.NumberFormat('es-PE');
 const fmt=(v,f=number)=>v===null||v===undefined||!Number.isFinite(Number(v))?'No disponible':f.format(Number(v));
 const set=(id,text)=>{$(id).textContent=text;};
 const clear=()=>{regresar();tabs.hidden=true; $('dmvGResultados').hidden=true; $('dmvGEstado').textContent=''; $('dmvGActualizar').disabled=false; for(const el of root.querySelectorAll('.dmvg-card strong,.dmvg-card small,#dmvGBarras,#dmvGRanking,#dmvGReposicion'))el.replaceChildren();};
 window.dmvGerenciaLimpiar=clear;
 const card=(id,v,detalle)=>{set(id,v);set(id+'Info',detalle);};
 const monthLabel=k=>{const [y,m]=k.split('-').map(Number);return new Intl.DateTimeFormat('es-PE',{month:'short',year:'2-digit',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));};
 function table(id,rows,fields){const body=$(id);body.replaceChildren();if(!rows||!rows.length){const tr=body.insertRow(),td=tr.insertCell();td.colSpan=fields.length;td.textContent=rows?'Sin registros para mostrar.':'Información no disponible.';return;}for(const row of rows){const tr=body.insertRow();for(const [k,f] of fields){tr.insertCell().textContent=f?f(row[k]):String(row[k]??'—');}}}
 function chart(data,p){
  const el=$('dmvGBarras');el.replaceChildren();
  if(!data.ventas||!data.compras){el.textContent='No se puede comparar: falta información de ventas o compras.';return;}
  const values=p.claves.map((k,i)=>({k,a:Number(data.ventas[i]?.total),b:Number(data.compras[i]?.total)}));
  if(values.some(x=>!Number.isFinite(x.a)||!Number.isFinite(x.b))){el.textContent='Información de importes no disponible.';return;}
  const lo=Math.min(0,...values.flatMap(x=>[x.a,x.b])),hi=Math.max(0,...values.flatMap(x=>[x.a,x.b]));
  const range=hi-lo||1,zero=(0-lo)/range*100;
  const wrap=document.createElement('div');wrap.className='dmvg-columns-scroll';wrap.tabIndex=0;wrap.setAttribute('aria-label','Ventas y compras por mes. Desplaza horizontalmente si es necesario.');
  const columns=document.createElement('div');columns.className='dmvg-columns';columns.style.setProperty('--meses',String(values.length));
  for(const {k,a,b} of values){
   const group=document.createElement('div');group.className='dmvg-month';
   const plot=document.createElement('div');plot.className='dmvg-month-plot';
   const baseline=document.createElement('div');baseline.className='dmvg-zero';baseline.style.bottom=zero+'%';plot.append(baseline);
   for(const [key,v,name] of [['ventas',a,'Ventas'],['compras',b,'Compras']]){
    const bar=document.createElement('div');bar.className='dmvg-column '+key;
    bar.style.bottom=(Math.min(v,0)-lo)/range*100+'%';bar.style.height=Math.abs(v)/range*100+'%';
    bar.title=name+' · '+monthLabel(k)+': '+fmt(v,money);bar.setAttribute('aria-hidden','true');plot.append(bar);
   }
   const label=document.createElement('strong');label.className='dmvg-month-label';label.textContent=monthLabel(k);
   const amounts=document.createElement('div');amounts.className='dmvg-month-amounts';
   for(const [key,v,name] of [['ventas',a,'Ventas'],['compras',b,'Compras']]){const t=document.createElement('span');t.className=key;t.textContent=fmt(v,money);t.setAttribute('aria-label',name+': '+fmt(v,money));amounts.append(t);}
   group.append(plot,label,amounts);columns.append(group);
  }
  wrap.append(columns);el.append(wrap);
 }
 function render(r){const d=r.datos,p=r.periodo;
 for(const [k,id] of [['ventas','dmvGVentas'],['compras','dmvGCompras']]){const v=r.resumen[k];card(id,fmt(v?.total,money),v?`${fmt(v.cantidad)} operaciones · ${v.variacion===null?'Sin base comparable':`${v.variacion>0?'+':''}${fmt(v.variacion)}% vs mes anterior`} · mes en curso`:'Consulta no disponible');}
 for(const [k,id] of [['cobrar','dmvGCobrar'],['pagar','dmvGPagar']]){const v=d[k];card(id,fmt(v?.total,money),v?`${fmt(v.vencido,money)} vencido · ${fmt(v.proximo,money)} próximos 7 días`:'Consulta no disponible');}
 card('dmvGStock',fmt(d.stock?.bajo),d.stock?`${fmt(d.stock.activos)} productos activos`:'Consulta no disponible');
 card('dmvGCot',fmt(d.cotizaciones?.pendientes),d.cotizaciones?fmt(d.cotizaciones.total,money)+' en cotizaciones vigentes':'Consulta no disponible');
 card('dmvGServ',fmt(d.servicios?.abiertos),d.servicios?`${fmt(d.servicios.pendientes)} sin asignar / pendientes`:'Consulta no disponible');
 card('dmvGCaja',d.caja?fmt(d.caja.ingresos-d.caja.egresos,money):'No disponible',d.caja?`Entradas ${fmt(d.caja.ingresos,money)} · salidas ${fmt(d.caja.egresos,money)}`:'Consulta no disponible');
 chart(d,p);table('dmvGRanking',d.ranking,[['codigo'],['nombre'],['unidades',v=>fmt(v)],['total',v=>fmt(v,money)]]);table('dmvGReposicion',d.reposicion,[['codigo'],['nombre'],['stock',v=>fmt(v)],['stock_minimo',v=>fmt(v)]]);
 set('dmvGEstado',`${p.desde} a ${p.hoy} · ${r.noDisponibles.length?'Información parcial: '+r.noDisponibles.length+' consulta(s) no disponibles.':'Consultas completadas.'} · Mes actual parcial.`);$('dmvGResultados').hidden=false;
 }
 async function load(){if(!autorizado()){clear();return;}if(vista!=='gerencia')return;const request=++sec,session=token;$('dmvGResultados').hidden=true;set('dmvGEstado','Consultando SQL Server…');$('dmvGActualizar').disabled=true;
 try{const r=await apiFetch('/dashboard/gerencial?meses='+($('dmvGMeses').value==='12'?'12':'6'));if(request!==sec||token!==session||usuarioActual?.rol!=='ADMINISTRADOR')return;render(r);}catch(_){if(request===sec&&token===session)set('dmvGEstado','No se pudo cargar la información. Verifica la sesión o la conexión y vuelve a intentar.');}finally{if(request===sec)$('dmvGActualizar').disabled=false;}}
 window.dmvGerenciaCargar=()=>{if(!autorizado()){clear();return;}tabs.hidden=false;if(vista==='gerencia')return load();pintar('general');};$('dmvGActualizar').addEventListener('click',load);$('dmvGMeses').addEventListener('change',load);
})();

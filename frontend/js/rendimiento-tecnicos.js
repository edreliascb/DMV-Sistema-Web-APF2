(() => {
  if (document.getElementById('rendimientoSection')) return;
  const moduleSection = document.getElementById('moduleSection');
  if (!moduleSection) return;

  moduleSection.insertAdjacentHTML('beforebegin', `
    <section id="rendimientoSection" class="page-section hidden">
      <div class="module-header">
        <div><span class="section-label">CONTROL OPERATIVO</span><h1>Rendimiento de Técnicos</h1><p>Evaluación mensual de servicios, tiempos de atención y facturación asociada. La tasa considera solo servicios registrados y finalizados en el periodo; los finalizados pueden incluir servicios de meses anteriores.</p></div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input id="periodoRendimiento" type="month"><button id="btnRecargarRendimiento" class="btn-light">Actualizar</button></div>
      </div>
      <div id="rendimientoMessage" class="module-message hidden"></div>
      <div class="stats">
        <article class="stat-card"><div class="stat-icon">🔧</div><div><span>Registrados</span><strong id="renRegistrados">0</strong><small>Servicios del periodo</small></div></article>
        <article class="stat-card"><div class="stat-icon">✅</div><div><span>Finalizados</span><strong id="renFinalizados">0</strong><small>Atendidos en el periodo</small></div></article>
        <article class="stat-card"><div class="stat-icon">⏳</div><div><span>Pendientes</span><strong id="renPendientes">0</strong><small>Asignados / en proceso</small></div></article>
        <article class="stat-card"><div class="stat-icon">💰</div><div><span>Facturado</span><strong id="renFacturado">S/ 0.00</strong><small>Ventas desde servicios</small></div></article>
      </div>
      <div class="module-card" style="margin-top:18px"><div class="table-container"><table><thead><tr><th>#</th><th>Técnico</th><th>Registrados</th><th>Finalizados</th><th>Pendientes</th><th>Cancelados</th><th title="Finalizados dentro del mismo mes de registro / registrados del mes">Cierre del mes</th><th>Horas prom.</th><th>Facturado</th><th>Acciones</th></tr></thead><tbody id="rendimientoBody"><tr><td colspan="10" class="table-empty">Cargando...</td></tr></tbody></table></div></div>
    </section>
    <div id="rendimientoModal" class="modal-overlay hidden"><div class="modal-card" style="max-width:900px"><div class="modal-header"><div><span class="section-label">DETALLE MENSUAL</span><h2 id="rendimientoModalTitle">Servicios del técnico</h2></div><button id="btnCerrarRendimiento" class="modal-close">×</button></div><div id="rendimientoDetalle"></div></div></div>
  `);

  const sec=document.getElementById('rendimientoSection');
  const periodo=document.getElementById('periodoRendimiento');
  const ahora=new Date(); periodo.value=`${ahora.getFullYear()}-${String(ahora.getMonth()+1).padStart(2,'0')}`;
  const moneda=v=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(v||0));
  const fecha=v=>v?new Date(v).toLocaleString('es-PE'):'-';
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  const msg=document.getElementById('rendimientoMessage');
  function mensaje(t,tipo='error'){msg.textContent=t;msg.className=`module-message ${tipo}`;}

  async function cargar(){
    try{
      msg.className='module-message hidden';
      const r=await apiFetch(`/rendimiento-tecnicos?periodo=${encodeURIComponent(periodo.value)}`);
      const t=r.totales||{};
      document.getElementById('renRegistrados').textContent=t.servicios_registrados||0;
      document.getElementById('renFinalizados').textContent=t.servicios_finalizados||0;
      document.getElementById('renPendientes').textContent=t.servicios_pendientes||0;
      document.getElementById('renFacturado').textContent=moneda(t.total_facturado);
      const filas=r.tecnicos||[];
      document.getElementById('rendimientoBody').innerHTML=filas.length?filas.map(x=>`<tr><td>${x.ranking}</td><td><strong>${esc(x.tecnico)}</strong><br><small>${esc(x.usuario)}</small></td><td>${x.servicios_registrados}</td><td>${x.servicios_finalizados}</td><td>${x.servicios_pendientes}</td><td>${x.servicios_cancelados}</td><td>${Number(x.tasa_finalizacion||0).toFixed(1)}%</td><td>${Number(x.horas_promedio_atencion||0).toFixed(2)} h</td><td>${moneda(x.total_facturado)}</td><td><button class="btn-light btn-det-ren" data-id="${x.id_tecnico}" data-nombre="${esc(x.tecnico)}">Ver detalle</button></td></tr>`).join(''):'<tr><td colspan="10" class="table-empty">No hay técnicos para mostrar.</td></tr>';
      document.querySelectorAll('.btn-det-ren').forEach(b=>b.addEventListener('click',()=>detalle(Number(b.dataset.id),b.dataset.nombre)));
    }catch(e){mensaje(e.message);}
  }

  async function detalle(id,nombre){
    try{
      const r=await apiFetch(`/rendimiento-tecnicos/${id}?periodo=${encodeURIComponent(periodo.value)}`);
      document.getElementById('rendimientoModalTitle').textContent=`${nombre} — ${r.periodo}`;
      const filas=r.servicios||[];
      document.getElementById('rendimientoDetalle').innerHTML=`<div class="table-container"><table><thead><tr><th>Servicio</th><th>Cliente</th><th>Estado</th><th>Registro</th><th>Atención</th><th>Horas</th><th>Venta</th></tr></thead><tbody>${filas.length?filas.map(x=>`<tr><td>#${x.id_servicio}<br><small>${esc(x.descripcion)}</small></td><td>${esc(x.cliente)}</td><td>${esc(x.estado)}</td><td>${fecha(x.fecha_registro)}</td><td>${fecha(x.fecha_atencion)}</td><td>${x.horas_atencion??'-'}</td><td>${x.id_venta?`#${x.id_venta} · ${moneda(x.venta_total)}`:'-'}</td></tr>`).join(''):'<tr><td colspan="7" class="table-empty">Sin servicios en el periodo.</td></tr>'}</tbody></table></div>`;
      document.getElementById('rendimientoModal').classList.remove('hidden');
    }catch(e){mensaje(e.message);}
  }

  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{sec.classList.add('hidden');if(b.dataset.section!=='rendimiento')return;moduleSection.classList.add('hidden');sec.classList.remove('hidden');const t=document.getElementById('pageTitle');if(t)t.textContent='Rendimiento de Técnicos';cargar();}));
  document.getElementById('btnRecargarRendimiento').addEventListener('click',cargar);
  periodo.addEventListener('change',cargar);
  document.getElementById('btnCerrarRendimiento').addEventListener('click',()=>document.getElementById('rendimientoModal').classList.add('hidden'));
  window.cargarRendimientoTecnicos=cargar;
})();

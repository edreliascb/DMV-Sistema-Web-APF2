/* DMV - Órdenes de compra, recepción y proveedores */
(() => {
  let ordenes=[], proveedores=[], productos=[], detalle=[];
  const $=id=>document.getElementById(id);
  const esc=v=>typeof escaparHTML==='function'?escaparHTML(String(v??'')):String(v??'');
  const money=v=>typeof moneda==='function'?moneda(v):`S/ ${Number(v||0).toFixed(2)}`;

  function interfaz(){
    if($('abastecimientoSection')) return;
    const module=$('moduleSection');
    module.insertAdjacentHTML('beforebegin',`
    <section id="abastecimientoSection" class="page-section hidden">
      <div class="module-header"><div><span class="section-label">ABASTECIMIENTO</span><h1>Órdenes de Compra</h1><p>Solicitud, aprobación, recepción de mercadería y evaluación de proveedores.</p></div><button id="btnNuevaOC" class="btn-primary">+ Nueva orden</button></div>
      <div class="stats">
        <article class="stat-card"><div class="stat-icon">📋</div><div><span>Órdenes</span><strong id="ocStatTotal">0</strong><small>Registradas</small></div></article>
        <article class="stat-card"><div class="stat-icon">⏳</div><div><span>Pendientes</span><strong id="ocStatPend">0</strong><small>Por recibir</small></div></article>
        <article class="stat-card"><div class="stat-icon">📦</div><div><span>Recibidas</span><strong id="ocStatRec">0</strong><small>Completas</small></div></article>
        <article class="stat-card"><div class="stat-icon">💰</div><div><span>Monto</span><strong id="ocStatMonto" style="font-size:18px">S/ 0.00</strong><small>Ordenado</small></div></article>
      </div>
      <div class="module-card"><div class="table-toolbar"><div class="search-wrapper"><input id="buscarOC" placeholder="Buscar OC, RUC o proveedor..."><button id="btnBuscarOC" class="btn-secondary">Buscar</button></div><button id="btnRecargarOC" class="btn-light">Actualizar</button></div><div id="ocMessage" class="module-message hidden"></div>
      <div class="table-container"><table><thead><tr><th>Orden</th><th>Proveedor</th><th>Emisión</th><th>Entrega</th><th>Avance</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="ocBody"><tr><td colspan="8" class="table-empty">Cargando...</td></tr></tbody></table></div></div>
    </section>`);

    document.body.insertAdjacentHTML('beforeend',`
    <div id="ocModal" class="modal-overlay hidden"><div class="modal-card" style="max-width:950px"><div class="modal-header"><div><span class="section-label">ORDEN DE COMPRA</span><h2>Nueva orden</h2></div><button id="ocCerrar" class="modal-close">×</button></div><form id="ocForm">
      <div class="form-grid"><div class="form-group"><label>Proveedor</label><select id="ocProveedor" required></select></div><div class="form-group"><label>Entrega estimada</label><input id="ocFechaEntrega" type="date"></div></div>
      <div class="form-grid"><div class="form-group"><label>Condiciones de pago</label><input id="ocCondiciones" maxlength="300" placeholder="Ej. Crédito 30 días"></div><div class="form-group"><label>Observaciones</label><input id="ocObservaciones" maxlength="1000"></div></div>
      <div class="module-card" style="margin:12px 0"><div class="form-grid"><div class="form-group"><label>Producto</label><select id="ocProducto"></select></div><div class="form-group"><label>Cantidad</label><input id="ocCantidad" type="number" min="1" value="1"></div><div class="form-group"><label>Costo sin IGV</label><input id="ocCosto" type="number" min="0" step="0.01" value="0"></div></div><button type="button" id="ocAgregar" class="btn-secondary">Agregar producto</button><div class="table-container" style="margin-top:10px"><table><thead><tr><th>Producto</th><th>Cantidad</th><th>Costo</th><th>Subtotal</th><th></th></tr></thead><tbody id="ocDetalle"></tbody></table></div><div id="ocTotales" style="text-align:right;font-weight:700"></div></div>
      <div class="modal-actions"><button type="button" id="ocCancelar" class="btn-light">Cancelar</button><button class="btn-primary">Guardar orden</button></div></form></div></div>

    <div id="ocDetalleModal" class="modal-overlay hidden"><div class="modal-card" style="max-width:1000px"><div class="modal-header"><div><span class="section-label">TRAZABILIDAD</span><h2 id="ocDetalleTitulo">Orden</h2></div><button id="ocDetalleCerrar" class="modal-close">×</button></div><div id="ocDetalleContenido"></div><div class="modal-actions"><button id="ocDetalleCerrar2" class="btn-light">Cerrar</button></div></div></div>

    <div id="ocRecepcionModal" class="modal-overlay hidden"><div class="modal-card" style="max-width:900px"><div class="modal-header"><div><span class="section-label">RECEPCIÓN</span><h2>Recibir mercadería</h2></div><button id="recCerrar" class="modal-close">×</button></div><form id="recForm"><input id="recOrden" type="hidden"><div class="form-grid"><div class="form-group"><label>Número de guía</label><input id="recGuia" maxlength="60"></div><div class="form-group"><label>Observaciones generales</label><input id="recObs" maxlength="1000"></div></div><div class="table-container"><table><thead><tr><th>Producto</th><th>Pendiente</th><th>Recibir</th><th>Calidad</th><th>Lote</th><th>Serie</th><th>Vence</th><th>Observación</th></tr></thead><tbody id="recBody"></tbody></table></div><div class="modal-actions"><button type="button" id="recCancelar" class="btn-light">Cancelar</button><button class="btn-primary">Registrar recepción</button></div></form></div></div>

    <div id="provEvalModal" class="modal-overlay hidden"><div class="modal-card" style="max-width:760px"><div class="modal-header"><div><span class="section-label">PROVEEDOR</span><h2 id="provEvalTitulo">Evaluación</h2></div><button id="provEvalCerrar" class="modal-close">×</button></div><div id="provEvalResumen"></div><form id="provEvalForm"><input id="provEvalId" type="hidden"><div class="form-grid">${['Calidad','Cumplimiento','Atención','Precio'].map((x,i)=>`<div class="form-group"><label>${x} (1-5)</label><input id="provEval${['Calidad','Cumplimiento','Atencion','Precio'][i]}" type="number" min="1" max="5" value="5" required></div>`).join('')}</div><div class="form-group"><label>Comentario</label><textarea id="provEvalComentario" maxlength="1000"></textarea></div><div class="modal-actions"><button type="button" id="provEvalCancelar" class="btn-light">Cancelar</button><button class="btn-primary">Guardar evaluación</button></div></form></div></div>`);
  }

  function msg(t,tipo='error'){const e=$('ocMessage');e.textContent=t;e.className=`module-message message-${tipo}`;}
  function cerrar(id){$(id)?.classList.add('hidden');}
  function abrir(id){$(id)?.classList.remove('hidden');}

  async function cargarMaestros(){
    const [p,pr]=await Promise.all([apiFetch('/proveedores'),apiFetch('/productos')]);
    proveedores=(p.proveedores||[]).filter(x=>x.estado); productos=(pr.productos||[]).filter(x=>x.estado);
    $('ocProveedor').innerHTML='<option value="">Seleccione...</option>'+proveedores.map(x=>`<option value="${x.id_proveedor}">${esc(x.razon_social)} - ${esc(x.ruc_documento)}</option>`).join('');
    $('ocProducto').innerHTML='<option value="">Seleccione...</option>'+productos.map(x=>`<option value="${x.id_producto}">${esc(x.codigo)} - ${esc(x.nombre)}</option>`).join('');
  }

  function renderDetalle(){
    $('ocDetalle').innerHTML=detalle.length?detalle.map((d,i)=>`<tr><td>${esc(d.nombre)}</td><td>${d.cantidad}</td><td>${money(d.costo_unitario)}</td><td>${money(d.cantidad*d.costo_unitario)}</td><td><button type="button" class="btn-light" data-quitar="${i}">Quitar</button></td></tr>`).join(''):'<tr><td colspan="5" class="table-empty">Agrega productos.</td></tr>';
    const sub=detalle.reduce((a,d)=>a+d.cantidad*d.costo_unitario,0), igv=sub*.18; $('ocTotales').textContent=`Subtotal ${money(sub)} | IGV ${money(igv)} | Total ${money(sub+igv)}`;
    $('ocDetalle').querySelectorAll('[data-quitar]').forEach(b=>b.onclick=()=>{detalle.splice(Number(b.dataset.quitar),1);renderDetalle();});
  }

  async function cargar(buscar=''){
    try{ const q=buscar?`?buscar=${encodeURIComponent(buscar)}`:''; const r=await apiFetch(`/abastecimiento/ordenes${q}`); ordenes=r.ordenes||[];
      $('ocStatTotal').textContent=ordenes.length; $('ocStatPend').textContent=ordenes.filter(x=>['SOLICITADA','APROBADA','PARCIAL'].includes(x.estado)).length; $('ocStatRec').textContent=ordenes.filter(x=>x.estado==='RECIBIDA').length; $('ocStatMonto').textContent=money(ordenes.filter(x=>x.estado!=='CANCELADA').reduce((a,x)=>a+Number(x.total||0),0));
      $('ocBody').innerHTML=ordenes.length?ordenes.map(o=>{const sol=Number(o.unidades_solicitadas||0),rec=Number(o.unidades_recibidas||0),pct=sol?Math.round(rec/sol*100):0; return `<tr><td><strong>${esc(o.numero_orden)}</strong></td><td>${esc(o.proveedor)}<br><small>${esc(o.ruc_documento)}</small></td><td>${new Date(o.fecha_emision).toLocaleDateString('es-PE')}</td><td>${o.fecha_entrega_estimada?new Date(o.fecha_entrega_estimada+'T00:00:00').toLocaleDateString('es-PE'):'-'}</td><td>${rec}/${sol} (${pct}%)</td><td><strong>${money(o.total)}</strong></td><td><span class="status-badge">${esc(o.estado)}</span></td><td><button class="btn-light" data-ver="${o.id_orden}">Ver</button> ${o.estado==='SOLICITADA'&&usuarioActual?.rol==='ADMINISTRADOR'?`<button class="btn-secondary" data-aprobar="${o.id_orden}">Aprobar</button>`:''} ${['APROBADA','PARCIAL'].includes(o.estado)?`<button class="btn-primary" data-recibir="${o.id_orden}">Recibir</button>`:''} <button class="btn-light" data-eval="${o.id_proveedor}">Proveedor</button></td></tr>`}).join(''):'<tr><td colspan="8" class="table-empty">Sin órdenes.</td></tr>';
      eventosTabla();
    }catch(e){msg(e.message);}
  }

  function eventosTabla(){
    document.querySelectorAll('[data-ver]').forEach(b=>b.onclick=()=>verOrden(Number(b.dataset.ver)));
    document.querySelectorAll('[data-aprobar]').forEach(b=>b.onclick=async()=>{if(confirm('¿Aprobar esta orden de compra?')){await apiFetch(`/abastecimiento/ordenes/${b.dataset.aprobar}/aprobar`,{method:'PUT'});await cargar();}});
    document.querySelectorAll('[data-recibir]').forEach(b=>b.onclick=()=>abrirRecepcion(Number(b.dataset.recibir)));
    document.querySelectorAll('[data-eval]').forEach(b=>b.onclick=()=>abrirEvaluacion(Number(b.dataset.eval)));
  }

  async function verOrden(id){
    const r=await apiFetch(`/abastecimiento/ordenes/${id}`),o=r.orden;
    $('ocDetalleTitulo').textContent=o.numero_orden;
    $('ocDetalleContenido').innerHTML=`<div class="stats"><article class="stat-card"><div><span>Proveedor</span><strong style="font-size:16px">${esc(o.proveedor)}</strong><small>${esc(o.ruc_documento)}</small></div></article><article class="stat-card"><div><span>Estado</span><strong>${esc(o.estado)}</strong></div></article><article class="stat-card"><div><span>Total</span><strong>${money(o.total)}</strong></div></article></div><div class="table-container"><table><thead><tr><th>Producto</th><th>Solicitado</th><th>Recibido</th><th>Pendiente</th><th>Costo</th></tr></thead><tbody>${o.detalle.map(d=>`<tr><td>${esc(d.codigo)} - ${esc(d.producto)}</td><td>${d.cantidad_solicitada}</td><td>${d.cantidad_recibida}</td><td>${d.cantidad_pendiente}</td><td>${money(d.costo_unitario)}</td></tr>`).join('')}</tbody></table></div><h3 style="margin-top:16px">Recepciones</h3><div class="table-container"><table><thead><tr><th>ID</th><th>Fecha</th><th>Guía</th><th>Estado</th><th>Compra</th><th></th></tr></thead><tbody>${o.recepciones.length?o.recepciones.map(x=>`<tr><td>#${x.id_recepcion}</td><td>${new Date(x.fecha_recepcion).toLocaleString('es-PE')}</td><td>${esc(x.numero_guia||'-')}</td><td>${esc(x.estado)}</td><td>${x.id_compra?'#'+x.id_compra:'Pendiente'}</td><td>${!x.id_compra&&usuarioActual?.rol==='ADMINISTRADOR'?`<button class="btn-secondary" data-contabilizar="${x.id_recepcion}">Registrar compra</button>`:''}</td></tr>`).join(''):'<tr><td colspan="6" class="table-empty">Sin recepciones.</td></tr>'}</tbody></table></div>`;
    abrir('ocDetalleModal');
    $('ocDetalleContenido').querySelectorAll('[data-contabilizar]').forEach(b=>b.onclick=()=>contabilizar(Number(b.dataset.contabilizar),id));
  }

  async function contabilizar(idRecepcion,idOrden){
    const metodo=prompt('Método de pago: EFECTIVO, YAPE, PLIN, TRANSFERENCIA, TARJETA o CREDITO','CREDITO'); if(!metodo)return;
    let dias=30;if(metodo.trim().toUpperCase()==='CREDITO'){dias=Number(prompt('Días de crédito','30')||30);}
    try{const r=await apiFetch(`/abastecimiento/recepciones/${idRecepcion}/registrar-compra`,{method:'POST',body:JSON.stringify({metodo_pago:metodo,dias_credito:dias})});alert(`${r.mensaje}. Compra #${r.id_compra}`);await verOrden(idOrden);await cargar();}catch(e){alert(e.message);}
  }

  async function abrirRecepcion(id){
    const r=await apiFetch(`/abastecimiento/ordenes/${id}`),o=r.orden; $('recOrden').value=id;$('recGuia').value='';$('recObs').value='';
    const pendientes=o.detalle.filter(d=>Number(d.cantidad_pendiente)>0); $('recBody').innerHTML=pendientes.map(d=>`<tr data-det="${d.id_detalle}"><td>${esc(d.codigo)} - ${esc(d.producto)}</td><td>${d.cantidad_pendiente}</td><td><input data-cant type="number" min="0" max="${d.cantidad_pendiente}" value="${d.cantidad_pendiente}" style="width:85px"></td><td><select data-cal><option>CONFORME</option><option>OBSERVADO</option></select></td><td><input data-lote maxlength="80" style="width:90px"></td><td><input data-serie maxlength="120" style="width:100px"></td><td><input data-vence type="date" style="width:135px"></td><td><input data-obs maxlength="500"></td></tr>`).join(''); abrir('ocRecepcionModal');
  }

  async function abrirEvaluacion(id){
    const r=await apiFetch(`/abastecimiento/proveedores/${id}/evaluacion`); $('provEvalId').value=id;$('provEvalTitulo').textContent=`Evaluación - ${r.proveedor.razon_social}`;
    const m=r.metricas; $('provEvalForm').classList.toggle('hidden', usuarioActual?.rol!=='ADMINISTRADOR'); $('provEvalResumen').innerHTML=`<div class="stats"><article class="stat-card"><div><span>Score</span><strong>${Number(m.score_final||0).toFixed(2)}/5</strong><small>${esc(m.clasificacion)}</small></div></article><article class="stat-card"><div><span>Órdenes</span><strong>${m.ordenes||0}</strong><small>${m.entregas_tarde||0} tardías</small></div></article><article class="stat-card"><div><span>Calidad</span><strong>${Number(m.calidad||0).toFixed(2)}</strong><small>${m.recepciones_observadas||0} observadas</small></div></article></div>`; abrir('provEvalModal');
  }

  function eventos(){
    document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{ $('abastecimientoSection').classList.add('hidden'); if(b.dataset.section==='abastecimiento'){ $('moduleSection').classList.add('hidden'); $('abastecimientoSection').classList.remove('hidden'); $('pageTitle').textContent='Órdenes de Compra'; $('btnNuevaOC').classList.toggle('hidden', usuarioActual?.rol!=='ADMINISTRADOR'); cargar(); }}));
    $('btnNuevaOC').onclick=async()=>{detalle=[];renderDetalle();await cargarMaestros();abrir('ocModal');};
    $('ocCerrar').onclick=$('ocCancelar').onclick=()=>cerrar('ocModal'); $('ocDetalleCerrar').onclick=$('ocDetalleCerrar2').onclick=()=>cerrar('ocDetalleModal'); $('recCerrar').onclick=$('recCancelar').onclick=()=>cerrar('ocRecepcionModal'); $('provEvalCerrar').onclick=$('provEvalCancelar').onclick=()=>cerrar('provEvalModal');
    $('ocAgregar').onclick=()=>{const id=Number($('ocProducto').value),q=Number($('ocCantidad').value),c=Number($('ocCosto').value);const p=productos.find(x=>Number(x.id_producto)===id);if(!p||!Number.isInteger(q)||q<=0||!Number.isFinite(c)||c<0)return alert('Producto, cantidad o costo inválido');if(detalle.some(x=>x.id_producto===id))return alert('El producto ya fue agregado');detalle.push({id_producto:id,nombre:p.nombre,cantidad:q,costo_unitario:c});renderDetalle();};
    $('ocForm').onsubmit=async e=>{e.preventDefault();if(!detalle.length)return alert('Agrega productos');try{await apiFetch('/abastecimiento/ordenes',{method:'POST',body:JSON.stringify({id_proveedor:Number($('ocProveedor').value),fecha_entrega_estimada:$('ocFechaEntrega').value||null,condiciones_pago:$('ocCondiciones').value,observaciones:$('ocObservaciones').value,productos:detalle})});cerrar('ocModal');await cargar();}catch(err){alert(err.message);}};
    $('recForm').onsubmit=async e=>{e.preventDefault();const productos=[...$('recBody').querySelectorAll('tr[data-det]')].map(tr=>({id_detalle:Number(tr.dataset.det),cantidad_recibida:Number(tr.querySelector('[data-cant]').value),estado_calidad:tr.querySelector('[data-cal]').value,lote:tr.querySelector('[data-lote]').value,serie:tr.querySelector('[data-serie]').value,fecha_vencimiento:tr.querySelector('[data-vence]').value||null,observacion:tr.querySelector('[data-obs]').value})).filter(x=>x.cantidad_recibida>0);if(!productos.length)return alert('Indica al menos una cantidad recibida');try{await apiFetch(`/abastecimiento/ordenes/${$('recOrden').value}/recepciones`,{method:'POST',body:JSON.stringify({numero_guia:$('recGuia').value,observaciones:$('recObs').value,productos})});cerrar('ocRecepcionModal');await cargar();}catch(err){alert(err.message);}};
    $('provEvalForm').onsubmit=async e=>{e.preventDefault();const id=$('provEvalId').value;try{await apiFetch(`/abastecimiento/proveedores/${id}/evaluacion`,{method:'POST',body:JSON.stringify({calidad:Number($('provEvalCalidad').value),cumplimiento:Number($('provEvalCumplimiento').value),atencion:Number($('provEvalAtencion').value),precio:Number($('provEvalPrecio').value),comentario:$('provEvalComentario').value})});cerrar('provEvalModal');alert('Evaluación guardada');}catch(err){alert(err.message);}};
    $('btnBuscarOC').onclick=()=>cargar($('buscarOC').value); $('btnRecargarOC').onclick=()=>cargar(); $('buscarOC').addEventListener('keydown',e=>{if(e.key==='Enter')cargar(e.target.value);});
  }

  interfaz(); eventos(); window.cargarAbastecimiento=()=>cargar(); window.abrirEvaluacionProveedor=abrirEvaluacion;
})();

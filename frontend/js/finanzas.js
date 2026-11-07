/* =========================================================
   DMV SUMINISTROS E INGENIERÍA - FINANZAS
   Cuentas por cobrar / pagar + cuadre de caja
   ========================================================= */
(() => {
  if (document.getElementById('finanzasSection')) return;
  const moduleSection=document.getElementById('moduleSection');
  if(!moduleSection) return;

  moduleSection.insertAdjacentHTML('beforebegin', `
  <section id="finanzasSection" class="page-section hidden">
    <div class="module-header">
      <div><span class="section-label">CONTROL FINANCIERO</span><h1>Finanzas</h1>
      <p>Cuentas por cobrar, obligaciones con proveedores y cuadre operativo de caja.</p></div>
      <button id="btnRecargarFinanzas" class="btn-light">Actualizar</button>
    </div>
    <div class="stats">
      <article class="stat-card"><div class="stat-icon">💳</div><div><span>Por cobrar</span><strong id="finCobrar">S/ 0.00</strong><small id="finCobrarCant">0 cuenta(s)</small></div></article>
      <article class="stat-card"><div class="stat-icon">🏭</div><div><span>Por pagar</span><strong id="finPagar">S/ 0.00</strong><small id="finPagarCant">0 cuenta(s)</small></div></article>
      <article class="stat-card"><div class="stat-icon">⚠️</div><div><span>Vencido</span><strong id="finVencido">S/ 0.00</strong><small>Cobrar + pagar vencido</small></div></article>
      <article class="stat-card"><div class="stat-icon">💵</div><div><span>Saldo caja</span><strong id="finCaja">S/ 0.00</strong><small id="finCajaEstado">Sin caja abierta</small></div></article>
    </div>

    <div class="module-card" style="margin-top:20px">
      <div class="table-toolbar" style="gap:10px;flex-wrap:wrap">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="tabCobrar" class="btn-primary">Cuentas por cobrar</button>
          <button id="tabPagar" class="btn-light">Cuentas por pagar</button>
          <button id="tabCuadre" class="btn-light">Cuadre de caja</button>
        </div>
        <select id="filtroEstadoFinanzas" style="max-width:190px"><option value="">Todos los estados</option><option>PENDIENTE</option><option>PARCIAL</option><option>VENCIDO</option></select>
      </div>
      <div id="finanzasMessage" class="module-message hidden"></div>
      <div id="finanzasContenido"></div>
    </div>
  </section>

  <div id="pagoFinanzasModal" class="modal-overlay hidden">
    <div class="modal-card" style="max-width:600px">
      <div class="modal-header"><div><span class="section-label">REGISTRAR PAGO</span><h2 id="pagoFinanzasTitulo">Pago</h2></div><button id="btnCerrarPagoFinanzas" class="modal-close">×</button></div>
      <form id="pagoFinanzasForm">
        <input type="hidden" id="pagoFinanzasTipo"><input type="hidden" id="pagoFinanzasId">
        <div id="pagoFinanzasResumen" style="padding:14px;border:1px solid #e2e8f0;border-radius:9px;background:#f8fafc;margin-bottom:16px"></div>
        <div class="form-group"><label>Monto</label><input id="pagoFinanzasMonto" type="number" min="0.01" step="0.01" required></div>
        <div class="form-group"><label>Método de pago</label><select id="pagoFinanzasMetodo" required><option>EFECTIVO</option><option>YAPE</option><option>PLIN</option><option>TRANSFERENCIA</option><option>TARJETA</option></select></div>
        <div class="form-group"><label>Observación</label><input id="pagoFinanzasObs" type="text" maxlength="300" placeholder="Opcional"></div>
        <div id="pagoFinanzasMessage" class="module-message hidden"></div>
        <div class="modal-actions"><button type="button" id="btnCancelarPagoFinanzas" class="btn-light">Cancelar</button><button type="submit" class="btn-primary">Registrar pago</button></div>
      </form>
    </div>
  </div>`);

  const sec=document.getElementById('finanzasSection'), contenido=document.getElementById('finanzasContenido'), msg=document.getElementById('finanzasMessage');
  let vista='COBRAR', cuentas=[];
  const moneda=v=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(v||0));
  const fecha=v=>v?new Date(v).toLocaleDateString('es-PE'):'Sin fecha';
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  function mensaje(t,tipo='error'){msg.textContent=t;msg.className=`module-message ${tipo}`;}
  function limpiar(){msg.textContent='';msg.className='module-message hidden';}

  async function cargarResumen(){
    const r=await apiFetch('/finanzas/resumen'); const x=r.resumen||{};
    document.getElementById('finCobrar').textContent=moneda(x.cuentas_cobrar?.total); document.getElementById('finCobrarCant').textContent=`${x.cuentas_cobrar?.cantidad||0} cuenta(s)`;
    document.getElementById('finPagar').textContent=moneda(x.cuentas_pagar?.total); document.getElementById('finPagarCant').textContent=`${x.cuentas_pagar?.cantidad||0} cuenta(s)`;
    document.getElementById('finVencido').textContent=moneda(Number(x.cuentas_cobrar?.vencido||0)+Number(x.cuentas_pagar?.vencido||0));
    document.getElementById('finCaja').textContent=moneda(x.caja?.saldo_actual); document.getElementById('finCajaEstado').textContent=x.caja?.abierta?`Caja #${x.caja.id_caja} abierta`:'Sin caja abierta';
  }

  async function cargarCuentas(){
    limpiar(); const estado=document.getElementById('filtroEstadoFinanzas').value; const ruta=vista==='COBRAR'?'/finanzas/cuentas-cobrar':'/finanzas/cuentas-pagar';
    const r=await apiFetch(`${ruta}${estado?`?estado=${encodeURIComponent(estado)}`:''}`); cuentas=r.cuentas||[];
    const esCobrar=vista==='COBRAR';
    contenido.innerHTML=`<div class="table-container"><table><thead><tr><th>${esCobrar?'Venta':'Compra'}</th><th>${esCobrar?'Cliente':'Proveedor'}</th><th>Total</th><th>Pagado</th><th>Pendiente</th><th>Vencimiento</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${cuentas.length?cuentas.map(x=>`<tr><td>#${esCobrar?x.id_venta:x.id_compra}</td><td>${esc(esCobrar?x.cliente:x.proveedor)}</td><td>${moneda(x.total)}</td><td>${moneda(x.total_pagado)}</td><td><strong>${moneda(x.saldo_pendiente)}</strong></td><td>${fecha(x.fecha_vencimiento)}</td><td><span class="status-badge ${x.estado_pago==='VENCIDO'?'danger':x.estado_pago==='PARCIAL'?'warning':'pending'}">${esc(x.estado_pago)}</span></td><td><button class="btn-secondary btn-pago-fin" data-id="${esCobrar?x.id_venta:x.id_compra}">${esCobrar?'Abonar':'Pagar'}</button> <button class="btn-light btn-venc-fin" data-id="${esCobrar?x.id_venta:x.id_compra}">Vencimiento</button></td></tr>`).join(''):`<tr><td colspan="8" class="table-empty">No hay cuentas pendientes.</td></tr>`}</tbody></table></div>`;
    contenido.querySelectorAll('.btn-pago-fin').forEach(b=>b.addEventListener('click',()=>abrirPago(Number(b.dataset.id))));
    contenido.querySelectorAll('.btn-venc-fin').forEach(b=>b.addEventListener('click',()=>cambiarVencimiento(Number(b.dataset.id))));
  }

  async function cargarCuadre(){
    limpiar(); const r=await apiFetch('/finanzas/cuadre/actual');
    if(!r.caja_abierta){contenido.innerHTML='<div class="table-empty" style="padding:30px">No existe una caja abierta.</div>';return;}
    const c=r.cuadre; contenido.innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:18px"><div class="stat-card"><div><span>Saldo inicial</span><strong>${moneda(c.saldo_inicial)}</strong></div></div><div class="stat-card"><div><span>Ingresos</span><strong>${moneda(c.ingresos)}</strong></div></div><div class="stat-card"><div><span>Egresos</span><strong>${moneda(c.egresos)}</strong></div></div><div class="stat-card"><div><span>Saldo esperado</span><strong>${moneda(c.saldo_esperado)}</strong></div></div></div><h3>Movimientos por método</h3><div class="table-container"><table><thead><tr><th>Método</th><th>Ingresos</th><th>Egresos</th><th>Neto</th></tr></thead><tbody>${(c.por_metodo||[]).map(x=>`<tr><td>${esc(x.metodo_pago)}</td><td>${moneda(x.ingresos)}</td><td>${moneda(x.egresos)}</td><td>${moneda(Number(x.ingresos)-Number(x.egresos))}</td></tr>`).join('')||'<tr><td colspan="4" class="table-empty">Sin movimientos</td></tr>'}</tbody></table></div><p style="margin-top:15px"><strong>Movimientos manuales:</strong> ingresos ${moneda(c.manuales?.ingresos_manuales)} / egresos ${moneda(c.manuales?.egresos_manuales)}</p>`;
  }

  function setVista(v){vista=v; document.getElementById('tabCobrar').className=v==='COBRAR'?'btn-primary':'btn-light';document.getElementById('tabPagar').className=v==='PAGAR'?'btn-primary':'btn-light';document.getElementById('tabCuadre').className=v==='CUADRE'?'btn-primary':'btn-light';document.getElementById('filtroEstadoFinanzas').style.display=v==='CUADRE'?'none':'';v==='CUADRE'?cargarCuadre():cargarCuentas();}

  function abrirPago(id){const x=cuentas.find(c=>(vista==='COBRAR'?c.id_venta:c.id_compra)===id); if(!x)return; document.getElementById('pagoFinanzasTipo').value=vista;document.getElementById('pagoFinanzasId').value=id;document.getElementById('pagoFinanzasTitulo').textContent=vista==='COBRAR'?`Abono de venta #${id}`:`Pago de compra #${id}`;document.getElementById('pagoFinanzasMonto').value=Number(x.saldo_pendiente).toFixed(2);document.getElementById('pagoFinanzasMonto').max=Number(x.saldo_pendiente).toFixed(2);document.getElementById('pagoFinanzasResumen').innerHTML=`<strong>${esc(vista==='COBRAR'?x.cliente:x.proveedor)}</strong><br>Saldo pendiente: <strong>${moneda(x.saldo_pendiente)}</strong>`;document.getElementById('pagoFinanzasModal').classList.remove('hidden');}

  async function cambiarVencimiento(id){const f=prompt('Nueva fecha de vencimiento (AAAA-MM-DD):');if(!f)return;try{const ruta=vista==='COBRAR'?`/finanzas/cuentas-cobrar/${id}/vencimiento`:`/finanzas/cuentas-pagar/${id}/vencimiento`;await apiFetch(ruta,{method:'PATCH',body:JSON.stringify({fecha_vencimiento:f})});await recargar();mensaje('Vencimiento actualizado.','success');}catch(e){mensaje(e.message);}}

  async function recargar(){await cargarResumen(); if(vista==='CUADRE')await cargarCuadre();else await cargarCuentas();}

  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{sec.classList.add('hidden');if(b.dataset.section!=='finanzas')return;moduleSection.classList.add('hidden');sec.classList.remove('hidden');const t=document.getElementById('pageTitle');if(t)t.textContent='Finanzas';recargar().catch(e=>mensaje(e.message));}));
  document.getElementById('tabCobrar').addEventListener('click',()=>setVista('COBRAR'));document.getElementById('tabPagar').addEventListener('click',()=>setVista('PAGAR'));document.getElementById('tabCuadre').addEventListener('click',()=>setVista('CUADRE'));document.getElementById('filtroEstadoFinanzas').addEventListener('change',cargarCuentas);document.getElementById('btnRecargarFinanzas').addEventListener('click',recargar);
  const modal=document.getElementById('pagoFinanzasModal'); const cerrar=()=>modal.classList.add('hidden');document.getElementById('btnCerrarPagoFinanzas').addEventListener('click',cerrar);document.getElementById('btnCancelarPagoFinanzas').addEventListener('click',cerrar);
  document.getElementById('pagoFinanzasForm').addEventListener('submit',async e=>{e.preventDefault();const tipo=document.getElementById('pagoFinanzasTipo').value,id=Number(document.getElementById('pagoFinanzasId').value);const body={monto:Number(document.getElementById('pagoFinanzasMonto').value),metodo_pago:document.getElementById('pagoFinanzasMetodo').value,observacion:document.getElementById('pagoFinanzasObs').value};try{const ruta=tipo==='COBRAR'?`/finanzas/cuentas-cobrar/${id}/pagos`:`/finanzas/cuentas-pagar/${id}/pagos`;await apiFetch(ruta,{method:'POST',body:JSON.stringify(body)});cerrar();await recargar();mensaje(tipo==='COBRAR'?'Abono registrado correctamente.':'Pago a proveedor registrado correctamente.','success');}catch(err){const m=document.getElementById('pagoFinanzasMessage');m.textContent=err.message;m.className='module-message error';}});
})();

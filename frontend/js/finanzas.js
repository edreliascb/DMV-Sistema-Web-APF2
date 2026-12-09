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
          <button id="tabTesoreria" class="btn-light" type="button" hidden style="display:none">Tesorería y vencimientos</button>
        </div>
        <select id="filtroEstadoFinanzas" style="max-width:190px"><option value="">Todos los estados</option><option>PENDIENTE</option><option>PARCIAL</option><option>VENCIDO</option></select>
      </div>
      <div id="finanzasMessage" class="module-message hidden"></div>
      <div id="finanzasContenido"></div>
      <div id="finTesoreriaPanel" class="hidden" style="padding:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#102e4b;color:white;padding:16px;border-radius:12px;margin-bottom:14px"><div><span style="font-size:.8rem;color:#c5d7e7">ADMINISTRACIÓN · DMV</span><h2 style="margin:5px 0">Tesorería y vencimientos</h2><p style="margin:0;color:#dbe8f2">Análisis financiero de solo lectura</p></div><label style="color:white">Periodo de movimientos <select id="finTesoreriaMeses" style="color:#102e4b;background:#fff;padding:8px;border-radius:6px"><option value="3">3 meses</option><option value="6" selected>6 meses</option><option value="12">12 meses</option></select></label></div>
        <div id="finTesoreriaDatos" aria-live="polite"></div>
        <section style="margin-top:18px;padding:18px;border:1px solid #e2e8f0;border-radius:12px;background:white"><h3>Control de integración empresarial</h3><p>Últimas 50 ventas y compras por ID. No corrige ni emite documentos.</p><button type="button" id="btnTrazaDMV" class="btn-light">Consultar trazabilidad</button><div id="trazaDMV" aria-live="polite"></div></section>
      </div>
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
  let vista='COBRAR', cuentas=[], saldoPagoEsperado=null, enviandoPago=false, secTraza=0;
  const moneda=v=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(v||0));
  const fecha=v=>v?new Date(v).toLocaleDateString('es-PE'):'Sin fecha';
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  function mensaje(t,tipo='error'){msg.textContent=t;msg.className=`module-message ${tipo}`;}
  function limpiar(){msg.textContent='';msg.className='module-message hidden';}

  // Tesorería independiente: las consultas no cambian los saldos ni registran pagos.
  const panelT=document.getElementById('finTesoreriaPanel'),tabT=document.getElementById('tabTesoreria'),stats=sec.querySelector('.stats');
  let seqT=0;
  const admin=()=>String(typeof usuarioActual!=='undefined'?usuarioActual?.rol:'').toUpperCase()==='ADMINISTRADOR';
  const labels={VENCIDO_31:'Vencido más de 30 días',VENCIDO_1_30:'Vencido 1 a 30 días',HOY_7:'Hoy a 7 días',DIAS_8_30:'8 a 30 días',MAS_30:'Más de 30 días',SIN_FECHA:'Sin fecha'};
  const formatoT=v=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':moneda(v);
  const sumaT=(arr,clave)=>Math.round(arr.reduce((s,x)=>s+Math.round(Number(x[clave])*100),0))/100;
  function tablaT(titulos,filas,vacio='Sin registros para mostrar.'){
    return `<div class="table-container"><table><thead><tr>${titulos.map(t=>`<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${filas.length?filas.map(f=>`<tr>${f.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${titulos.length}" class="table-empty">${esc(vacio)}</td></tr>`}</tbody></table></div>`;
  }
  const bloqueT=(titulo,sub,cuerpo)=>`<section style="margin-top:18px;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff"><h3 style="margin:0 0 6px;color:#102e4b">${esc(titulo)}</h3><p style="font-size:.88rem;color:#64748b;margin:0 0 12px">${esc(sub)}</p>${cuerpo}</section>`;
  const noT='<p role="status">Datos no disponibles. Revisa la conexión o el esquema financiero.</p>';
  async function cargarTesoreria(){
    if(!admin())return;
    const n=++seqT, destino=document.getElementById('finTesoreriaDatos'), meses=document.getElementById('finTesoreriaMeses').value;
    destino.textContent='Consultando SQL Server…';
    try{
      const r=await apiFetch('/finanzas/tesoreria?meses='+encodeURIComponent(meses));if(n!==seqT||vista!=='TESORERIA'||!admin())return;
      const d=r.datos||{}, a=d.antiguedad, f=d.flujo;
      const tarjeta=(label,valor,detalle)=>`<article class="stat-card"><div><span>${esc(label)}</span><strong>${esc(valor)}</strong><small>${esc(detalle)}</small></div></article>`;
      const total=(tipo,keys)=>a?formatoT(sumaT(keys.map(k=>a[tipo][k]),'importe')):'—';
      const keys=Object.keys(labels),ven=keys.slice(0,2);
      const neto=f?formatoT(sumaT(f,'neto')):'—';
      const kpis=[tarjeta('Por cobrar',total('COBRAR',keys),'Ventas completadas'),tarjeta('Por pagar',total('PAGAR',keys),'Compras registradas'),tarjeta('Cobros vencidos',total('COBRAR',ven),'Incluye abonos parciales'),tarjeta('Pagos vencidos',total('PAGAR',ven),'Incluye abonos parciales'),tarjeta('Cobros próximos (7 días)',total('COBRAR',['HOY_7']),'Desde hoy inclusive'),tarjeta('Pagos próximos (7 días)',total('PAGAR',['HOY_7']),'Desde hoy inclusive'),tarjeta('Entradas registradas',f?formatoT(sumaT(f,'ingresos')):'—','Periodo elegido'),tarjeta('Movimiento neto',neto,'No equivale a saldo bancario')].join('');
      const antig=a?tablaT(['Vencimiento','Cuentas por cobrar','Importe por cobrar','Cuentas por pagar','Importe por pagar'],keys.map(k=>[labels[k],a.COBRAR[k].cantidad,formatoT(a.COBRAR[k].importe),a.PAGAR[k].cantidad,formatoT(a.PAGAR[k].importe)])):noT;
      const agenda=d.agenda?tablaT(['Tipo','Operación','Cliente / proveedor','Saldo','Fecha límite','Días restantes'],d.agenda.map(x=>[x.tipo,'#'+x.id,x.tercero||'Sin tercero',formatoT(x.saldo),x.vencimiento||'Sin fecha',x.dias??'—'])):noT;
      const flujo=f?tablaT(['Mes','Entradas','Salidas','Movimiento neto'],f.map(x=>[x.mes,formatoT(x.ingresos),formatoT(x.egresos),formatoT(x.neto)])):noT;
      const met=d.metodos?tablaT(['Método','Movimientos','Entradas','Salidas','Neto'],d.metodos.map(x=>[x.metodo,x.cantidad,formatoT(x.ingresos),formatoT(x.egresos),formatoT((Math.round(Number(x.ingresos)*100)-Math.round(Number(x.egresos)*100))/100)])):noT;
      const calidad=d.calidad?tablaT(['Tipo','Sin saldo/pago registrado','Descuadre aritmético','Sin vencimiento'],['COBRAR','PAGAR'].map(t=>{const x=d.calidad.find(y=>y.tipo===t)||{sin_datos:0,descuadres:0,sin_fecha:0};return[t,x.sin_datos,x.descuadres,x.sin_fecha];})):noT;
      const excl=d.excluidos?tablaT(['Tipo','Operaciones excluidas','Saldo registrado'],d.excluidos.map(x=>[x.tipo,x.cantidad,formatoT(x.importe)])):noT;
      destino.innerHTML=`<p style="color:#64748b;font-size:.88rem">Corte: ${esc(r.periodo?.hoy)} · Movimientos desde ${esc(r.periodo?.desde)} · Los saldos corresponden al estado actual, no a un cierre histórico.</p>${r.noDisponibles?.length?'<p role="alert" style="color:#9a3412">Algunas consultas no se completaron; los datos faltantes no se representan como cero.</p>':''}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">${kpis}</div>`+
        bloqueT('Antigüedad de obligaciones','Saldos pendientes según fecha, incluso si el estado de pago figura como parcial.',antig)+
        bloqueT('Agenda de cobros y pagos','Hasta 50 obligaciones vencidas, próximas a 30 días o sin fecha, ordenadas por vencimiento. El total completo está en antigüedad.',agenda)+
        bloqueT('Flujo de caja registrado','Entradas y salidas de MovimientosCaja. El mes actual es parcial; no representa utilidad ni un estado contable certificado.',flujo)+
        bloqueT('Movimientos por medio de pago','Incluye transferencias, tarjetas y otros medios tal como fueron registrados. No consulta cuentas bancarias.',met)+
        bloqueT('Control de calidad de saldos','Identifica registros por revisar. No modifica ni reconcilia automáticamente.',calidad)+
        bloqueT('Operaciones fuera del alcance','Ventas no completadas y compras no registradas con saldo positivo; no se suman a los indicadores.',excl);
    }catch(e){if(n===seqT&&vista==='TESORERIA')destino.textContent=e.message||'No se pudo cargar tesorería.';}
  }
  function mostrarTesoreria(){
    const activa=vista==='TESORERIA'&&admin();tabT.hidden=!admin();tabT.style.display=admin()?'':'none';tabT.className=activa?'btn-primary':'btn-light';
    panelT.classList.toggle('hidden',!activa);contenido.classList.toggle('hidden',activa);stats.classList.toggle('hidden',activa);
    if(!activa){++seqT;++secTraza;document.getElementById('finTesoreriaDatos').textContent='';document.getElementById('trazaDMV').textContent='';}
  }

  async function cargarResumen(){
    const r=await apiFetch('/finanzas/resumen'); const x=r.resumen||{};
    document.getElementById('finCobrar').textContent=moneda(x.cuentas_cobrar?.total); document.getElementById('finCobrarCant').textContent=`${x.cuentas_cobrar?.cantidad||0} cuenta(s)`;
    document.getElementById('finPagar').textContent=moneda(x.cuentas_pagar?.total); document.getElementById('finPagarCant').textContent=`${x.cuentas_pagar?.cantidad||0} cuenta(s)`;
    document.getElementById('finVencido').textContent=moneda(Number(x.cuentas_cobrar?.vencido||0)+Number(x.cuentas_pagar?.vencido||0));
    document.getElementById('finCaja').textContent=moneda(x.caja?.saldo_actual); document.getElementById('finCajaEstado').textContent=x.caja?.abierta?`Caja #${x.caja.id_caja} abierta`:'Sin caja abierta';
  }

  async function cargarCuentas(){
    limpiar(); const vistaSolicitada=vista; const estado=document.getElementById('filtroEstadoFinanzas').value; const ruta=vista==='COBRAR'?'/finanzas/cuentas-cobrar':'/finanzas/cuentas-pagar';
    const r=await apiFetch(`${ruta}${estado?`?estado=${encodeURIComponent(estado)}`:''}`); if(vista!==vistaSolicitada)return;cuentas=r.cuentas||[];
    const esCobrar=vista==='COBRAR';
    contenido.innerHTML=`<div class="table-container"><table><thead><tr><th>${esCobrar?'Venta':'Compra'}</th><th>${esCobrar?'Cliente':'Proveedor'}</th><th>Total</th><th>Pagado</th><th>Pendiente</th><th>Vencimiento</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${cuentas.length?cuentas.map(x=>`<tr><td>#${esCobrar?x.id_venta:x.id_compra}</td><td>${esc(esCobrar?x.cliente:x.proveedor)}</td><td>${moneda(x.total)}</td><td>${moneda(x.total_pagado)}</td><td><strong>${moneda(x.saldo_pendiente)}</strong></td><td>${fecha(x.fecha_vencimiento)}</td><td><span class="status-badge ${x.estado_pago==='VENCIDO'?'danger':x.estado_pago==='PARCIAL'?'warning':'pending'}">${esc(x.estado_pago)}</span></td><td><button class="btn-secondary btn-pago-fin" data-id="${esCobrar?x.id_venta:x.id_compra}">${esCobrar?'Abonar':'Pagar'}</button> <button class="btn-light btn-venc-fin" data-id="${esCobrar?x.id_venta:x.id_compra}">Vencimiento</button></td></tr>`).join(''):`<tr><td colspan="8" class="table-empty">No hay cuentas pendientes.</td></tr>`}</tbody></table></div>`;
    contenido.querySelectorAll('.btn-pago-fin').forEach(b=>b.addEventListener('click',()=>abrirPago(Number(b.dataset.id))));
    contenido.querySelectorAll('.btn-venc-fin').forEach(b=>b.addEventListener('click',()=>cambiarVencimiento(Number(b.dataset.id))));
  }

  async function cargarCuadre(){
    limpiar(); const r=await apiFetch('/finanzas/cuadre/actual');if(vista!=='CUADRE')return;
    if(!r.caja_abierta){contenido.innerHTML='<div class="table-empty" style="padding:30px">No existe una caja abierta.</div>';return;}
    const c=r.cuadre; contenido.innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:18px"><div class="stat-card"><div><span>Saldo inicial</span><strong>${moneda(c.saldo_inicial)}</strong></div></div><div class="stat-card"><div><span>Ingresos</span><strong>${moneda(c.ingresos)}</strong></div></div><div class="stat-card"><div><span>Egresos</span><strong>${moneda(c.egresos)}</strong></div></div><div class="stat-card"><div><span>Saldo esperado</span><strong>${moneda(c.saldo_esperado)}</strong></div></div></div><h3>Movimientos por método</h3><div class="table-container"><table><thead><tr><th>Método</th><th>Ingresos</th><th>Egresos</th><th>Neto</th></tr></thead><tbody>${(c.por_metodo||[]).map(x=>`<tr><td>${esc(x.metodo_pago)}</td><td>${moneda(x.ingresos)}</td><td>${moneda(x.egresos)}</td><td>${moneda(Number(x.ingresos)-Number(x.egresos))}</td></tr>`).join('')||'<tr><td colspan="4" class="table-empty">Sin movimientos</td></tr>'}</tbody></table></div><p style="margin-top:15px"><strong>Movimientos manuales:</strong> ingresos ${moneda(c.manuales?.ingresos_manuales)} / egresos ${moneda(c.manuales?.egresos_manuales)}</p>`;
  }

  function setVista(v){
    if(v==='TESORERIA'&&!admin())return;
    vista=v;limpiar();
    document.getElementById('tabCobrar').className=v==='COBRAR'?'btn-primary':'btn-light';document.getElementById('tabPagar').className=v==='PAGAR'?'btn-primary':'btn-light';document.getElementById('tabCuadre').className=v==='CUADRE'?'btn-primary':'btn-light';
    document.getElementById('filtroEstadoFinanzas').style.display=['CUADRE','TESORERIA'].includes(v)?'none':'';
    mostrarTesoreria();
    if(v==='TESORERIA'){cargarTesoreria();return;}
    recargar().catch(e=>mensaje(e.message));
  }

  function abrirPago(id){const x=cuentas.find(c=>(vista==='COBRAR'?c.id_venta:c.id_compra)===id); if(!x||enviandoPago)return; saldoPagoEsperado=Number(x.saldo_pendiente);document.getElementById('pagoFinanzasMessage').textContent='';document.getElementById('pagoFinanzasMessage').className='module-message hidden'; document.getElementById('pagoFinanzasTipo').value=vista;document.getElementById('pagoFinanzasId').value=id;document.getElementById('pagoFinanzasTitulo').textContent=vista==='COBRAR'?`Abono de venta #${id}`:`Pago de compra #${id}`;document.getElementById('pagoFinanzasMonto').value=Number(x.saldo_pendiente).toFixed(2);document.getElementById('pagoFinanzasMonto').max=Number(x.saldo_pendiente).toFixed(2);document.getElementById('pagoFinanzasResumen').innerHTML=`<strong>${esc(vista==='COBRAR'?x.cliente:x.proveedor)}</strong><br>Saldo pendiente: <strong>${moneda(x.saldo_pendiente)}</strong>`;document.getElementById('pagoFinanzasModal').classList.remove('hidden');}

  async function cambiarVencimiento(id){const f=prompt('Nueva fecha de vencimiento (AAAA-MM-DD):');if(!f)return;try{const ruta=vista==='COBRAR'?`/finanzas/cuentas-cobrar/${id}/vencimiento`:`/finanzas/cuentas-pagar/${id}/vencimiento`;await apiFetch(ruta,{method:'PATCH',body:JSON.stringify({fecha_vencimiento:f})});await recargar();mensaje('Vencimiento actualizado.','success');}catch(e){mensaje(e.message);}}

  async function recargar(){if(vista==='TESORERIA'){if(admin())return cargarTesoreria();return;}await cargarResumen(); if(vista==='CUADRE')await cargarCuadre();else if(vista!=='TESORERIA')await cargarCuentas();}

  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{sec.classList.add('hidden');if(b.dataset.section!=='finanzas'){++seqT;++secTraza;document.getElementById('trazaDMV').textContent='';document.getElementById('finTesoreriaDatos').textContent='';return;}if(vista==='TESORERIA'&&!admin())setVista('COBRAR');mostrarTesoreria();moduleSection.classList.add('hidden');sec.classList.remove('hidden');const t=document.getElementById('pageTitle');if(t)t.textContent='Finanzas';recargar().catch(e=>mensaje(e.message));}));
  document.getElementById('tabCobrar').addEventListener('click',()=>setVista('COBRAR'));document.getElementById('tabPagar').addEventListener('click',()=>setVista('PAGAR'));document.getElementById('tabCuadre').addEventListener('click',()=>setVista('CUADRE'));tabT.addEventListener('click',()=>setVista('TESORERIA'));document.getElementById('finTesoreriaMeses').addEventListener('change',cargarTesoreria);document.getElementById('filtroEstadoFinanzas').addEventListener('change',cargarCuentas);document.getElementById('btnRecargarFinanzas').addEventListener('click',recargar);
  const modal=document.getElementById('pagoFinanzasModal'); const cerrar=()=>{if(!enviandoPago)modal.classList.add('hidden');};document.getElementById('btnCerrarPagoFinanzas').addEventListener('click',cerrar);document.getElementById('btnCancelarPagoFinanzas').addEventListener('click',cerrar);
  document.getElementById('btnTrazaDMV').addEventListener('click',async()=>{
    if(!admin()||vista!=='TESORERIA')return;
    const n=++secTraza,d=document.getElementById('trazaDMV');d.textContent='Consultando registros…';
    try{const r=await apiFetch('/finanzas/trazabilidad');if(n!==secTraza||vista!=='TESORERIA'||!admin())return;
      d.innerHTML=bloqueT('Ventas y servicios','Kardex: unidades de productos; comprobantes: estados registrados, no confirmados en SUNAT.',tablaT(['Venta','Origen','Total','Pendiente','Kardex / detalle','Caja registrada','Comprobante','Control'],r.ventas.map(x=>[x.id_venta,x.origen,formatoT(x.total),formatoT(x.saldo_pendiente),`${x.kardex}/${x.unidades}`,formatoT(x.caja),x.comprobante||'Sin comprobante',x.control])))+bloqueT('Compras y recepciones','Las compras desde recepción reutilizan el Kardex de la recepción.',tablaT(['Compra','Recepción','Total','Pendiente','Kardex / detalle','Caja registrada','Control'],r.compras.map(x=>[x.id_compra,x.id_recepcion_compra||'Directa',formatoT(x.total),formatoT(x.saldo_pendiente),`${x.kardex}/${x.unidades}`,formatoT(x.caja),x.control])));
    }catch(e){if(n===secTraza)d.textContent=e.message||'No disponible';}
  });
  document.getElementById('pagoFinanzasForm').addEventListener('submit',async e=>{
    e.preventDefault();if(enviandoPago)return;
    const tipo=document.getElementById('pagoFinanzasTipo').value,id=Number(document.getElementById('pagoFinanzasId').value);
    const body={monto:Number(document.getElementById('pagoFinanzasMonto').value),saldo_esperado:saldoPagoEsperado,metodo_pago:document.getElementById('pagoFinanzasMetodo').value,observacion:document.getElementById('pagoFinanzasObs').value};
    const btn=e.currentTarget.querySelector('button[type=submit]');enviandoPago=true;btn.disabled=true;
    try{const ruta=tipo==='COBRAR'?`/finanzas/cuentas-cobrar/${id}/pagos`:`/finanzas/cuentas-pagar/${id}/pagos`;await apiFetch(ruta,{method:'POST',body:JSON.stringify(body)});modal.classList.add('hidden');try{await recargar();mensaje('Pago registrado correctamente.','success');}catch(_){mensaje('Pago registrado. Actualiza para ver los nuevos saldos.','success');}}
    catch(err){const m=document.getElementById('pagoFinanzasMessage');m.textContent=(err.message||'No se pudo confirmar')+' Revisa el historial antes de repetir.';m.className='module-message error';}
    finally{enviandoPago=false;btn.disabled=false;}
  });
})();

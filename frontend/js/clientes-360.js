(() => {
  if (document.getElementById('cliente360Modal')) return;
  document.body.insertAdjacentHTML('beforeend', `
    <div id="cliente360Modal" class="modal-overlay hidden"><div class="modal-card" style="max-width:1050px"><div class="modal-header"><div><span class="section-label">TRAZABILIDAD COMERCIAL</span><h2 id="cliente360Title">Historial 360°</h2></div><button id="btnCerrarCliente360" class="modal-close">×</button></div><div id="cliente360Body">Cargando...</div></div></div>
  `);
  const modal=document.getElementById('cliente360Modal');
  const moneda=v=>new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(v||0));
  const fecha=v=>v?new Date(v).toLocaleString('es-PE'):'-';
  const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  const tabla=(tit,cab,filas,vacio)=>`<h3 style="margin:18px 0 8px">${tit}</h3><div class="table-container"><table><thead><tr>${cab.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${filas||`<tr><td colspan="${cab.length}" class="table-empty">${vacio}</td></tr>`}</tbody></table></div>`;
  window.verHistorialCliente=async id=>{
    try{
      modal.classList.remove('hidden');document.getElementById('cliente360Body').innerHTML='Cargando historial...';
      const r=await apiFetch(`/clientes/${id}/historial`); const c=r.cliente||{}, x=r.historial||{}, s=r.resumen||{};
      document.getElementById('cliente360Title').textContent=`Historial 360° — ${c.nombres_razon_social||''}`;
      document.getElementById('cliente360Body').innerHTML=`
        <div class="stats"><article class="stat-card"><div><span>Cotizaciones</span><strong>${s.cotizaciones||0}</strong></div></article><article class="stat-card"><div><span>Ventas</span><strong>${s.ventas||0}</strong><small>${moneda(s.total_comprado)}</small></div></article><article class="stat-card"><div><span>Servicios</span><strong>${s.servicios||0}</strong></div></article><article class="stat-card"><div><span>Saldo pendiente</span><strong>${moneda(s.saldo_pendiente)}</strong></div></article></div>
        <p style="margin-top:14px"><strong>${esc(c.tipo_documento||'DOC')} ${esc(c.numero_documento||'')}</strong> · ${esc(c.telefono||'Sin teléfono')} · ${esc(c.correo||'Sin correo')}</p>
        ${tabla('Cotizaciones',['ID','Fecha','Estado','Total'],(x.cotizaciones||[]).map(a=>`<tr><td>#${a.id_cotizacion}</td><td>${fecha(a.fecha)}</td><td>${esc(a.estado)}</td><td>${moneda(a.total)}</td></tr>`).join(''),'Sin cotizaciones')}
        ${tabla('Ventas',['ID','Fecha','Origen','Pago','Total','Pendiente'],(x.ventas||[]).map(a=>`<tr><td>#${a.id_venta}</td><td>${fecha(a.fecha)}</td><td>${esc(a.origen)}</td><td>${esc(a.estado_pago||a.metodo_pago)}</td><td>${moneda(a.total)}</td><td>${moneda(a.saldo_pendiente)}</td></tr>`).join(''),'Sin ventas')}
        ${tabla('Servicios técnicos',['ID','Fecha','Técnico','Estado','Descripción'],(x.servicios||[]).map(a=>`<tr><td>#${a.id_servicio}</td><td>${fecha(a.fecha_registro)}</td><td>${esc(a.tecnico||'SIN ASIGNAR')}</td><td>${esc(a.estado)}</td><td>${esc(a.descripcion)}</td></tr>`).join(''),'Sin servicios')}
        ${tabla('Comprobantes',['ID','Tipo','Serie/Número','SUNAT','Fecha'],(x.comprobantes||[]).map(a=>`<tr><td>#${a.id_comprobante}</td><td>${esc(a.tipo_comprobante)}</td><td>${esc(a.serie)}-${String(a.correlativo).padStart(8,'0')}</td><td>${esc(a.estado_sunat)}</td><td>${fecha(a.fecha_emision)}</td></tr>`).join(''),'Sin comprobantes')}
        ${tabla('Pagos recibidos',['Venta','Fecha','Método','Monto'],(x.pagos||[]).map(a=>`<tr><td>#${a.id_venta}</td><td>${fecha(a.fecha)}</td><td>${esc(a.metodo_pago)}</td><td>${moneda(a.monto)}</td></tr>`).join(''),'Sin pagos registrados')}
      `;
    }catch(e){document.getElementById('cliente360Body').innerHTML=`<div class="module-message error">${esc(e.message)}</div>`;}
  };
  document.getElementById('btnCerrarCliente360').addEventListener('click',()=>modal.classList.add('hidden'));
})();

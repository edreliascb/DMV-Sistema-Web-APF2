/* =========================================================
   DMV - SUNAT RESUMEN DIARIO DE BOLETAS
   ========================================================= */
(() => {
    const $ = id => document.getElementById(id);
    const esc = v => String(v ?? '')
        .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
    const money = v => Number(v || 0).toLocaleString('es-PE', { style: 'currency', currency: 'PEN' });
    const localDate = () => {
        const d = new Date();
        return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    };
    const usuario = () => {
        try { return JSON.parse(localStorage.getItem('dmv_usuario') || 'null'); } catch { return null; }
    };
    const puedeGestionar = () => ['ADMINISTRADOR', 'VENTAS'].includes(String(usuario()?.rol || '').toUpperCase());

    function crearUI() {
        const section = $('dmvSunatDocumentos');
        if (!section || $('resumenesSunatCard')) return;
        const card = document.createElement('div');
        card.id = 'resumenesSunatCard';
        card.className = 'module-card';
        card.style.marginTop = '20px';
        card.innerHTML = `
            <div class="module-header" style="margin-bottom:16px;">
                <div>
                    <span class="section-label">BOLETAS ELECTRÓNICAS</span>
                    <h2>Resumen Diario SUNAT</h2>
                    <p>Flujo oficial: UBL 2.0 → sendSummary → ticket → getStatus → CDR.</p>
                </div>
            </div>
            <div class="table-toolbar" style="gap:12px;flex-wrap:wrap;">
                <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap;">
                    <div class="form-group" style="margin:0;min-width:190px;">
                        <label for="fechaResumenSunat">Fecha de las boletas</label>
                        <input id="fechaResumenSunat" type="date" value="${localDate()}">
                    </div>
                    <button id="btnVerPendientesResumen" class="btn-secondary" type="button">Ver pendientes</button>
                    <button id="btnGenerarResumenSunat" disabled title="Emisión tributaria bloqueada" class="btn-primary" type="button">Generar Resumen Diario</button>
                    <button id="btnRecargarResumenes" class="btn-light" type="button">Actualizar</button>
                </div>
                <div>
                    <strong id="contadorBoletasPendientes">0</strong> boleta(s) pendientes para la fecha
                </div>
            </div>
            <div id="resumenSunatMessage" class="module-message hidden"></div>
            <div class="table-container" style="margin-top:14px;">
                <table>
                    <thead>
                        <tr>
                            <th>Resumen</th><th>Fecha boletas</th><th>Documentos</th><th>Total</th>
                            <th>Modo</th><th>Estado</th><th>Ticket</th><th>Intentos</th><th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="resumenesSunatBody">
                        <tr><td colspan="9" class="table-empty">Cargando Resúmenes Diarios...</td></tr>
                    </tbody>
                </table>
            </div>
            <div style="margin-top:12px;font-size:.9rem;opacity:.8;">
                Las boletas no se envían individualmente con sendBill. Se informan mediante Resumen Diario según SEE - Sistemas del Contribuyente.
            </div>
        `;
        section.appendChild(card);
        $('btnGenerarResumenSunat')?.classList.toggle('hidden', !puedeGestionar());
    }

    function msg(texto, tipo = 'success') {
        const el = $('resumenSunatMessage');
        if (!el) return;
        el.textContent = texto;
        el.className = `module-message message-${tipo}`;
    }

    function clearMsg() {
        const el = $('resumenSunatMessage');
        if (!el) return;
        el.textContent = '';
        el.className = 'module-message hidden';
    }

    async function pendientes() {
        clearMsg();
        try {
            const fecha = $('fechaResumenSunat')?.value || localDate();
            const r = await apiFetch(`/resumenes-sunat/pendientes?fecha=${encodeURIComponent(fecha)}`);
            $('contadorBoletasPendientes').textContent = String(r.cantidad || 0);
            msg(`${r.cantidad || 0} boleta(s) pendiente(s) para ${r.fecha}.`, 'success');
        } catch (e) {
            msg(e.message, 'error');
        }
    }

    function acciones(r) {
        const items = [];
        if (puedeGestionar() && ['GENERADO', 'ERROR'].includes(r.estado)) {
            items.push(`<button class="btn-table" disabled title="Envío bloqueado" data-resumen-enviar="${r.id_resumen}">Enviar</button>`);
        }
        if (puedeGestionar() && ['ENVIADO', 'PROCESANDO'].includes(r.estado) && r.ticket) {
            items.push(`<button class="btn-table" disabled title="Consulta externa bloqueada" data-resumen-consultar="${r.id_resumen}">Consultar ticket</button>`);
        }
        if (r.xml_generado || r.xml_firmado) {
            items.push(`<button class="btn-table" data-resumen-xml="${r.id_resumen}">XML</button>`);
        }
        if (r.cdr_zip_base64) {
            items.push(`<button class="btn-table" data-resumen-cdr="${r.id_resumen}">CDR</button>`);
        }
        return items.join(' ');
    }

    async function cargar() {
        const body = $('resumenesSunatBody');
        if (!body) return;
        try {
            const r = await apiFetch('/resumenes-sunat');
            const filas = r.resumenes || [];
            body.innerHTML = filas.length ? filas.map(x => `
                <tr>
                    <td><strong>${esc(x.identificador)}</strong><br><small>${esc(new Date(x.fecha_generacion).toLocaleString('es-PE'))}</small></td>
                    <td>${esc(String(x.fecha_documentos || '').slice(0, 10))}</td>
                    <td>${Number(x.cantidad_documentos || 0)}</td>
                    <td>${esc(money(x.total_documentos))}</td>
                    <td>${esc(x.modo_envio)}</td>
                    <td><span class="badge badge-active">${esc(x.estado)}</span>${x.status_code ? `<br><small>statusCode ${esc(x.status_code)}</small>` : ''}</td>
                    <td style="max-width:170px;word-break:break-all;">${esc(x.ticket || '-')}</td>
                    <td>Envío ${Number(x.intentos_envio || 0)}<br>Consulta ${Number(x.intentos_consulta || 0)}</td>
                    <td><div class="table-actions">${acciones(x)}</div></td>
                </tr>
            `).join('') : '<tr><td colspan="9" class="table-empty">Todavía no hay Resúmenes Diarios.</td></tr>';
        } catch (e) {
            body.innerHTML = `<tr><td colspan="9" class="table-empty">${esc(e.message)}</td></tr>`;
        }
    }

    async function generar() {
        if (!puedeGestionar()) return;
        const fecha = $('fechaResumenSunat')?.value || localDate();
        if (!window.confirm(`¿Generar el Resumen Diario de las boletas emitidas el ${fecha}?`)) return;
        try {
            const r = await apiFetch('/resumenes-sunat/generar', {
                method: 'POST',
                body: JSON.stringify({ fecha_documentos: fecha })
            });
            msg(r.mensaje, 'success');
            await pendientes();
            await cargar();
            if (typeof window.cargarComprobantes === 'function') await window.cargarComprobantes();
        } catch (e) { msg(e.message, 'error'); }
    }

    async function enviar(id) {
        if (!window.confirm('¿Enviar este Resumen Diario al WebService oficial de SUNAT? En PRODUCCIÓN tiene efecto tributario real.')) return;
        try {
            const r = await apiFetch(`/resumenes-sunat/${id}/enviar`, { method: 'POST', body: '{}' });
            msg(`${r.mensaje} Ticket: ${r.ticket}`, 'success');
            await cargar();
        } catch (e) { msg(e.message, 'error'); }
    }

    async function consultar(id) {
        try {
            const r = await apiFetch(`/resumenes-sunat/${id}/consultar`, { method: 'POST', body: '{}' });
            msg(`${r.mensaje} Estado: ${r.estado} (statusCode ${r.status_code}).`, r.estado === 'RECHAZADO' ? 'error' : 'success');
            await cargar();
            if (typeof window.cargarComprobantes === 'function') await window.cargarComprobantes();
        } catch (e) { msg(e.message, 'error'); }
    }

    async function descargar(id, tipo) {
        const token = localStorage.getItem('dmv_token');
        try {
            const response = await fetch(`/api/resumenes-sunat/${id}/${tipo}`, { headers: { Authorization: `Bearer ${token}` } });
            if (!response.ok) {
                const d = await response.json().catch(() => ({}));
                throw new Error(d.mensaje || 'No se pudo descargar el archivo');
            }
            const blob = await response.blob();
            const cd = response.headers.get('Content-Disposition') || '';
            const m = cd.match(/filename="?([^";]+)"?/i);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = m?.[1] || `resumen-${id}.${tipo}`;
            document.body.appendChild(a); a.click(); a.remove();
            URL.revokeObjectURL(a.href);
        } catch (e) { msg(e.message, 'error'); }
    }

    crearUI();
    $('btnVerPendientesResumen')?.addEventListener('click', pendientes);
    $('btnGenerarResumenSunat')?.addEventListener('click', generar);
    $('btnRecargarResumenes')?.addEventListener('click', async () => { await pendientes(); await cargar(); });
    $('fechaResumenSunat')?.addEventListener('change', pendientes);
    $('resumenesSunatBody')?.addEventListener('click', e => {
        const b1 = e.target.closest('[data-resumen-enviar]');
        const b2 = e.target.closest('[data-resumen-consultar]');
        const b3 = e.target.closest('[data-resumen-xml]');
        const b4 = e.target.closest('[data-resumen-cdr]');
        if (b1) enviar(Number(b1.dataset.resumenEnviar));
        if (b2) consultar(Number(b2.dataset.resumenConsultar));
        if (b3) descargar(Number(b3.dataset.resumenXml), 'xml');
        if (b4) descargar(Number(b4.dataset.resumenCdr), 'cdr');
    });

    $('navComprobantes')?.addEventListener('click', async () => {
        setTimeout(async () => { await pendientes(); await cargar(); }, 100);
    });
})();

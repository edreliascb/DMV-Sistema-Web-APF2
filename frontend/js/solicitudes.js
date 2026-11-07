/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - SOLICITUDES DE SERVICIO TI
   ========================================================= */

(() => {

    const $s = id =>
        document.getElementById(id);

    const escapar = valor =>
        String(valor ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');

    const usuario = () => {
        try {
            return JSON.parse(
                localStorage.getItem('dmv_usuario') || 'null'
            );
        } catch {
            return null;
        }
    };

    const esAdmin = () =>
        String(usuario()?.rol || '').toUpperCase() === 'ADMINISTRADOR';

    const fecha = valor => {
        if (!valor) return '-';
        const d = new Date(valor);
        if (Number.isNaN(d.getTime())) return escapar(valor);
        return d.toLocaleString('es-PE');
    };

    const etiqueta = valor =>
        String(valor || '-')
            .replaceAll('_', ' ');


    function crearEstructura() {

        if ($s('solicitudesSection')) return;

        const referencia = $s('moduleSection');

        referencia.insertAdjacentHTML(
            'beforebegin',
            `
            <section id="solicitudesSection" class="page-section hidden">

                <div class="module-header">
                    <div>
                        <span class="section-label">GESTIÓN DEL SERVICIO</span>
                        <h1>Solicitudes TI</h1>
                        <p>Solicitudes de información, acceso y soporte con seguimiento y SLA.</p>
                    </div>

                    <button id="btnNuevaSolicitud" class="btn-primary">
                        + Nueva solicitud
                    </button>
                </div>

                <div class="stats" style="margin-bottom:20px;">
                    <article class="stat-card">
                        <div class="stat-icon">🎫</div>
                        <div><span>Total</span><strong id="solStatTotal">0</strong><small>Solicitudes visibles</small></div>
                    </article>
                    <article class="stat-card">
                        <div class="stat-icon">⏳</div>
                        <div><span>Pendientes</span><strong id="solStatPendientes">0</strong><small>Por resolver</small></div>
                    </article>
                    <article class="stat-card">
                        <div class="stat-icon">✅</div>
                        <div><span>Resueltas</span><strong id="solStatResueltas">0</strong><small>Resueltas o cerradas</small></div>
                    </article>
                </div>

                <div class="module-card">
                    <div class="table-toolbar">
                        <div class="search-wrapper" style="display:flex;gap:10px;flex-wrap:wrap;">
                            <input id="buscarSolicitud" type="text" placeholder="Buscar código, asunto, solicitante...">

                            <select id="filtroTipoSolicitud">
                                <option value="">Todos los tipos</option>
                                <option value="INFORMACION">Información</option>
                                <option value="ACCESO">Acceso</option>
                                <option value="SOPORTE">Soporte</option>
                            </select>

                            <select id="filtroEstadoSolicitud">
                                <option value="">Todos los estados</option>
                                <option value="REGISTRADA">Registrada</option>
                                <option value="EN ANALISIS">En análisis</option>
                                <option value="EN ATENCION">En atención</option>
                                <option value="RESUELTA">Resuelta</option>
                                <option value="CERRADA">Cerrada</option>
                                <option value="RECHAZADA">Rechazada</option>
                            </select>

                            <button id="btnBuscarSolicitud" class="btn-secondary">Buscar</button>
                        </div>

                        <button id="btnRecargarSolicitudes" class="btn-light">Actualizar</button>
                    </div>

                    <div id="solicitudesMessage" class="module-message hidden"></div>

                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Código</th>
                                    <th>Fecha</th>
                                    <th>Solicitante</th>
                                    <th>Tipo</th>
                                    <th>Asunto</th>
                                    <th>Prioridad</th>
                                    <th>SLA</th>
                                    <th>Responsable</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="solicitudesTableBody"></tbody>
                        </table>
                    </div>

                    <div class="table-footer">
                        Total: <strong id="totalSolicitudesTabla">0</strong> solicitud(es)
                    </div>
                </div>
            </section>

            <div id="solicitudModal" class="modal-overlay hidden">
                <div class="modal-card" style="max-width:700px;">
                    <div class="modal-header">
                        <div>
                            <span class="section-label">NUEVA SOLICITUD</span>
                            <h2>Registrar solicitud TI</h2>
                        </div>
                        <button id="btnCerrarSolicitudModal" class="modal-close" type="button">×</button>
                    </div>

                    <form id="solicitudForm">
                        <div class="form-grid">
                            <div class="form-group">
                                <label for="tipoSolicitud">Tipo</label>
                                <select id="tipoSolicitud" required>
                                    <option value="">Seleccione...</option>
                                    <option value="INFORMACION">Solicitud de información</option>
                                    <option value="ACCESO">Solicitud de acceso</option>
                                    <option value="SOPORTE">Solicitud de soporte</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="prioridadSolicitud">Prioridad</label>
                                <select id="prioridadSolicitud" required>
                                    <option value="BAJA">Baja - SLA 48 h</option>
                                    <option value="MEDIA" selected>Media - SLA 24 h</option>
                                    <option value="ALTA">Alta - SLA 8 h</option>
                                    <option value="CRITICA">Crítica - SLA 4 h</option>
                                </select>
                            </div>

                            <div class="form-group full-column">
                                <label for="asuntoSolicitud">Asunto</label>
                                <input id="asuntoSolicitud" maxlength="180" required>
                            </div>

                            <div class="form-group full-column">
                                <label for="descripcionSolicitud">Descripción</label>
                                <textarea id="descripcionSolicitud" rows="5" maxlength="1200" required style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>
                        </div>

                        <div id="solicitudFormMessage" class="module-message hidden"></div>

                        <div class="modal-actions">
                            <button id="btnCancelarSolicitud" type="button" class="btn-light">Cancelar</button>
                            <button type="submit" class="btn-primary">Registrar solicitud</button>
                        </div>
                    </form>
                </div>
            </div>

            <div id="gestionarSolicitudModal" class="modal-overlay hidden">
                <div class="modal-card" style="max-width:760px;">
                    <div class="modal-header">
                        <div>
                            <span class="section-label">ATENCIÓN Y SOPORTE</span>
                            <h2 id="gestionarSolicitudTitulo">Gestionar solicitud</h2>
                        </div>
                        <button id="btnCerrarGestionSolicitud" class="modal-close" type="button">×</button>
                    </div>

                    <form id="gestionarSolicitudForm">
                        <input type="hidden" id="gestionarSolicitudId">

                        <div id="gestionarSolicitudResumen" style="margin-bottom:18px;padding:14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;"></div>

                        <div class="form-grid">
                            <div class="form-group">
                                <label for="responsableSolicitud">Responsable</label>
                                <select id="responsableSolicitud">
                                    <option value="">Sin asignar</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="estadoGestionSolicitud">Estado</label>
                                <select id="estadoGestionSolicitud" required>
                                    <option value="REGISTRADA">Registrada</option>
                                    <option value="EN ANALISIS">En análisis</option>
                                    <option value="EN ATENCION">En atención</option>
                                    <option value="RESUELTA">Resuelta</option>
                                    <option value="CERRADA">Cerrada</option>
                                    <option value="RECHAZADA">Rechazada</option>
                                </select>
                            </div>

                            <div class="form-group full-column">
                                <label for="solucionSolicitud">Solución / respuesta</label>
                                <textarea id="solucionSolicitud" rows="5" maxlength="1500" style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>
                        </div>

                        <div id="gestionarSolicitudMessage" class="module-message hidden"></div>

                        <div class="modal-actions">
                            <button id="btnCancelarGestionSolicitud" type="button" class="btn-light">Cancelar</button>
                            <button type="submit" class="btn-primary">Guardar atención</button>
                        </div>
                    </form>
                </div>
            </div>
            `
        );
    }


    crearEstructura();

    const section = $s('solicitudesSection');
    const nav = $s('navSolicitudes');
    const tbody = $s('solicitudesTableBody');
    let solicitudesActuales = [];


    function mostrarMensaje(id, mensaje, tipo = 'error') {
        const el = $s(id);
        if (!el) return;
        el.textContent = mensaje;
        el.className = `module-message message-${tipo}`;
    }

    function limpiarMensaje(id) {
        $s(id)?.classList.add('hidden');
    }


    function actualizarEstadisticas() {
        const total = solicitudesActuales.length;
        const pendientes = solicitudesActuales.filter(
            s => !['RESUELTA', 'CERRADA', 'RECHAZADA'].includes(s.estado)
        ).length;
        const resueltas = solicitudesActuales.filter(
            s => ['RESUELTA', 'CERRADA'].includes(s.estado)
        ).length;

        $s('solStatTotal').textContent = total;
        $s('solStatPendientes').textContent = pendientes;
        $s('solStatResueltas').textContent = resueltas;
        $s('totalSolicitudesTabla').textContent = total;
    }


    function renderizar() {

        actualizarEstadisticas();

        if (!solicitudesActuales.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="table-empty">
                        No se encontraron solicitudes.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = solicitudesActuales.map(s => {
            const accion = esAdmin()
                ? `<button class="btn-table" data-gestionar-solicitud="${s.id_solicitud}">Gestionar</button>`
                : `<button class="btn-table" data-ver-solicitud="${s.id_solicitud}">Ver</button>`;

            return `
                <tr>
                    <td><strong>${escapar(s.codigo)}</strong></td>
                    <td>${escapar(fecha(s.fecha_registro))}</td>
                    <td>${escapar(s.solicitante)}</td>
                    <td>${escapar(etiqueta(s.tipo))}</td>
                    <td>${escapar(s.asunto)}</td>
                    <td>${escapar(etiqueta(s.prioridad))}</td>
                    <td>${Number(s.sla_horas || 0)} h</td>
                    <td>${escapar(s.responsable || 'Sin asignar')}</td>
                    <td><span class="badge badge-active">${escapar(etiqueta(s.estado))}</span></td>
                    <td><div class="table-actions">${accion}</div></td>
                </tr>
            `;
        }).join('');
    }


    async function cargarSolicitudes() {

        try {
            limpiarMensaje('solicitudesMessage');

            const params = new URLSearchParams();
            const buscar = $s('buscarSolicitud').value.trim();
            const tipo = $s('filtroTipoSolicitud').value;
            const estado = $s('filtroEstadoSolicitud').value;

            if (buscar) params.set('buscar', buscar);
            if (tipo) params.set('tipo', tipo);
            if (estado) params.set('estado', estado);

            const respuesta = await apiFetch(
                `/solicitudes${params.toString() ? `?${params}` : ''}`
            );

            solicitudesActuales = respuesta.solicitudes || [];
            renderizar();

        } catch (error) {
            mostrarMensaje(
                'solicitudesMessage',
                error.message || 'No se pudieron cargar las solicitudes'
            );
        }
    }


    function abrirNueva() {
        $s('solicitudForm').reset();
        $s('prioridadSolicitud').value = 'MEDIA';
        limpiarMensaje('solicitudFormMessage');
        $s('solicitudModal').classList.remove('hidden');
    }

    function cerrarNueva() {
        $s('solicitudModal').classList.add('hidden');
    }


    async function cargarResponsables() {

        if (!esAdmin()) return;

        const respuesta = await apiFetch('/usuarios');
        const select = $s('responsableSolicitud');

        select.innerHTML = '<option value="">Sin asignar</option>';

        (respuesta.usuarios || [])
            .filter(u => Boolean(u.estado))
            .forEach(u => {
                const option = document.createElement('option');
                option.value = u.id_usuario;
                option.textContent = `${u.nombres} ${u.apellidos} (${u.nombre_rol})`;
                select.appendChild(option);
            });
    }


    async function gestionar(id) {

        try {
            limpiarMensaje('gestionarSolicitudMessage');

            const respuesta = await apiFetch(`/solicitudes/${id}`);
            const s = respuesta.solicitud;

            await cargarResponsables();

            $s('gestionarSolicitudId').value = s.id_solicitud;
            $s('gestionarSolicitudTitulo').textContent = `Gestionar ${s.codigo}`;
            $s('responsableSolicitud').value = s.id_responsable || '';
            $s('estadoGestionSolicitud').value = s.estado;
            $s('solucionSolicitud').value = s.solucion || '';

            $s('gestionarSolicitudResumen').innerHTML = `
                <strong>${escapar(s.asunto)}</strong><br>
                <span>${escapar(etiqueta(s.tipo))} · ${escapar(etiqueta(s.prioridad))} · SLA ${Number(s.sla_horas || 0)} h</span><br><br>
                <span>${escapar(s.descripcion)}</span><br><br>
                <small>Solicitante: ${escapar(s.solicitante)} · Registrada: ${escapar(fecha(s.fecha_registro))}</small>
            `;

            $s('gestionarSolicitudModal').classList.remove('hidden');

        } catch (error) {
            mostrarMensaje(
                'solicitudesMessage',
                error.message || 'No se pudo abrir la solicitud'
            );
        }
    }


    async function ver(id) {
        try {
            const respuesta = await apiFetch(`/solicitudes/${id}`);
            const s = respuesta.solicitud;
            alert(
                `${s.codigo}\n\n` +
                `Tipo: ${etiqueta(s.tipo)}\n` +
                `Prioridad: ${etiqueta(s.prioridad)}\n` +
                `Estado: ${etiqueta(s.estado)}\n` +
                `SLA: ${s.sla_horas} horas\n\n` +
                `${s.asunto}\n${s.descripcion}\n\n` +
                `Respuesta: ${s.solucion || 'Pendiente de atención'}`
            );
        } catch (error) {
            mostrarMensaje('solicitudesMessage', error.message);
        }
    }


    nav?.addEventListener('click', () => {
        section.classList.remove('hidden');
        const titulo = $s('pageTitle');
        if (titulo) titulo.textContent = 'Solicitudes TI';
        cargarSolicitudes();
    });

    document.querySelectorAll('.nav-item').forEach(boton => {
        if (boton.dataset.section !== 'solicitudes') {
            boton.addEventListener('click', () => {
                section.classList.add('hidden');
            });
        }
    });

    $s('btnNuevaSolicitud')?.addEventListener('click', abrirNueva);
    $s('btnCerrarSolicitudModal')?.addEventListener('click', cerrarNueva);
    $s('btnCancelarSolicitud')?.addEventListener('click', cerrarNueva);

    $s('btnBuscarSolicitud')?.addEventListener('click', cargarSolicitudes);
    $s('btnRecargarSolicitudes')?.addEventListener('click', cargarSolicitudes);
    $s('filtroTipoSolicitud')?.addEventListener('change', cargarSolicitudes);
    $s('filtroEstadoSolicitud')?.addEventListener('change', cargarSolicitudes);

    $s('buscarSolicitud')?.addEventListener('keydown', event => {
        if (event.key === 'Enter') cargarSolicitudes();
    });

    $s('solicitudForm')?.addEventListener('submit', async event => {
        event.preventDefault();

        try {
            limpiarMensaje('solicitudFormMessage');

            await apiFetch('/solicitudes', {
                method: 'POST',
                body: JSON.stringify({
                    tipo: $s('tipoSolicitud').value,
                    prioridad: $s('prioridadSolicitud').value,
                    asunto: $s('asuntoSolicitud').value.trim(),
                    descripcion: $s('descripcionSolicitud').value.trim()
                })
            });

            cerrarNueva();
            mostrarMensaje(
                'solicitudesMessage',
                'Solicitud registrada correctamente',
                'success'
            );
            cargarSolicitudes();

        } catch (error) {
            mostrarMensaje(
                'solicitudFormMessage',
                error.message || 'No se pudo registrar la solicitud'
            );
        }
    });

    tbody?.addEventListener('click', event => {
        const gestionarId = event.target.dataset.gestionarSolicitud;
        const verId = event.target.dataset.verSolicitud;

        if (gestionarId) gestionar(gestionarId);
        if (verId) ver(verId);
    });

    const cerrarGestion = () =>
        $s('gestionarSolicitudModal').classList.add('hidden');

    $s('btnCerrarGestionSolicitud')?.addEventListener('click', cerrarGestion);
    $s('btnCancelarGestionSolicitud')?.addEventListener('click', cerrarGestion);

    $s('gestionarSolicitudForm')?.addEventListener('submit', async event => {
        event.preventDefault();

        try {
            limpiarMensaje('gestionarSolicitudMessage');

            const id = $s('gestionarSolicitudId').value;

            await apiFetch(`/solicitudes/${id}/gestionar`, {
                method: 'PATCH',
                body: JSON.stringify({
                    id_responsable: $s('responsableSolicitud').value || null,
                    estado: $s('estadoGestionSolicitud').value,
                    solucion: $s('solucionSolicitud').value.trim()
                })
            });

            cerrarGestion();
            mostrarMensaje(
                'solicitudesMessage',
                'Solicitud actualizada correctamente',
                'success'
            );
            cargarSolicitudes();

        } catch (error) {
            mostrarMensaje(
                'gestionarSolicitudMessage',
                error.message || 'No se pudo actualizar la solicitud'
            );
        }
    });

})();

/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - GESTIÓN Y CONTROL DE CAMBIOS
   ========================================================= */

(() => {

    const $c = id =>
        document.getElementById(id);

    const escapar = valor =>
        String(valor ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');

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

        if ($c('cambiosSection')) return;

        const referencia = $c('moduleSection');

        referencia.insertAdjacentHTML(
            'beforebegin',
            `
            <section id="cambiosSection" class="page-section hidden">

                <div class="module-header">
                    <div>
                        <span class="section-label">GESTIÓN DEL SERVICIO</span>
                        <h1>Control de Cambios</h1>
                        <p>Registro, evaluación, aprobación, implementación, validación, reversión y contingencia.</p>
                    </div>

                    <button id="btnNuevoCambio" class="btn-primary">
                        + Solicitar cambio
                    </button>
                </div>

                <div class="stats" style="margin-bottom:20px;">
                    <article class="stat-card">
                        <div class="stat-icon">🔄</div>
                        <div><span>Total</span><strong id="chgStatTotal">0</strong><small>Cambios registrados</small></div>
                    </article>
                    <article class="stat-card">
                        <div class="stat-icon">⏳</div>
                        <div><span>En proceso</span><strong id="chgStatProceso">0</strong><small>Evaluación o implementación</small></div>
                    </article>
                    <article class="stat-card">
                        <div class="stat-icon">✅</div>
                        <div><span>Cerrados</span><strong id="chgStatCerrados">0</strong><small>Validados y cerrados</small></div>
                    </article>
                </div>

                <div class="module-card">
                    <div class="table-toolbar">
                        <div class="search-wrapper" style="display:flex;gap:10px;flex-wrap:wrap;">
                            <input id="buscarCambio" type="text" placeholder="Buscar código, título, componente...">

                            <select id="filtroCategoriaCambio">
                                <option value="">Todas las categorías</option>
                                <option value="APLICACION">Aplicación</option>
                                <option value="INFRAESTRUCTURA">Infraestructura</option>
                                <option value="DOCUMENTACION">Documentación</option>
                                <option value="CALENDARIO">Calendario</option>
                            </select>

                            <select id="filtroEstadoCambio">
                                <option value="">Todos los estados</option>
                                <option value="SOLICITADO">Solicitado</option>
                                <option value="EN EVALUACION">En evaluación</option>
                                <option value="APROBADO">Aprobado</option>
                                <option value="EN IMPLEMENTACION">En implementación</option>
                                <option value="VALIDADO">Validado</option>
                                <option value="CERRADO">Cerrado</option>
                                <option value="RECHAZADO">Rechazado</option>
                            </select>

                            <button id="btnBuscarCambio" class="btn-secondary">Buscar</button>
                        </div>

                        <button id="btnRecargarCambios" class="btn-light">Actualizar</button>
                    </div>

                    <div id="cambiosMessage" class="module-message hidden"></div>

                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Código</th>
                                    <th>Fecha</th>
                                    <th>Título</th>
                                    <th>Categoría</th>
                                    <th>Tipo</th>
                                    <th>Impacto</th>
                                    <th>Riesgo</th>
                                    <th>Responsable</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="cambiosTableBody"></tbody>
                        </table>
                    </div>

                    <div class="table-footer">
                        Total: <strong id="totalCambiosTabla">0</strong> cambio(s)
                    </div>
                </div>
            </section>

            <div id="cambioModal" class="modal-overlay hidden">
                <div class="modal-card" style="max-width:920px;">
                    <div class="modal-header">
                        <div>
                            <span class="section-label">SOLICITUD DE CAMBIO</span>
                            <h2>Registrar cambio</h2>
                        </div>
                        <button id="btnCerrarCambioModal" class="modal-close" type="button">×</button>
                    </div>

                    <form id="cambioForm">
                        <div class="form-grid">
                            <div class="form-group full-column">
                                <label for="tituloCambio">Título</label>
                                <input id="tituloCambio" maxlength="180" required>
                            </div>

                            <div class="form-group">
                                <label for="categoriaCambio">Categoría</label>
                                <select id="categoriaCambio" required>
                                    <option value="APLICACION">Aplicación</option>
                                    <option value="INFRAESTRUCTURA">Infraestructura</option>
                                    <option value="DOCUMENTACION">Documentación</option>
                                    <option value="CALENDARIO">Calendario</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="tipoCambio">Tipo</label>
                                <select id="tipoCambio" required>
                                    <option value="NORMAL">Normal</option>
                                    <option value="ESTANDAR">Estándar</option>
                                    <option value="EMERGENCIA">Emergencia</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="impactoCambio">Impacto</label>
                                <select id="impactoCambio" required>
                                    <option value="BAJO">Bajo</option>
                                    <option value="MEDIO" selected>Medio</option>
                                    <option value="ALTO">Alto</option>
                                    <option value="CRITICO">Crítico</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="riesgoCambio">Riesgo</label>
                                <select id="riesgoCambio" required>
                                    <option value="BAJO">Bajo</option>
                                    <option value="MEDIO" selected>Medio</option>
                                    <option value="ALTO">Alto</option>
                                    <option value="CRITICO">Crítico</option>
                                </select>
                            </div>

                            <div class="form-group full-column">
                                <label for="descripcionCambio">Descripción del cambio</label>
                                <textarea id="descripcionCambio" rows="4" maxlength="1800" required style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>

                            <div class="form-group full-column">
                                <label for="justificacionCambio">Justificación</label>
                                <textarea id="justificacionCambio" rows="3" maxlength="1800" required style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>

                            <div class="form-group full-column">
                                <label for="componentesCambio">Componentes afectados</label>
                                <input id="componentesCambio" maxlength="1200" placeholder="Ej.: backend, frontend, base de datos, documentación">
                            </div>

                            <div class="form-group full-column">
                                <label for="planPruebasCambio">Plan de pruebas</label>
                                <textarea id="planPruebasCambio" rows="3" maxlength="1800" required style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>

                            <div class="form-group full-column">
                                <label for="planReversionCambio">Plan de reversión</label>
                                <textarea id="planReversionCambio" rows="3" maxlength="1800" required style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>

                            <div class="form-group full-column">
                                <label for="planContingenciaCambio">Plan de contingencia</label>
                                <textarea id="planContingenciaCambio" rows="3" maxlength="1800" required style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>
                        </div>

                        <div id="cambioFormMessage" class="module-message hidden"></div>

                        <div class="modal-actions">
                            <button id="btnCancelarCambio" type="button" class="btn-light">Cancelar</button>
                            <button type="submit" class="btn-primary">Registrar cambio</button>
                        </div>
                    </form>
                </div>
            </div>

            <div id="gestionarCambioModal" class="modal-overlay hidden">
                <div class="modal-card" style="max-width:920px;">
                    <div class="modal-header">
                        <div>
                            <span class="section-label">CONTROL DE CAMBIOS</span>
                            <h2 id="gestionarCambioTitulo">Gestionar cambio</h2>
                        </div>
                        <button id="btnCerrarGestionCambio" class="modal-close" type="button">×</button>
                    </div>

                    <form id="gestionarCambioForm">
                        <input type="hidden" id="gestionarCambioId">

                        <div id="gestionarCambioResumen" style="margin-bottom:18px;padding:14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;"></div>

                        <div class="form-grid">
                            <div class="form-group">
                                <label for="responsableCambio">Responsable</label>
                                <select id="responsableCambio">
                                    <option value="">Sin asignar</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="estadoGestionCambio">Estado</label>
                                <select id="estadoGestionCambio" required>
                                    <option value="SOLICITADO">Solicitado</option>
                                    <option value="EN EVALUACION">En evaluación</option>
                                    <option value="APROBADO">Aprobado</option>
                                    <option value="EN IMPLEMENTACION">En implementación</option>
                                    <option value="VALIDADO">Validado</option>
                                    <option value="CERRADO">Cerrado</option>
                                    <option value="RECHAZADO">Rechazado</option>
                                </select>
                            </div>

                            <div class="form-group full-column">
                                <label for="resultadoCambio">Resultado / evidencia de implementación</label>
                                <textarea id="resultadoCambio" rows="4" maxlength="1800" style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>

                            <div class="form-group full-column">
                                <label for="comentarioCambio">Comentario para historial</label>
                                <textarea id="comentarioCambio" rows="3" maxlength="1500" style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                            </div>
                        </div>

                        <div id="historialCambio" style="margin-top:18px;"></div>

                        <div id="gestionarCambioMessage" class="module-message hidden"></div>

                        <div class="modal-actions">
                            <button id="btnCancelarGestionCambio" type="button" class="btn-light">Cancelar</button>
                            <button type="submit" class="btn-primary">Guardar gestión</button>
                        </div>
                    </form>
                </div>
            </div>
            `
        );
    }


    crearEstructura();

    const section = $c('cambiosSection');
    const nav = $c('navCambios');
    const tbody = $c('cambiosTableBody');
    let cambiosActuales = [];


    function mostrarMensaje(id, mensaje, tipo = 'error') {
        const el = $c(id);
        if (!el) return;
        el.textContent = mensaje;
        el.className = `module-message message-${tipo}`;
    }

    function limpiarMensaje(id) {
        $c(id)?.classList.add('hidden');
    }


    function actualizarEstadisticas() {
        const total = cambiosActuales.length;
        const proceso = cambiosActuales.filter(
            c => ['EN EVALUACION', 'APROBADO', 'EN IMPLEMENTACION', 'VALIDADO'].includes(c.estado)
        ).length;
        const cerrados = cambiosActuales.filter(
            c => c.estado === 'CERRADO'
        ).length;

        $c('chgStatTotal').textContent = total;
        $c('chgStatProceso').textContent = proceso;
        $c('chgStatCerrados').textContent = cerrados;
        $c('totalCambiosTabla').textContent = total;
    }


    function renderizar() {

        actualizarEstadisticas();

        if (!cambiosActuales.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="table-empty">
                        No se encontraron cambios.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = cambiosActuales.map(c => `
            <tr>
                <td><strong>${escapar(c.codigo)}</strong></td>
                <td>${escapar(fecha(c.fecha_registro))}</td>
                <td>${escapar(c.titulo)}</td>
                <td>${escapar(etiqueta(c.categoria))}</td>
                <td>${escapar(etiqueta(c.tipo_cambio))}</td>
                <td>${escapar(etiqueta(c.impacto))}</td>
                <td>${escapar(etiqueta(c.riesgo))}</td>
                <td>${escapar(c.responsable || 'Sin asignar')}</td>
                <td><span class="badge badge-active">${escapar(etiqueta(c.estado))}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="btn-table" data-gestionar-cambio="${c.id_cambio}">Gestionar</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }


    async function cargarCambios() {

        try {
            limpiarMensaje('cambiosMessage');

            const params = new URLSearchParams();
            const buscar = $c('buscarCambio').value.trim();
            const categoria = $c('filtroCategoriaCambio').value;
            const estado = $c('filtroEstadoCambio').value;

            if (buscar) params.set('buscar', buscar);
            if (categoria) params.set('categoria', categoria);
            if (estado) params.set('estado', estado);

            const respuesta = await apiFetch(
                `/cambios${params.toString() ? `?${params}` : ''}`
            );

            cambiosActuales = respuesta.cambios || [];
            renderizar();

        } catch (error) {
            mostrarMensaje(
                'cambiosMessage',
                error.message || 'No se pudieron cargar los cambios'
            );
        }
    }


    function abrirNuevo() {
        $c('cambioForm').reset();
        $c('categoriaCambio').value = 'APLICACION';
        $c('tipoCambio').value = 'NORMAL';
        $c('impactoCambio').value = 'MEDIO';
        $c('riesgoCambio').value = 'MEDIO';
        limpiarMensaje('cambioFormMessage');
        $c('cambioModal').classList.remove('hidden');
    }

    function cerrarNuevo() {
        $c('cambioModal').classList.add('hidden');
    }


    async function cargarResponsables() {
        const respuesta = await apiFetch('/usuarios');
        const select = $c('responsableCambio');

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


    function renderHistorial(historial) {
        const contenedor = $c('historialCambio');

        if (!historial?.length) {
            contenedor.innerHTML = '<small>Sin historial registrado.</small>';
            return;
        }

        contenedor.innerHTML = `
            <div style="margin-bottom:8px;"><strong>Historial del cambio</strong></div>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Usuario</th>
                            <th>Estado anterior</th>
                            <th>Estado nuevo</th>
                            <th>Comentario</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${historial.map(h => `
                            <tr>
                                <td>${escapar(fecha(h.fecha))}</td>
                                <td>${escapar(h.usuario)}</td>
                                <td>${escapar(etiqueta(h.estado_anterior || '-'))}</td>
                                <td>${escapar(etiqueta(h.estado_nuevo))}</td>
                                <td>${escapar(h.comentario || '-')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }


    async function gestionar(id) {

        try {
            limpiarMensaje('gestionarCambioMessage');

            const respuesta = await apiFetch(`/cambios/${id}`);
            const c = respuesta.cambio;

            await cargarResponsables();

            $c('gestionarCambioId').value = c.id_cambio;
            $c('gestionarCambioTitulo').textContent = `Gestionar ${c.codigo}`;
            $c('responsableCambio').value = c.id_responsable || '';
            $c('estadoGestionCambio').value = c.estado;
            $c('resultadoCambio').value = c.resultado || '';
            $c('comentarioCambio').value = '';

            $c('gestionarCambioResumen').innerHTML = `
                <strong>${escapar(c.titulo)}</strong><br>
                <span>${escapar(etiqueta(c.categoria))} · ${escapar(etiqueta(c.tipo_cambio))} · Impacto ${escapar(etiqueta(c.impacto))} · Riesgo ${escapar(etiqueta(c.riesgo))}</span><br><br>
                <strong>Descripción:</strong> ${escapar(c.descripcion)}<br><br>
                <strong>Justificación:</strong> ${escapar(c.justificacion)}<br><br>
                <strong>Componentes:</strong> ${escapar(c.componentes || '-')}<br><br>
                <strong>Plan de pruebas:</strong> ${escapar(c.plan_pruebas)}<br><br>
                <strong>Plan de reversión:</strong> ${escapar(c.plan_reversion)}<br><br>
                <strong>Plan de contingencia:</strong> ${escapar(c.plan_contingencia)}<br><br>
                <small>Solicitante: ${escapar(c.solicitante)} · Registrado: ${escapar(fecha(c.fecha_registro))}</small>
            `;

            renderHistorial(respuesta.historial || []);

            $c('gestionarCambioModal').classList.remove('hidden');

        } catch (error) {
            mostrarMensaje(
                'cambiosMessage',
                error.message || 'No se pudo abrir el cambio'
            );
        }
    }


    nav?.addEventListener('click', () => {
        section.classList.remove('hidden');
        const titulo = $c('pageTitle');
        if (titulo) titulo.textContent = 'Control de Cambios';
        cargarCambios();
    });

    document.querySelectorAll('.nav-item').forEach(boton => {
        if (boton.dataset.section !== 'cambios') {
            boton.addEventListener('click', () => {
                section.classList.add('hidden');
            });
        }
    });

    $c('btnNuevoCambio')?.addEventListener('click', abrirNuevo);
    $c('btnCerrarCambioModal')?.addEventListener('click', cerrarNuevo);
    $c('btnCancelarCambio')?.addEventListener('click', cerrarNuevo);

    $c('btnBuscarCambio')?.addEventListener('click', cargarCambios);
    $c('btnRecargarCambios')?.addEventListener('click', cargarCambios);
    $c('filtroCategoriaCambio')?.addEventListener('change', cargarCambios);
    $c('filtroEstadoCambio')?.addEventListener('change', cargarCambios);

    $c('buscarCambio')?.addEventListener('keydown', event => {
        if (event.key === 'Enter') cargarCambios();
    });

    $c('cambioForm')?.addEventListener('submit', async event => {
        event.preventDefault();

        try {
            limpiarMensaje('cambioFormMessage');

            await apiFetch('/cambios', {
                method: 'POST',
                body: JSON.stringify({
                    titulo: $c('tituloCambio').value.trim(),
                    categoria: $c('categoriaCambio').value,
                    tipo_cambio: $c('tipoCambio').value,
                    impacto: $c('impactoCambio').value,
                    riesgo: $c('riesgoCambio').value,
                    descripcion: $c('descripcionCambio').value.trim(),
                    justificacion: $c('justificacionCambio').value.trim(),
                    componentes: $c('componentesCambio').value.trim(),
                    plan_pruebas: $c('planPruebasCambio').value.trim(),
                    plan_reversion: $c('planReversionCambio').value.trim(),
                    plan_contingencia: $c('planContingenciaCambio').value.trim()
                })
            });

            cerrarNuevo();
            mostrarMensaje(
                'cambiosMessage',
                'Cambio registrado correctamente',
                'success'
            );
            cargarCambios();

        } catch (error) {
            mostrarMensaje(
                'cambioFormMessage',
                error.message || 'No se pudo registrar el cambio'
            );
        }
    });

    tbody?.addEventListener('click', event => {
        const id = event.target.dataset.gestionarCambio;
        if (id) gestionar(id);
    });

    const cerrarGestion = () =>
        $c('gestionarCambioModal').classList.add('hidden');

    $c('btnCerrarGestionCambio')?.addEventListener('click', cerrarGestion);
    $c('btnCancelarGestionCambio')?.addEventListener('click', cerrarGestion);

    $c('gestionarCambioForm')?.addEventListener('submit', async event => {
        event.preventDefault();

        try {
            limpiarMensaje('gestionarCambioMessage');

            const id = $c('gestionarCambioId').value;

            await apiFetch(`/cambios/${id}/gestionar`, {
                method: 'PATCH',
                body: JSON.stringify({
                    id_responsable: $c('responsableCambio').value || null,
                    estado: $c('estadoGestionCambio').value,
                    resultado: $c('resultadoCambio').value.trim(),
                    comentario: $c('comentarioCambio').value.trim()
                })
            });

            cerrarGestion();
            mostrarMensaje(
                'cambiosMessage',
                'Cambio actualizado correctamente',
                'success'
            );
            cargarCambios();

        } catch (error) {
            mostrarMensaje(
                'gestionarCambioMessage',
                error.message || 'No se pudo actualizar el cambio'
            );
        }
    });

})();

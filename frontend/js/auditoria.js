/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - AUDITORÍA Y BITÁCORA
   ========================================================= */

(() => {

    const $a = id =>
        document.getElementById(id);


    function escapar(valor) {

        return String(valor ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');

    }


    function fechaHora(valor) {

        if (!valor) return '-';

        const fecha = new Date(valor);

        if (Number.isNaN(fecha.getTime())) {
            return '-';
        }

        return fecha.toLocaleString('es-PE');

    }


    function crearEstructura() {

        if ($a('auditoriaSection')) return;

        const referencia =
            $a('moduleSection');

        referencia.insertAdjacentHTML(
            'beforebegin',
            `
            <section id="auditoriaSection" class="page-section hidden">

                <div class="module-header">
                    <div>
                        <span class="section-label">SEGURIDAD Y TRAZABILIDAD</span>
                        <h1>Auditoría y Bitácora</h1>
                        <p>Registro automático de accesos y operaciones críticas realizadas en el sistema.</p>
                    </div>

                    <button id="btnActualizarAuditoria" class="btn-primary">
                        Actualizar
                    </button>
                </div>

                <div id="auditoriaMessage" class="module-message hidden"></div>

                <div class="stats" style="margin-bottom:20px;">
                    <article class="stat-card">
                        <div class="stat-icon">🧾</div>
                        <div>
                            <span>Acciones hoy</span>
                            <strong id="auditTotalHoy">0</strong>
                            <small>Eventos registrados</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">👤</div>
                        <div>
                            <span>Usuarios hoy</span>
                            <strong id="auditUsuariosHoy">0</strong>
                            <small>Usuarios con actividad</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">✅</div>
                        <div>
                            <span>Operaciones correctas</span>
                            <strong id="auditExitosHoy">0</strong>
                            <small>HTTP 2xx / 3xx</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">⚠️</div>
                        <div>
                            <span>Eventos con error</span>
                            <strong id="auditErroresHoy">0</strong>
                            <small>HTTP 4xx / 5xx</small>
                        </div>
                    </article>
                </div>

                <div class="module-card" style="margin-bottom:20px;">
                    <div class="module-header" style="margin-bottom:12px;">
                        <div>
                            <span class="section-label">FILTROS</span>
                            <h2 style="margin:4px 0 0;">Consultar actividad</h2>
                        </div>
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label for="auditDesde">Desde</label>
                            <input id="auditDesde" type="date">
                        </div>

                        <div class="form-group">
                            <label for="auditHasta">Hasta</label>
                            <input id="auditHasta" type="date">
                        </div>

                        <div class="form-group">
                            <label for="auditModulo">Módulo</label>
                            <select id="auditModulo">
                                <option value="">Todos</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="auditAccion">Acción</label>
                            <select id="auditAccion">
                                <option value="">Todas</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="auditUsuario">Usuario</label>
                            <input id="auditUsuario" type="text" placeholder="Buscar usuario...">
                        </div>

                        <div class="form-group">
                            <label for="auditEstado">Resultado</label>
                            <select id="auditEstado">
                                <option value="">Todos</option>
                                <option value="EXITO">Correcto</option>
                                <option value="ERROR">Error / rechazado</option>
                            </select>
                        </div>
                    </div>

                    <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px;">
                        <button id="btnLimpiarAuditoria" class="btn-light">Limpiar filtros</button>
                        <button id="btnFiltrarAuditoria" class="btn-secondary">Aplicar filtros</button>
                    </div>
                </div>

                <div class="module-card">
                    <div class="module-header" style="margin-bottom:10px;">
                        <div>
                            <span class="section-label">TRAZABILIDAD</span>
                            <h2 style="margin:4px 0 0;">Actividad registrada</h2>
                        </div>
                        <div>
                            Total mostrado: <strong id="auditCantidad">0</strong>
                        </div>
                    </div>

                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Usuario</th>
                                    <th>Rol</th>
                                    <th>Módulo</th>
                                    <th>Acción</th>
                                    <th>Ruta</th>
                                    <th>HTTP</th>
                                    <th>IP</th>
                                </tr>
                            </thead>
                            <tbody id="auditoriaTableBody">
                                <tr>
                                    <td colspan="8" class="table-empty">Sin actividad registrada.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

            </section>
            `
        );

    }


    crearEstructura();

    const section =
        $a('auditoriaSection');

    const nav =
        $a('navAuditoria');


    function mostrarMensaje(
        mensaje,
        tipo = 'error'
    ) {

        const contenedor =
            $a('auditoriaMessage');

        if (!contenedor) return;

        contenedor.textContent =
            mensaje;

        contenedor.className =
            `module-message message-${tipo}`;

    }


    function limpiarMensaje() {

        const contenedor =
            $a('auditoriaMessage');

        if (!contenedor) return;

        contenedor.textContent = '';
        contenedor.className =
            'module-message hidden';

    }


    function queryActual() {

        const params =
            new URLSearchParams();

        const campos = {
            desde: $a('auditDesde')?.value,
            hasta: $a('auditHasta')?.value,
            modulo: $a('auditModulo')?.value,
            accion: $a('auditAccion')?.value,
            usuario: $a('auditUsuario')?.value.trim(),
            estado: $a('auditEstado')?.value
        };

        Object.entries(campos)
            .forEach(
                ([clave, valor]) => {
                    if (valor) {
                        params.set(clave, valor);
                    }
                }
            );

        params.set('limite', '300');

        return params.toString();

    }


    function llenarCatalogos(catalogos = []) {

        const modulos =
            [...new Set(
                catalogos
                    .map(item => item.modulo)
                    .filter(Boolean)
            )]
                .sort();

        const acciones =
            [...new Set(
                catalogos
                    .map(item => item.accion)
                    .filter(Boolean)
            )]
                .sort();

        const moduloActual =
            $a('auditModulo').value;

        const accionActual =
            $a('auditAccion').value;

        $a('auditModulo').innerHTML =
            '<option value="">Todos</option>' +
            modulos
                .map(
                    valor =>
                        `<option value="${escapar(valor)}">${escapar(valor)}</option>`
                )
                .join('');

        $a('auditAccion').innerHTML =
            '<option value="">Todas</option>' +
            acciones
                .map(
                    valor =>
                        `<option value="${escapar(valor)}">${escapar(valor)}</option>`
                )
                .join('');

        $a('auditModulo').value =
            moduloActual;

        $a('auditAccion').value =
            accionActual;

    }


    function renderizar(data) {

        const resumen =
            data.resumen || {};

        $a('auditTotalHoy').textContent =
            Number(resumen.total_hoy || 0);

        $a('auditUsuariosHoy').textContent =
            Number(resumen.usuarios_hoy || 0);

        $a('auditExitosHoy').textContent =
            Number(resumen.exitos_hoy || 0);

        $a('auditErroresHoy').textContent =
            Number(resumen.errores_hoy || 0);

        $a('auditCantidad').textContent =
            Number(data.cantidad || 0);

        llenarCatalogos(
            data.catalogos || []
        );

        const registros =
            Array.isArray(data.auditoria)
                ? data.auditoria
                : [];

        if (!registros.length) {

            $a('auditoriaTableBody').innerHTML =
                `
                <tr>
                    <td colspan="8" class="table-empty">
                        No se encontraron eventos para los filtros seleccionados.
                    </td>
                </tr>
                `;

            return;

        }

        $a('auditoriaTableBody').innerHTML =
            registros
                .map(
                    item => {

                        const codigo =
                            Number(item.codigo_http || 0);

                        const correcto =
                            codigo >= 200 && codigo < 400;

                        return `
                        <tr title="${escapar(item.detalle || '')}">
                            <td>${escapar(fechaHora(item.fecha))}</td>
                            <td>${escapar(item.usuario || 'ANÓNIMO')}</td>
                            <td>${escapar(item.rol || '-')}</td>
                            <td>${escapar(item.modulo || '-')}</td>
                            <td><strong>${escapar(item.accion || '-')}</strong></td>
                            <td>${escapar(item.metodo || '')} ${escapar(item.ruta || '')}</td>
                            <td>
                                <span class="badge ${correcto ? 'badge-active' : 'badge-inactive'}">
                                    ${escapar(codigo || '-')}
                                </span>
                            </td>
                            <td>${escapar(item.ip || '-')}</td>
                        </tr>
                        `;

                    }
                )
                .join('');

    }


    async function cargarAuditoria() {

        try {

            limpiarMensaje();

            const query =
                queryActual();

            const data =
                await apiFetch(
                    `/auditoria?${query}`
                );

            renderizar(data);

        } catch (error) {

            mostrarMensaje(
                error.message ||
                'No se pudo cargar la bitácora.'
            );

        }

    }


    function limpiarFiltros() {

        [
            'auditDesde',
            'auditHasta',
            'auditUsuario'
        ].forEach(
            id => {
                const elemento = $a(id);
                if (elemento) elemento.value = '';
            }
        );

        $a('auditModulo').value = '';
        $a('auditAccion').value = '';
        $a('auditEstado').value = '';

        cargarAuditoria();

    }


    nav?.addEventListener(
        'click',
        () => {

            section.classList.remove(
                'hidden'
            );

            const titulo =
                $a('pageTitle');

            if (titulo) {
                titulo.textContent =
                    'Auditoría y Bitácora';
            }

            cargarAuditoria();

        }
    );


    document
        .querySelectorAll('.nav-item')
        .forEach(
            boton => {

                if (
                    boton.dataset.section !==
                    'auditoria'
                ) {

                    boton.addEventListener(
                        'click',
                        () => {
                            section.classList.add(
                                'hidden'
                            );
                        }
                    );

                }

            }
        );


    $a('btnActualizarAuditoria')
        ?.addEventListener(
            'click',
            cargarAuditoria
        );

    $a('btnFiltrarAuditoria')
        ?.addEventListener(
            'click',
            cargarAuditoria
        );

    $a('btnLimpiarAuditoria')
        ?.addEventListener(
            'click',
            limpiarFiltros
        );

    $a('auditEstado')
        ?.addEventListener(
            'change',
            cargarAuditoria
        );

})();

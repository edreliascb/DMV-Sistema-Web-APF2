/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - GESTIÓN DE CAPACIDAD Y RENDIMIENTO
   ========================================================= */

(() => {

    const $m = id =>
        document.getElementById(id);

    const numero = (valor, decimales = 2) => {
        const n = Number(valor || 0);
        return Number.isFinite(n)
            ? n.toFixed(decimales)
            : '0.00';
    };

    const fecha = valor => {
        if (!valor) return '-';
        const d = new Date(valor);
        if (Number.isNaN(d.getTime())) return '-';
        return d.toLocaleString('es-PE');
    };

    const badgeEstado = estado => {
        const texto = String(estado || 'NORMAL').toUpperCase();
        const clase = texto === 'NORMAL'
            ? 'badge-active'
            : 'badge-inactive';

        return `<span class="badge ${clase}">${texto}</span>`;
    };


    function crearEstructura() {
        if ($m('capacidadSection')) return;

        const referencia = $m('moduleSection');

        referencia.insertAdjacentHTML(
            'beforebegin',
            `
            <section id="capacidadSection" class="page-section hidden">

                <div class="module-header">
                    <div>
                        <span class="section-label">GESTIÓN DEL SERVICIO</span>
                        <h1>Capacidad y Rendimiento</h1>
                        <p>Monitoreo de respuesta de la API, recursos del servidor, base de datos y disponibilidad operativa.</p>
                    </div>

                    <div style="display:flex;gap:10px;flex-wrap:wrap;">
                        <button id="btnGuardarCapacidad" class="btn-secondary">Guardar evidencia</button>
                        <button id="btnActualizarCapacidad" class="btn-primary">Actualizar métricas</button>
                    </div>
                </div>

                <div id="capacidadMessage" class="module-message hidden"></div>

                <div class="stats" style="margin-bottom:20px;">
                    <article class="stat-card">
                        <div class="stat-icon">⚡</div>
                        <div>
                            <span>Respuesta API</span>
                            <strong id="capApiPromedio">0 ms</strong>
                            <small>Objetivo &lt; 2000 ms</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">🧠</div>
                        <div>
                            <span>CPU proceso</span>
                            <strong id="capCpu">0 %</strong>
                            <small>Umbral &lt; 80 %</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">💾</div>
                        <div>
                            <span>RAM sistema</span>
                            <strong id="capRam">0 %</strong>
                            <small>Umbral &lt; 80 %</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">🟢</div>
                        <div>
                            <span>Disponibilidad API</span>
                            <strong id="capDisponibilidad">100 %</strong>
                            <small>Objetivo ≥ 99 %</small>
                        </div>
                    </article>
                </div>

                <div class="module-card" style="margin-bottom:20px;">
                    <div class="module-header" style="margin-bottom:10px;">
                        <div>
                            <span class="section-label">ESTADO ACTUAL</span>
                            <h2 style="margin:4px 0 0;">Indicadores del servicio</h2>
                        </div>
                        <div id="capEstadoGeneral"></div>
                    </div>

                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Indicador</th>
                                    <th>Valor actual</th>
                                    <th>Objetivo / Umbral</th>
                                    <th>Evaluación</th>
                                </tr>
                            </thead>
                            <tbody id="capIndicadoresBody"></tbody>
                        </table>
                    </div>

                    <div id="capDetalleSistema" style="margin-top:16px;padding:14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;"></div>
                </div>

                <div class="module-card">
                    <div class="module-header" style="margin-bottom:10px;">
                        <div>
                            <span class="section-label">EVIDENCIAS</span>
                            <h2 style="margin:4px 0 0;">Historial de capacidad</h2>
                            <p>Snapshots guardados para documentar el comportamiento de la versión final.</p>
                        </div>
                        <button id="btnRecargarHistorialCapacidad" class="btn-light">Actualizar historial</button>
                    </div>

                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>CPU</th>
                                    <th>RAM</th>
                                    <th>API prom.</th>
                                    <th>API máx.</th>
                                    <th>BD</th>
                                    <th>Tamaño BD</th>
                                    <th>Disponibilidad</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>
                            <tbody id="capHistorialBody">
                                <tr><td colspan="9" class="table-empty">Sin evidencias registradas.</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
            `
        );
    }


    crearEstructura();

    const section = $m('capacidadSection');
    const nav = $m('navCapacidad');


    function mostrarMensaje(mensaje, tipo = 'error') {
        const contenedor = $m('capacidadMessage');
        if (!contenedor) return;

        contenedor.textContent = mensaje;
        contenedor.className = `module-message message-${tipo}`;
    }


    function limpiarMensaje() {
        const contenedor = $m('capacidadMessage');
        if (!contenedor) return;
        contenedor.className = 'module-message hidden';
        contenedor.textContent = '';
    }


    function cumple(valor, tipo, umbral) {
        return tipo === 'min'
            ? Number(valor) >= Number(umbral)
            : Number(valor) <= Number(umbral);
    }


    function renderResumen(r) {
        const a = r.api || {};
        const s = r.sistema || {};
        const b = r.base_datos || {};
        const u = r.umbrales || {};
        const evaluacion = r.evaluacion || {};

        $m('capApiPromedio').textContent = `${numero(a.respuesta_promedio_ms)} ms`;
        $m('capCpu').textContent = `${numero(s.cpu_proceso_pct)} %`;
        $m('capRam').textContent = `${numero(s.ram_sistema_pct)} %`;
        $m('capDisponibilidad').textContent = `${numero(a.disponibilidad_pct)} %`;
        $m('capEstadoGeneral').innerHTML = badgeEstado(evaluacion.estado);

        const filas = [
            ['Tiempo promedio API', a.respuesta_promedio_ms, `${u.respuesta_api_ms} ms máx.`, cumple(a.respuesta_promedio_ms, 'max', u.respuesta_api_ms), 'ms'],
            ['CPU del proceso Node.js', s.cpu_proceso_pct, `${u.cpu_pct} % máx.`, cumple(s.cpu_proceso_pct, 'max', u.cpu_pct), '%'],
            ['RAM utilizada por el sistema', s.ram_sistema_pct, `${u.ram_sistema_pct} % máx.`, cumple(s.ram_sistema_pct, 'max', u.ram_sistema_pct), '%'],
            ['Latencia SQL Server', b.latencia_bd_ms, `${u.latencia_bd_ms} ms máx.`, cumple(b.latencia_bd_ms, 'max', u.latencia_bd_ms), 'ms'],
            ['Disponibilidad operativa API', a.disponibilidad_pct, `${u.disponibilidad_pct} % mín.`, cumple(a.disponibilidad_pct, 'min', u.disponibilidad_pct), '%']
        ];

        $m('capIndicadoresBody').innerHTML = filas.map(f => `
            <tr>
                <td>${f[0]}</td>
                <td><strong>${numero(f[1])} ${f[4]}</strong></td>
                <td>${f[2]}</td>
                <td>${f[3]
                    ? '<span class="badge badge-active">CUMPLE</span>'
                    : '<span class="badge badge-inactive">REVISAR</span>'}</td>
            </tr>
        `).join('');

        const incumplimientos = Array.isArray(evaluacion.incumplimientos)
            ? evaluacion.incumplimientos
            : [];

        $m('capDetalleSistema').innerHTML = `
            <strong>Servidor:</strong> ${s.plataforma || '-'} · Node ${s.node || '-'} · ${s.nucleos_cpu || 0} núcleo(s)<br>
            <strong>RAM proceso:</strong> ${numero(s.ram_proceso_mb)} MB ·
            <strong>RAM total:</strong> ${numero(s.ram_sistema_total_gb)} GB ·
            <strong>RAM libre:</strong> ${numero(s.ram_sistema_libre_gb)} GB<br>
            <strong>Base de datos:</strong> ${numero(b.tamano_bd_mb)} MB ·
            <strong>Solicitudes monitoreadas:</strong> ${a.total_solicitudes || 0} ·
            <strong>Errores 4xx:</strong> ${a.errores_4xx || 0} ·
            <strong>Errores 5xx:</strong> ${a.errores_5xx || 0}<br>
            <strong>Incumplimientos:</strong> ${incumplimientos.length ? incumplimientos.join(', ') : 'Ninguno'}
        `;
    }


    async function cargarResumen() {
        try {
            limpiarMensaje();
            const respuesta = await apiFetch('/capacidad/resumen');
            renderResumen(respuesta);
        } catch (error) {
            mostrarMensaje(error.message || 'No se pudieron obtener las métricas');
        }
    }


    async function cargarHistorial() {
        try {
            const respuesta = await apiFetch('/capacidad/historial?limite=20');
            const historial = respuesta.historial || [];

            if (!historial.length) {
                $m('capHistorialBody').innerHTML = `
                    <tr><td colspan="9" class="table-empty">Sin evidencias registradas.</td></tr>
                `;
                return;
            }

            $m('capHistorialBody').innerHTML = historial.map(x => `
                <tr>
                    <td>${fecha(x.fecha_registro)}</td>
                    <td>${numero(x.cpu_proceso_pct)} %</td>
                    <td>${numero(x.ram_sistema_pct)} %</td>
                    <td>${numero(x.respuesta_promedio_ms)} ms</td>
                    <td>${numero(x.respuesta_max_ms)} ms</td>
                    <td>${numero(x.latencia_bd_ms)} ms</td>
                    <td>${numero(x.tamano_bd_mb)} MB</td>
                    <td>${numero(x.disponibilidad_pct)} %</td>
                    <td>${badgeEstado(x.estado)}</td>
                </tr>
            `).join('');

        } catch (error) {
            mostrarMensaje(error.message || 'No se pudo consultar el historial');
        }
    }


    async function guardarEvidencia() {
        try {
            limpiarMensaje();

            await apiFetch('/capacidad/snapshot', {
                method: 'POST',
                body: JSON.stringify({})
            });

            mostrarMensaje(
                'Evidencia de capacidad registrada correctamente.',
                'success'
            );

            await Promise.all([
                cargarResumen(),
                cargarHistorial()
            ]);

        } catch (error) {
            mostrarMensaje(error.message || 'No se pudo guardar la evidencia');
        }
    }


    nav?.addEventListener('click', () => {
        section.classList.remove('hidden');
        const titulo = $m('pageTitle');
        if (titulo) titulo.textContent = 'Capacidad y Rendimiento';

        cargarResumen();
        cargarHistorial();
    });


    document.querySelectorAll('.nav-item').forEach(boton => {
        if (boton.dataset.section !== 'capacidad') {
            boton.addEventListener('click', () => {
                section.classList.add('hidden');
            });
        }
    });


    $m('btnActualizarCapacidad')?.addEventListener(
        'click',
        cargarResumen
    );

    $m('btnRecargarHistorialCapacidad')?.addEventListener(
        'click',
        cargarHistorial
    );

    $m('btnGuardarCapacidad')?.addEventListener(
        'click',
        guardarEvidencia
    );

})();

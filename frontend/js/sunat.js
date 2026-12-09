/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - COMPROBANTES ELECTRÓNICOS / SUNAT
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

    const moneda = valor =>
        Number(valor || 0)
            .toLocaleString(
                'es-PE',
                {
                    style: 'currency',
                    currency: 'PEN'
                }
            );

    const fecha = valor => {
        if (!valor) return '-';
        const d = new Date(valor);
        return Number.isNaN(d.getTime())
            ? escapar(valor)
            : d.toLocaleString('es-PE');
    };

    const etiqueta = valor =>
        String(valor || '-')
            .replaceAll('_', ' ');


    function usuarioActualSUNAT() {
        try {
            return JSON.parse(
                localStorage.getItem('dmv_usuario') || 'null'
            );
        } catch {
            return null;
        }
    }


    function puedeEmitir() {
        const rol = String(
            usuarioActualSUNAT()?.rol || ''
        ).toUpperCase();

        return [
            'ADMINISTRADOR',
            'VENTAS'
        ].includes(rol);
    }


    function crearEstructura() {

        if ($s('comprobantesSection')) {
            return;
        }

        const referencia =
            $s('moduleSection');

        referencia.insertAdjacentHTML(
            'beforebegin',
            `
            <section
                id="comprobantesSection"
                class="page-section hidden"
            >

                <div class="module-header">
                    <div>
                        <span class="section-label">
                            FACTURACIÓN ELECTRÓNICA
                        </span>
                        <h1>Facturación electrónica SUNAT</h1>
                        <p>
                            Administración del emisor y gestión de comprobantes electrónicos.
                        </p>
                    </div>

                </div>


                <style>
                    #dmvSunatTabs{display:flex;flex-wrap:wrap;gap:8px;padding:6px;background:#eaf0f6;border:1px solid #dce6ef;border-radius:13px;margin:0 0 22px}
                    #dmvSunatTabs button{border:0;border-radius:9px;padding:13px 19px;background:transparent;color:#52677e;font:inherit;font-weight:700;cursor:pointer;text-align:left;flex:1;min-width:200px}
                    #dmvSunatTabs button[aria-selected="true"]{background:#fff;color:#154d79;box-shadow:0 1px 5px #183b6020}
                    #dmvSunatTabs button:focus-visible{outline:2px solid #427eae;outline-offset:2px}
                    #dmvSunatTabs [hidden],#dmvSunatDocumentos[hidden],#dmvSunatConfiguracion[hidden]{display:none!important}
                    #dmvSunatDocumentos .dmv-doc-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}
                    #dmvSunatDocumentos .dmv-doc-heading h2{margin:0 0 5px;color:#15344f;font-size:20px}
                    #dmvSunatDocumentos .dmv-doc-heading p{margin:0;color:#627489;font-size:13px}
                </style>
                <div id="dmvSunatTabs" role="tablist" aria-label="Facturación electrónica">
                    <button type="button" id="dmvTabComprobantes" role="tab" aria-controls="dmvSunatDocumentos" aria-selected="true">Comprobantes SUNAT</button>
                    <button type="button" id="dmvTabConfiguracion" role="tab" aria-controls="dmvSunatConfiguracion" aria-selected="false" tabindex="-1" hidden>Configuración de facturación electrónica</button>
                </div>
                <div id="dmvSunatConfiguracion" role="tabpanel" aria-labelledby="dmvTabConfiguracion" hidden></div>
                <div id="dmvSunatDocumentos" role="tabpanel" aria-labelledby="dmvTabComprobantes">
                    <div class="dmv-doc-heading"><div><h2>Comprobantes SUNAT</h2><p>Emisión, seguimiento y descarga de documentos electrónicos.</p></div><button
                        id="btnEmitirComprobante" disabled title="Emisión tributaria bloqueada"
                        class="btn-primary"
                    >
                        + Emitir comprobante
                    </button></div>
                <div
                    id="sunatModoBanner"
                    class="module-message success"
                    style="margin-bottom:20px;"
                >
                    Producción pendiente de habilitación. Emisión bloqueada.
                </div>


                <div class="stats" style="margin-bottom:20px;">
                    <article class="stat-card">
                        <div class="stat-icon">🧾</div>
                        <div>
                            <span>Total</span>
                            <strong id="sunatStatTotal">0</strong>
                            <small>Comprobantes</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">⏳</div>
                        <div>
                            <span>Pendientes</span>
                            <strong id="sunatStatPendiente">0</strong>
                            <small>Por enviar</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">✅</div>
                        <div>
                            <span>Aceptados</span>
                            <strong id="sunatStatAceptado">0</strong>
                            <small>Confirmados por SUNAT</small>
                        </div>
                    </article>

                    <article class="stat-card">
                        <div class="stat-icon">⚠️</div>
                        <div>
                            <span>Observados</span>
                            <strong id="sunatStatError">0</strong>
                            <small>Rechazados o error</small>
                        </div>
                    </article>
                </div>


                <div class="module-card">

                    <div class="table-toolbar">

                        <div
                            class="search-wrapper"
                            style="display:flex;gap:10px;flex-wrap:wrap;"
                        >
                            <input
                                id="buscarComprobante"
                                type="text"
                                placeholder="Buscar número, venta, cliente o documento..."
                            >

                            <select id="filtroEstadoComprobante">
                                <option value="">Todos los estados</option>
                                <option value="PENDIENTE">Pendiente</option>
                                <option value="ACEPTADO">Aceptado</option>
                                <option value="RECHAZADO">Rechazado</option>
                                <option value="ERROR">Error</option>
                            </select>

                            <button
                                id="btnBuscarComprobante"
                                class="btn-secondary"
                            >
                                Buscar
                            </button>
                        </div>

                        <button
                            id="btnRecargarComprobantes"
                            class="btn-light"
                        >
                            Actualizar
                        </button>
                    </div>

                    <div
                        id="comprobantesMessage"
                        class="module-message hidden"
                    ></div>

                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Comprobante</th>
                                    <th>Venta</th>
                                    <th>Fecha</th>
                                    <th>Cliente</th>
                                    <th>Documento</th>
                                    <th>Total</th>
                                    <th>Modo</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="comprobantesTableBody">
                                <tr>
                                    <td colspan="9" class="table-empty">
                                        Cargando comprobantes...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div class="table-footer">
                        Total:
                        <strong id="totalComprobantesTabla">0</strong>
                        comprobante(s)
                    </div>
                </div>
                </div>
            </section>


            <div
                id="emitirComprobanteModal"
                class="modal-overlay hidden"
            >
                <div
                    class="modal-card"
                    style="max-width:650px;"
                >
                    <div class="modal-header">
                        <div>
                            <span class="section-label">
                                SUNAT / CPE
                            </span>
                            <h2>Emitir comprobante</h2>
                        </div>

                        <button
                            id="btnCerrarEmitirComprobante"
                            type="button"
                            class="modal-close"
                        >×</button>
                    </div>

                    <form id="emitirComprobanteForm">

                        <div class="form-group">
                            <label for="ventaComprobante">
                                Venta completada sin comprobante
                            </label>
                            <select id="ventaComprobante" required>
                                <option value="">
                                    Seleccione una venta...
                                </option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="tipoComprobante">
                                Tipo de comprobante
                            </label>
                            <select id="tipoComprobante" required>
                                <option value="BOLETA">Boleta electrónica</option>
                                <option value="FACTURA">Factura electrónica</option>
                            </select>
                        </div>

                        <div
                            id="infoEmisionComprobante"
                            class="module-message success"
                        >
                            Para factura, el cliente debe estar registrado con RUC de 11 dígitos.
                        </div>

                        <div
                            id="emitirComprobanteMessage"
                            class="module-message hidden"
                        ></div>

                        <div class="modal-actions">
                            <button
                                id="btnCancelarEmitirComprobante"
                                type="button"
                                class="btn-light"
                            >
                                Cancelar
                            </button>

                            <button
                                id="btnConfirmarEmitirComprobante"
                                type="submit"
                                class="btn-primary"
                            >
                                Generar comprobante
                            </button>
                        </div>
                    </form>
                </div>
            </div>


            <div
                id="detalleComprobanteModal"
                class="modal-overlay hidden"
            >
                <div
                    class="modal-card"
                    style="max-width:850px;"
                >
                    <div class="modal-header">
                        <div>
                            <span class="section-label">
                                COMPROBANTE ELECTRÓNICO
                            </span>
                            <h2 id="detalleComprobanteTitulo">
                                Comprobante
                            </h2>
                        </div>

                        <button
                            id="btnCerrarDetalleComprobante"
                            type="button"
                            class="modal-close"
                        >×</button>
                    </div>

                    <div id="detalleComprobanteContenido"></div>

                    <div
                        id="detalleComprobanteMessage"
                        class="module-message hidden"
                    ></div>

                    <div class="modal-actions">
                        <button
                            id="btnDescargarXmlDetalle"
                            type="button"
                            class="btn-secondary"
                        >XML</button>

                        <button
                            id="btnDescargarPdfDetalle"
                            type="button"
                            class="btn-secondary"
                        >PDF</button>

                        <button
                            id="btnEnviarSunatDetalle"
                            type="button"
                            class="btn-primary"
                        >Enviar a SUNAT</button>

                        <button
                            id="btnCerrarDetalleComprobanteAbajo"
                            type="button"
                            class="btn-light"
                        >Cerrar</button>
                    </div>
                </div>
            </div>
            `
        );
    }


    crearEstructura();


    const section =
        $s('comprobantesSection');

    const nav =
        $s('navComprobantes');

    const tbody =
        $s('comprobantesTableBody');

    const puedeConfigurar = () => String(usuarioActualSUNAT()?.rol || '').toUpperCase() === 'ADMINISTRADOR';
    function seleccionarPestana(configuracion = false) {
        const admin = puedeConfigurar();
        const config = configuracion && admin;
        const tabDocs = $s('dmvTabComprobantes'), tabConfig = $s('dmvTabConfiguracion');
        tabConfig.hidden = !admin;
        tabDocs.setAttribute('aria-selected', String(!config));
        tabConfig.setAttribute('aria-selected', String(config));
        tabDocs.tabIndex = config ? -1 : 0;
        tabConfig.tabIndex = config ? 0 : -1;
        $s('dmvSunatDocumentos').hidden = config;
        $s('dmvSunatConfiguracion').hidden = !config;
        if (config) window.dmvPanelFiscal?.();
        else window.dmvFiscalCerrar?.();
    }
    $s('dmvTabComprobantes').addEventListener('click', () => seleccionarPestana(false));
    $s('dmvTabConfiguracion').addEventListener('click', () => seleccionarPestana(true));
    $s('dmvSunatTabs').addEventListener('keydown', e => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key) || !puedeConfigurar()) return;
        e.preventDefault();
        const config = e.key === 'End' || (e.key !== 'Home' && e.target.id === 'dmvTabComprobantes');
        seleccionarPestana(config);
        $s(config ? 'dmvTabConfiguracion' : 'dmvTabComprobantes').focus();
    });

    let comprobantesActuales = [];
    let comprobanteDetalleId = null;


    function mostrarMensaje(
        id,
        mensaje,
        tipo = 'error'
    ) {
        const el = $s(id);
        if (!el) return;

        el.textContent = mensaje;
        el.className =
            `module-message message-${tipo}`;
    }


    function limpiarMensaje(id) {
        const el = $s(id);
        if (!el) return;
        el.className =
            'module-message hidden';
        el.textContent = '';
    }


    function pintarConfiguracion(config) {

        const banner =
            $s('sunatModoBanner');

        if (!banner || !config) {
            return;
        }

        banner.className = 'module-message message-error';
        banner.textContent = 'Producción pendiente de habilitación. Consulta los comprobantes históricos. El administrador debe completar la configuración y validar el emisor antes de emitir.';
        const emitir=$s('btnEmitirComprobante');if(emitir){emitir.disabled=true;emitir.title='Emisión tributaria bloqueada';}

    }


    function actualizarEstadisticas(resumen = {}) {
        $s('sunatStatTotal').textContent =
            Number(resumen.total || 0);

        $s('sunatStatPendiente').textContent =
            Number(resumen.pendiente || 0);

        $s('sunatStatAceptado').textContent =
            Number(resumen.aceptado || 0);

        $s('sunatStatError').textContent =
            Number(resumen.rechazado || 0)
            +
            Number(resumen.error || 0);

        $s('totalComprobantesTabla').textContent =
            Number(resumen.total || 0);
    }


    function renderizar() {

        if (!comprobantesActuales.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="table-empty">
                        No se encontraron comprobantes electrónicos.
                    </td>
                </tr>
            `;
            return;
        }


        tbody.innerHTML =
            comprobantesActuales
                .map(
                    c => {

                        const puedeEnviar =
                            puedeEmitir()
                            &&
                            c.estado_sunat !== 'ACEPTADO'
                            &&
                            c.tipo_comprobante !== 'BOLETA';

                        return `
                            <tr>
                                <td>
                                    <strong>${escapar(c.numero_completo)}</strong>
                                    <br>
                                    <small>${escapar(c.tipo_comprobante)}</small>
                                </td>
                                <td>#${Number(c.id_venta)}</td>
                                <td>${escapar(fecha(c.fecha_emision))}</td>
                                <td>${escapar(c.cliente)}</td>
                                <td>
                                    ${escapar(c.tipo_documento || '')}
                                    ${escapar(c.numero_documento || '-')}
                                </td>
                                <td>${escapar(moneda(c.total))}</td>
                                <td>${escapar(c.modo_envio)}</td>
                                <td>
                                    <span class="badge badge-active">
                                        ${escapar(etiqueta(c.estado_sunat))}
                                    </span>
                                </td>
                                <td>
                                    <div class="table-actions">
                                        <button
                                            class="btn-table"
                                            data-ver-comprobante="${c.id_comprobante}"
                                        >Ver</button>

                                        ${
                                            puedeEnviar
                                                ? `<button
                                                        class="btn-table"
                                                        data-enviar-comprobante="${c.id_comprobante}"
                                                   >Enviar</button>`
                                                : ''
                                        }

                                        <button
                                            class="btn-table"
                                            data-xml-comprobante="${c.id_comprobante}"
                                        >XML</button>

                                        <button
                                            class="btn-table"
                                            data-pdf-comprobante="${c.id_comprobante}"
                                        >PDF</button>

                                        <button
                                            class="btn-table"
                                            data-whatsapp-comprobante="${c.id_comprobante}"
                                        >WhatsApp</button>

                                        ${
                                            Number(c.tiene_cdr || 0) === 1
                                                ? `<button
                                                        class="btn-table"
                                                        data-cdr-comprobante="${c.id_comprobante}"
                                                   >CDR</button>`
                                                : ''
                                        }
                                    </div>
                                </td>
                            </tr>
                        `;
                    }
                )
                .join('');
    }


    async function cargarComprobantes() {

        try {
            limpiarMensaje(
                'comprobantesMessage'
            );

            const buscar =
                encodeURIComponent(
                    $s('buscarComprobante')?.value
                        ?.trim() || ''
                );

            const estado =
                encodeURIComponent(
                    $s('filtroEstadoComprobante')?.value || ''
                );

            const respuesta =
                await apiFetch(
                    `/comprobantes?buscar=${buscar}&estado=${estado}`
                );

            comprobantesActuales =
                respuesta.comprobantes || [];

            pintarConfiguracion(
                respuesta.configuracion
            );

            actualizarEstadisticas(
                respuesta.resumen
            );

            renderizar();

        } catch (error) {
            mostrarMensaje(
                'comprobantesMessage',
                error.message ||
                'No se pudieron cargar los comprobantes'
            );
        }
    }


    async function cargarVentasDisponibles() {

        const select =
            $s('ventaComprobante');

        select.innerHTML = `
            <option value="">
                Cargando ventas...
            </option>
        `;

        try {
            const respuesta =
                await apiFetch(
                    '/comprobantes/ventas-disponibles'
                );

            const ventas =
                respuesta.ventas || [];

            if (!ventas.length) {
                select.innerHTML = `
                    <option value="">
                        No hay ventas pendientes de comprobante
                    </option>
                `;
                return;
            }

            select.innerHTML = `
                <option value="">
                    Seleccione una venta...
                </option>
                ${
                    ventas.map(
                        v => `
                            <option value="${v.id_venta}">
                                Venta #${v.id_venta} · ${escapar(v.cliente)} · ${escapar(v.numero_documento || '-')} · ${escapar(moneda(v.total))}
                            </option>
                        `
                    ).join('')
                }
            `;

        } catch (error) {
            select.innerHTML = `
                <option value="">
                    Error al cargar ventas
                </option>
            `;

            mostrarMensaje(
                'emitirComprobanteMessage',
                error.message
            );
        }
    }


    async function abrirEmitir(idVentaPreseleccionado = null) {

        if (
            typeof idVentaPreseleccionado !== 'number' ||
            !Number.isInteger(idVentaPreseleccionado) ||
            idVentaPreseleccionado <= 0
        ) {
            idVentaPreseleccionado = null;
        }

        if (!puedeEmitir()) {
            mostrarMensaje(
                'comprobantesMessage',
                'Tu rol no tiene permiso para emitir comprobantes'
            );
            return;
        }

        limpiarMensaje(
            'emitirComprobanteMessage'
        );

        $s('tipoComprobante').value =
            'BOLETA';

        await cargarVentasDisponibles();

        if (idVentaPreseleccionado) {
            const select = $s('ventaComprobante');
            const existe = Array.from(select?.options || [])
                .some(opcion => Number(opcion.value) === idVentaPreseleccionado);

            if (existe && select) {
                select.value = String(idVentaPreseleccionado);
            }
        }

        $s('emitirComprobanteModal')
            .classList.remove('hidden');
    }


    function cerrarEmitir() {
        $s('emitirComprobanteModal')
            .classList.add('hidden');
        limpiarMensaje(
            'emitirComprobanteMessage'
        );
    }


    async function abrirDetalle(id) {

        try {
            limpiarMensaje(
                'detalleComprobanteMessage'
            );

            const respuesta =
                await apiFetch(
                    `/comprobantes/${id}`
                );

            const c =
                respuesta.comprobante;

            comprobanteDetalleId =
                Number(c.id_comprobante);

            $s('detalleComprobanteTitulo')
                .textContent =
                    `${c.tipo_comprobante} ${c.numero_completo}`;

            $s('detalleComprobanteContenido')
                .innerHTML = `
                    <div class="module-card" style="box-shadow:none;padding:18px;">
                        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;">
                            <div><strong>Venta:</strong> #${Number(c.id_venta)}</div>
                            <div><strong>Fecha:</strong> ${escapar(fecha(c.fecha_emision))}</div>
                            <div><strong>Cliente:</strong> ${escapar(c.cliente)}</div>
                            <div><strong>Documento:</strong> ${escapar(c.tipo_documento || '')} ${escapar(c.numero_documento || '-')}</div>
                            <div><strong>Subtotal:</strong> ${escapar(moneda(c.subtotal))}</div>
                            <div><strong>IGV:</strong> ${escapar(moneda(c.igv))}</div>
                            <div><strong>Total:</strong> ${escapar(moneda(c.total))}</div>
                            <div><strong>Método de pago:</strong> ${escapar(c.metodo_pago || '-')}</div>
                            <div><strong>Modo:</strong> ${escapar(c.modo_envio)}</div>
                            <div><strong>Estado:</strong> ${escapar(c.estado_sunat)}</div>
                        </div>

                        <hr style="margin:18px 0;border:0;border-top:1px solid #e2e8f0;">

                        <strong>Detalle</strong>
                        <div class="table-container" style="margin-top:10px;">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Cantidad</th>
                                        <th>Precio</th>
                                        <th>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${
                                        (respuesta.detalles || [])
                                            .map(
                                                d => `
                                                    <tr>
                                                        <td>${escapar(d.producto)}</td>
                                                        <td>${Number(d.cantidad)}</td>
                                                        <td>${escapar(moneda(d.precio_unitario))}</td>
                                                        <td>${escapar(moneda(d.subtotal))}</td>
                                                    </tr>
                                                `
                                            )
                                            .join('')
                                    }
                                </tbody>
                            </table>
                        </div>

                        <div style="margin-top:16px;">
                            <strong>Respuesta:</strong>
                            ${escapar(c.codigo_respuesta || '-')}
                            ·
                            ${escapar(c.mensaje_respuesta || 'Pendiente de envío')}
                        </div>

                        <div style="margin-top:8px;word-break:break-all;">
                            <strong>Hash:</strong>
                            ${escapar(c.hash_documento || '-')}
                        </div>
                    </div>
                `;

            const botonEnviar =
                $s('btnEnviarSunatDetalle');
            botonEnviar.disabled=true;botonEnviar.title='Emisión tributaria bloqueada';

            botonEnviar.classList.toggle(
                'hidden',
                !puedeEmitir()
                ||
                c.estado_sunat === 'ACEPTADO'
                ||
                c.tipo_comprobante === 'BOLETA'
            );

            $s('detalleComprobanteModal')
                .classList.remove('hidden');

        } catch (error) {
            mostrarMensaje(
                'comprobantesMessage',
                error.message
            );
        }
    }


    function cerrarDetalle() {
        $s('detalleComprobanteModal')
            .classList.add('hidden');
        comprobanteDetalleId = null;
        limpiarMensaje(
            'detalleComprobanteMessage'
        );
    }


    async function enviar(id) {

        if (!puedeEmitir()) {
            return;
        }

        const confirmar = window.confirm(
            '¿Deseas enviar este comprobante a SUNAT?\n\nSi el sistema está en PRODUCCIÓN, el envío tendrá efecto tributario real.'
        );

        if (!confirmar) {
            return;
        }

        try {
            const respuesta =
                await apiFetch(
                    `/comprobantes/${id}/enviar`,
                    {
                        method: 'POST',
                        body: JSON.stringify({})
                    }
                );

            mostrarMensaje(
                'comprobantesMessage',
                respuesta.mensaje,
                'success'
            );

            await cargarComprobantes();

            if (
                !$s('detalleComprobanteModal')
                    .classList.contains('hidden')
            ) {
                await abrirDetalle(id);
            }

        } catch (error) {
            mostrarMensaje(
                'comprobantesMessage',
                error.message
            );

            if (
                !$s('detalleComprobanteModal')
                    .classList.contains('hidden')
            ) {
                mostrarMensaje(
                    'detalleComprobanteMessage',
                    error.message
                );
            }
        }
    }


    async function descargar(
        id,
        tipo
    ) {

        const token =
            localStorage.getItem(
                'dmv_token'
            );

        if (!token) {
            return;
        }

        try {
            const response = await fetch(
                `/api/comprobantes/${id}/${tipo}`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                let mensaje =
                    'No se pudo descargar el archivo';

                try {
                    const data =
                        await response.json();
                    mensaje =
                        data.mensaje || mensaje;
                } catch {
                    // respuesta no JSON
                }

                throw new Error(mensaje);
            }

            const blob =
                await response.blob();

            const disposition =
                response.headers.get(
                    'Content-Disposition'
                ) || '';

            const match =
                disposition.match(
                    /filename="?([^";]+)"?/i
                );

            const nombre =
                match?.[1]
                ||
                `comprobante-${id}.${tipo}`;

            const url =
                URL.createObjectURL(blob);

            const a =
                document.createElement('a');

            a.href = url;
            a.download = nombre;
            document.body.appendChild(a);
            a.click();
            a.remove();

            URL.revokeObjectURL(url);

        } catch (error) {
            mostrarMensaje(
                'comprobantesMessage',
                error.message
            );
        }
    }


    nav?.addEventListener(
        'click',
        () => {
            section.classList.remove(
                'hidden'
            );

            const titulo =
                $s('pageTitle');

            if (titulo) {
                titulo.textContent =
                    'Facturación electrónica SUNAT';
            }

            $s('btnEmitirComprobante')?.classList.toggle(
                'hidden',
                !puedeEmitir()
            );

            seleccionarPestana(false);
            cargarComprobantes();
        }
    );


    document
        .querySelectorAll('.nav-item')
        .forEach(
            boton => {
                if (
                    boton.dataset.section !==
                    'comprobantes'
                ) {
                    boton.addEventListener(
                        'click',
                        () => {
                            window.dmvFiscalCerrar?.();
                            section.classList.add(
                                'hidden'
                            );
                        }
                    );
                }
            }
        );


    window.abrirEmitirComprobanteVenta = async function(idVenta) {
        if (!puedeEmitir()) {
            return;
        }

        nav?.click();
        await abrirEmitir(Number(idVenta));
    };


    $s('btnEmitirComprobante')
        ?.addEventListener(
            'click',
            () => abrirEmitir()
        );

    $s('btnCerrarEmitirComprobante')
        ?.addEventListener(
            'click',
            cerrarEmitir
        );

    $s('btnCancelarEmitirComprobante')
        ?.addEventListener(
            'click',
            cerrarEmitir
        );

    $s('btnCerrarDetalleComprobante')
        ?.addEventListener(
            'click',
            cerrarDetalle
        );

    $s('btnCerrarDetalleComprobanteAbajo')
        ?.addEventListener(
            'click',
            cerrarDetalle
        );

    $s('btnBuscarComprobante')
        ?.addEventListener(
            'click',
            cargarComprobantes
        );

    $s('btnRecargarComprobantes')
        ?.addEventListener(
            'click',
            cargarComprobantes
        );

    $s('filtroEstadoComprobante')
        ?.addEventListener(
            'change',
            cargarComprobantes
        );

    $s('buscarComprobante')
        ?.addEventListener(
            'keydown',
            event => {
                if (event.key === 'Enter') {
                    cargarComprobantes();
                }
            }
        );


    $s('emitirComprobanteForm')
        ?.addEventListener(
            'submit',
            async event => {

                event.preventDefault();

                limpiarMensaje(
                    'emitirComprobanteMessage'
                );

                const idVenta =
                    Number(
                        $s('ventaComprobante').value
                    );

                const tipo =
                    $s('tipoComprobante').value;

                if (
                    !Number.isInteger(idVenta)
                    ||
                    idVenta <= 0
                ) {
                    mostrarMensaje(
                        'emitirComprobanteMessage',
                        'Selecciona una venta válida'
                    );
                    return;
                }

                const boton =
                    $s('btnConfirmarEmitirComprobante');

                try {
                    boton.disabled = true;
                    boton.textContent =
                        'Generando...';

                    const respuesta =
                        await apiFetch(
                            '/comprobantes/emitir',
                            {
                                method: 'POST',
                                body: JSON.stringify({
                                    id_venta:
                                        idVenta,
                                    tipo_comprobante:
                                        tipo
                                })
                            }
                        );

                    cerrarEmitir();

                    await cargarComprobantes();

                    mostrarMensaje(
                        'comprobantesMessage',
                        `${respuesta.mensaje}. ${respuesta.advertencia || ''}`,
                        'success'
                    );

                    await abrirDetalle(
                        respuesta.comprobante.id_comprobante
                    );

                } catch (error) {
                    mostrarMensaje(
                        'emitirComprobanteMessage',
                        error.message
                    );
                } finally {
                    boton.disabled = false;
                    boton.textContent =
                        'Generar comprobante';
                }
            }
        );


    window.cargarComprobantes = cargarComprobantes;

    tbody?.addEventListener(
        'click',
        event => {

            const ver =
                event.target.closest(
                    '[data-ver-comprobante]'
                );

            const enviarBtn =
                event.target.closest(
                    '[data-enviar-comprobante]'
                );

            const xml =
                event.target.closest(
                    '[data-xml-comprobante]'
                );

            const pdf =
                event.target.closest(
                    '[data-pdf-comprobante]'
                );

            const cdr =
                event.target.closest(
                    '[data-cdr-comprobante]'
                );

            if (ver) {
                abrirDetalle(
                    Number(
                        ver.dataset.verComprobante
                    )
                );
                return;
            }

            if (enviarBtn) {
                enviar(
                    Number(
                        enviarBtn.dataset.enviarComprobante
                    )
                );
                return;
            }

            if (xml) {
                descargar(
                    Number(
                        xml.dataset.xmlComprobante
                    ),
                    'xml'
                );
                return;
            }

            if (pdf) {
                descargar(
                    Number(
                        pdf.dataset.pdfComprobante
                    ),
                    'pdf'
                );
                return;
            }

            if (cdr) {
                descargar(
                    Number(
                        cdr.dataset.cdrComprobante
                    ),
                    'cdr'
                );
            }
        }
    );


    $s('btnDescargarXmlDetalle')
        ?.addEventListener(
            'click',
            () => {
                if (comprobanteDetalleId) {
                    descargar(
                        comprobanteDetalleId,
                        'xml'
                    );
                }
            }
        );

    $s('btnDescargarPdfDetalle')
        ?.addEventListener(
            'click',
            () => {
                if (comprobanteDetalleId) {
                    descargar(
                        comprobanteDetalleId,
                        'pdf'
                    );
                }
            }
        );

    $s('btnEnviarSunatDetalle')
        ?.addEventListener(
            'click',
            () => {
                if (comprobanteDetalleId) {
                    enviar(
                        comprobanteDetalleId
                    );
                }
            }
        );

})();

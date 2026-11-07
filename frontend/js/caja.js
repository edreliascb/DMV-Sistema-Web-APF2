/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   MÓDULO FRONTEND - CAJA
   ========================================================= */

(() => {

    let cajaActual = null;
    let movimientosActuales = [];


    /* =====================================================
       CREAR INTERFAZ
       ===================================================== */

    function crearInterfazCaja() {

        if (
            document.getElementById(
                'cajaSection'
            )
        ) {
            return;
        }


        const moduleSection =
            document.getElementById(
                'moduleSection'
            );


        moduleSection.insertAdjacentHTML(
            'beforebegin',
            `
            <section
                id="cajaSection"
                class="page-section hidden"
            >

                <div class="module-header">

                    <div>

                        <span class="section-label">
                            CONTROL FINANCIERO
                        </span>

                        <h1>
                            Caja
                        </h1>

                        <p>
                            Control de apertura, ingresos,
                            egresos, saldo y cierre de caja.
                        </p>

                    </div>


                    <div
                        style="
                            display: flex;
                            gap: 10px;
                            flex-wrap: wrap;
                        "
                    >

                        <button
                            id="btnAbrirCaja"
                            class="btn-primary hidden"
                        >
                            + Abrir caja
                        </button>


                        <button
                            id="btnNuevoMovimiento"
                            class="btn-secondary hidden"
                        >
                            + Registrar movimiento
                        </button>


                        <button
                            id="btnCerrarCaja"
                            class="btn-danger hidden"
                            style="
                                min-height: 42px;
                                padding: 0 18px;
                            "
                        >
                            Cerrar caja
                        </button>

                    </div>

                </div>


                <!-- =================================================
                     TARJETAS
                     ================================================= -->

                <div class="stats">

                    <article class="stat-card">

                        <div class="stat-icon">
                            🏦
                        </div>

                        <div>

                            <span>
                                Estado
                            </span>

                            <strong
                                id="cajaStatEstado"
                                style="font-size: 18px;"
                            >
                                -
                            </strong>

                            <small>
                                Caja actual
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            💵
                        </div>

                        <div>

                            <span>
                                Saldo inicial
                            </span>

                            <strong
                                id="cajaStatInicial"
                                style="font-size: 18px;"
                            >
                                S/ 0.00
                            </strong>

                            <small>
                                Apertura
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            📈
                        </div>

                        <div>

                            <span>
                                Ingresos
                            </span>

                            <strong
                                id="cajaStatIngresos"
                                style="font-size: 18px;"
                            >
                                S/ 0.00
                            </strong>

                            <small>
                                Movimientos de entrada
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            📉
                        </div>

                        <div>

                            <span>
                                Egresos
                            </span>

                            <strong
                                id="cajaStatEgresos"
                                style="font-size: 18px;"
                            >
                                S/ 0.00
                            </strong>

                            <small>
                                Movimientos de salida
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            💰
                        </div>

                        <div>

                            <span>
                                Saldo actual
                            </span>

                            <strong
                                id="cajaStatSaldo"
                                style="font-size: 18px;"
                            >
                                S/ 0.00
                            </strong>

                            <small>
                                Disponible
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            #️⃣
                        </div>

                        <div>

                            <span>
                                Caja
                            </span>

                            <strong
                                id="cajaStatId"
                                style="font-size: 18px;"
                            >
                                -
                            </strong>

                            <small id="cajaStatFecha">
                                Sin apertura
                            </small>

                        </div>

                    </article>

                </div>


                <!-- =================================================
                     INFORMACIÓN
                     ================================================= -->

                <div
                    id="cajaInfoPanel"
                    class="panel"
                    style="margin-top: 20px;"
                >

                    <div class="panel-title">

                        <span>
                            CAJA ACTUAL
                        </span>

                        <h3>
                            Información de la sesión
                        </h3>

                    </div>


                    <div
                        id="cajaInfoContenido"
                        style="
                            padding-top: 15px;
                            color: #6d7889;
                            font-size: 13px;
                        "
                    >
                        Cargando información...
                    </div>

                </div>


                <!-- =================================================
                     MOVIMIENTOS
                     ================================================= -->

                <div
                    class="module-card"
                    style="margin-top: 20px;"
                >

                    <div class="table-toolbar">

                        <div class="search-wrapper">

                            <input
                                type="text"
                                id="buscarMovimientoCaja"
                                placeholder="Buscar por caja, tipo, concepto o usuario..."
                            >

                            <button
                                id="btnBuscarMovimientoCaja"
                                class="btn-secondary"
                            >
                                Buscar
                            </button>

                        </div>


                        <button
                            id="btnRecargarCaja"
                            class="btn-light"
                        >
                            Actualizar
                        </button>

                    </div>


                    <div
                        id="cajaMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="table-container">

                        <table>

                            <thead>

                                <tr>
                                    <th>ID</th>
                                    <th>Caja</th>
                                    <th>Fecha</th>
                                    <th>Tipo</th>
                                    <th>Concepto</th>
                                    <th>Usuario</th>
                                    <th>Monto</th>
                                </tr>

                            </thead>


                            <tbody id="movimientosCajaTableBody">

                                <tr>

                                    <td
                                        colspan="7"
                                        class="table-empty"
                                    >
                                        Cargando movimientos...
                                    </td>

                                </tr>

                            </tbody>

                        </table>

                    </div>


                    <div class="table-footer">

                        Total:

                        <strong id="totalMovimientosCaja">
                            0
                        </strong>

                        movimiento(s)

                    </div>

                </div>

            </section>
            `
        );


        /* =================================================
           MODAL ABRIR CAJA
           ================================================= */

        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="abrirCajaModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 520px;"
                >

                    <div class="modal-header">

                        <div>

                            <span class="section-label">
                                APERTURA DE CAJA
                            </span>

                            <h2>
                                Abrir caja
                            </h2>

                        </div>


                        <button
                            type="button"
                            id="btnCerrarAbrirCajaModal"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <form id="abrirCajaForm">

                        <div class="form-group">

                            <label for="saldoInicialCaja">
                                Saldo inicial
                            </label>

                            <input
                                type="number"
                                id="saldoInicialCaja"
                                min="0"
                                step="0.01"
                                value="0"
                                required
                            >

                        </div>


                        <div
                            style="
                                padding: 13px;
                                margin-bottom: 15px;
                                border: 1px solid #e2e8f0;
                                border-radius: 9px;
                                background: #f8fafc;
                                color: #6d7889;
                                font-size: 12px;
                                line-height: 1.5;
                            "
                        >
                            El saldo inicial representa el dinero
                            disponible al momento de comenzar la
                            jornada de caja.
                        </div>


                        <div
                            id="abrirCajaMessage"
                            class="module-message hidden"
                        ></div>


                        <div class="modal-actions">

                            <button
                                type="button"
                                id="btnCancelarAbrirCaja"
                                class="btn-light"
                            >
                                Cancelar
                            </button>


                            <button
                                type="submit"
                                id="btnConfirmarAbrirCaja"
                                class="btn-primary"
                            >
                                Abrir caja
                            </button>

                        </div>

                    </form>

                </div>

            </div>
            `
        );


        /* =================================================
           MODAL MOVIMIENTO
           ================================================= */

        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="movimientoCajaModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 600px;"
                >

                    <div class="modal-header">

                        <div>

                            <span class="section-label">
                                MOVIMIENTO DE CAJA
                            </span>

                            <h2>
                                Registrar movimiento
                            </h2>

                        </div>


                        <button
                            type="button"
                            id="btnCerrarMovimientoCajaModal"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <form id="movimientoCajaForm">

                        <div
                            style="
                                padding: 14px;
                                margin-bottom: 18px;
                                border: 1px solid #e2e8f0;
                                border-radius: 9px;
                                background: #f8fafc;
                            "
                        >

                            <small>
                                Saldo disponible
                            </small>

                            <br>

                            <strong
                                id="saldoDisponibleMovimiento"
                                style="
                                    display: block;
                                    margin-top: 4px;
                                    color: #0b2545;
                                    font-size: 22px;
                                "
                            >
                                S/ 0.00
                            </strong>

                        </div>


                        <div class="form-group">

                            <label for="tipoMovimientoCaja">
                                Tipo de movimiento
                            </label>

                            <select
                                id="tipoMovimientoCaja"
                                required
                            >

                                <option value="">
                                    Seleccione...
                                </option>

                                <option value="INGRESO">
                                    INGRESO
                                </option>

                                <option value="EGRESO">
                                    EGRESO
                                </option>

                            </select>

                        </div>


                        <div class="form-group">

                            <label for="conceptoMovimientoCaja">
                                Concepto
                            </label>

                            <input
                                type="text"
                                id="conceptoMovimientoCaja"
                                maxlength="200"
                                placeholder="Ejemplo: Cobro de servicio técnico"
                                required
                            >

                        </div>


                        <div class="form-group">

                            <label for="montoMovimientoCaja">
                                Monto
                            </label>

                            <input
                                type="number"
                                id="montoMovimientoCaja"
                                min="0.01"
                                step="0.01"
                                placeholder="0.00"
                                required
                            >

                        </div>


                        <div
                            id="movimientoCajaMessage"
                            class="module-message hidden"
                        ></div>


                        <div class="modal-actions">

                            <button
                                type="button"
                                id="btnCancelarMovimientoCaja"
                                class="btn-light"
                            >
                                Cancelar
                            </button>


                            <button
                                type="submit"
                                id="btnGuardarMovimientoCaja"
                                class="btn-primary"
                            >
                                Registrar movimiento
                            </button>

                        </div>

                    </form>

                </div>

            </div>
            `
        );


        /* =================================================
           MODAL CERRAR CAJA
           ================================================= */

        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="cerrarCajaModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 580px;"
                >

                    <div class="modal-header">

                        <div>

                            <span class="section-label">
                                CIERRE DE CAJA
                            </span>

                            <h2>
                                Confirmar cierre
                            </h2>

                        </div>


                        <button
                            type="button"
                            id="btnCerrarCerrarCajaModal"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <div id="resumenCerrarCaja">
                    </div>

                    <div class="form-group">
                        <label for="saldoRealCerrarCaja">Saldo real contado</label>
                        <input type="number" id="saldoRealCerrarCaja" min="0" step="0.01" placeholder="0.00">
                        <small>Ingrese el saldo realmente contado o verificado antes de cerrar.</small>
                    </div>

                    <div class="form-group">
                        <label for="observacionCerrarCaja">Observación del cierre</label>
                        <input type="text" id="observacionCerrarCaja" maxlength="500" placeholder="Opcional: diferencia, incidencia o comentario">
                    </div>

                    <div
                        id="cerrarCajaMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarCerrarCaja"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="button"
                            id="btnConfirmarCerrarCaja"
                            class="btn-danger"
                            style="
                                min-height: 42px;
                                padding: 0 18px;
                            "
                        >
                            Cerrar caja definitivamente
                        </button>

                    </div>

                </div>

            </div>
            `
        );

    }


    crearInterfazCaja();


    /* =====================================================
       ELEMENTOS
       ===================================================== */

    const cajaSection =
        document.getElementById(
            'cajaSection'
        );


    const moduleSection =
        document.getElementById(
            'moduleSection'
        );


    const btnAbrirCaja =
        document.getElementById(
            'btnAbrirCaja'
        );


    const btnNuevoMovimiento =
        document.getElementById(
            'btnNuevoMovimiento'
        );


    const btnCerrarCaja =
        document.getElementById(
            'btnCerrarCaja'
        );


    const cajaStatEstado =
        document.getElementById(
            'cajaStatEstado'
        );


    const cajaStatInicial =
        document.getElementById(
            'cajaStatInicial'
        );


    const cajaStatIngresos =
        document.getElementById(
            'cajaStatIngresos'
        );


    const cajaStatEgresos =
        document.getElementById(
            'cajaStatEgresos'
        );


    const cajaStatSaldo =
        document.getElementById(
            'cajaStatSaldo'
        );


    const cajaStatId =
        document.getElementById(
            'cajaStatId'
        );


    const cajaStatFecha =
        document.getElementById(
            'cajaStatFecha'
        );


    const cajaInfoContenido =
        document.getElementById(
            'cajaInfoContenido'
        );


    const cajaMessage =
        document.getElementById(
            'cajaMessage'
        );


    const buscarMovimientoCaja =
        document.getElementById(
            'buscarMovimientoCaja'
        );


    const btnBuscarMovimientoCaja =
        document.getElementById(
            'btnBuscarMovimientoCaja'
        );


    const btnRecargarCaja =
        document.getElementById(
            'btnRecargarCaja'
        );


    const movimientosCajaTableBody =
        document.getElementById(
            'movimientosCajaTableBody'
        );


    const totalMovimientosCaja =
        document.getElementById(
            'totalMovimientosCaja'
        );


    /* =====================================================
       MODAL APERTURA
       ===================================================== */

    const abrirCajaModal =
        document.getElementById(
            'abrirCajaModal'
        );


    const abrirCajaForm =
        document.getElementById(
            'abrirCajaForm'
        );


    const saldoInicialCaja =
        document.getElementById(
            'saldoInicialCaja'
        );


    const abrirCajaMessage =
        document.getElementById(
            'abrirCajaMessage'
        );


    const btnConfirmarAbrirCaja =
        document.getElementById(
            'btnConfirmarAbrirCaja'
        );


    const btnCerrarAbrirCajaModal =
        document.getElementById(
            'btnCerrarAbrirCajaModal'
        );


    const btnCancelarAbrirCaja =
        document.getElementById(
            'btnCancelarAbrirCaja'
        );


    /* =====================================================
       MODAL MOVIMIENTO
       ===================================================== */

    const movimientoCajaModal =
        document.getElementById(
            'movimientoCajaModal'
        );


    const movimientoCajaForm =
        document.getElementById(
            'movimientoCajaForm'
        );


    const tipoMovimientoCaja =
        document.getElementById(
            'tipoMovimientoCaja'
        );


    const conceptoMovimientoCaja =
        document.getElementById(
            'conceptoMovimientoCaja'
        );


    const montoMovimientoCaja =
        document.getElementById(
            'montoMovimientoCaja'
        );


    const saldoDisponibleMovimiento =
        document.getElementById(
            'saldoDisponibleMovimiento'
        );


    const movimientoCajaMessage =
        document.getElementById(
            'movimientoCajaMessage'
        );


    const btnGuardarMovimientoCaja =
        document.getElementById(
            'btnGuardarMovimientoCaja'
        );


    const btnCerrarMovimientoCajaModal =
        document.getElementById(
            'btnCerrarMovimientoCajaModal'
        );


    const btnCancelarMovimientoCaja =
        document.getElementById(
            'btnCancelarMovimientoCaja'
        );


    /* =====================================================
       MODAL CIERRE
       ===================================================== */

    const cerrarCajaModal =
        document.getElementById(
            'cerrarCajaModal'
        );


    const resumenCerrarCaja =
        document.getElementById(
            'resumenCerrarCaja'
        );


    const saldoRealCerrarCaja = document.getElementById('saldoRealCerrarCaja');
    const observacionCerrarCaja = document.getElementById('observacionCerrarCaja');

    const cerrarCajaMessage =
        document.getElementById(
            'cerrarCajaMessage'
        );


    const btnConfirmarCerrarCaja =
        document.getElementById(
            'btnConfirmarCerrarCaja'
        );


    const btnCerrarCerrarCajaModal =
        document.getElementById(
            'btnCerrarCerrarCajaModal'
        );


    const btnCancelarCerrarCaja =
        document.getElementById(
            'btnCancelarCerrarCaja'
        );


    /* =====================================================
       NAVEGACIÓN
       ===================================================== */

    document
        .querySelectorAll(
            '.nav-item'
        )
        .forEach(
            boton => {

                boton.addEventListener(
                    'click',

                    () => {

                        cajaSection.classList.add(
                            'hidden'
                        );


                        if (
                            boton.dataset.section !==
                            'caja'
                        ) {

                            return;

                        }


                        moduleSection.classList.add(
                            'hidden'
                        );


                        cajaSection.classList.remove(
                            'hidden'
                        );


                        const titulo =
                            document.getElementById(
                                'pageTitle'
                            );


                        if (
                            titulo
                        ) {

                            titulo.textContent =
                                'Caja';

                        }


                        cargarCaja();

                    }
                );

            }
        );


    /* =====================================================
       CARGAR CAJA
       ===================================================== */

    async function cargarCaja() {

        try {

            limpiarMensaje();


            const resultados =
                await Promise.all([

                    apiFetch(
                        '/caja/actual'
                    ),

                    apiFetch(
                        '/caja/movimientos'
                    )

                ]);


            const respuestaCaja =
                resultados[0];


            const respuestaMovimientos =
                resultados[1];


            cajaActual =
                respuestaCaja.caja_abierta
                    ? respuestaCaja.caja
                    : null;


            movimientosActuales =
                respuestaMovimientos.movimientos ||
                [];


            renderizarCaja();


            filtrarMovimientos(
                buscarMovimientoCaja.value
            );


        } catch (error) {

            mostrarMensaje(
                error.message,
                'error'
            );


            cajaInfoContenido.textContent =
                'No se pudo obtener la información de caja.';

        }

    }


    /* =====================================================
       RENDER CAJA
       ===================================================== */

    function renderizarCaja() {

        const rol =
            usuarioActual?.rol || '';


        const tienePermiso =
            [
                'ADMINISTRADOR',
                'CAJA'
            ].includes(
                rol
            );


        if (
            !cajaActual
        ) {

            cajaStatEstado.textContent =
                'CERRADA';


            cajaStatInicial.textContent =
                monedaCaja(0);


            cajaStatIngresos.textContent =
                monedaCaja(0);


            cajaStatEgresos.textContent =
                monedaCaja(0);


            cajaStatSaldo.textContent =
                monedaCaja(0);


            cajaStatId.textContent =
                '-';


            cajaStatFecha.textContent =
                'Sin apertura';


            cajaInfoContenido.innerHTML =
                `
                <div
                    style="
                        padding: 18px;
                        border: 1px dashed #cbd5e1;
                        border-radius: 10px;
                        text-align: center;
                    "
                >

                    Actualmente no existe una caja abierta.

                    ${
                        tienePermiso
                            ? `
                                <br><br>
                                Utilice el botón
                                <strong>Abrir caja</strong>
                                para iniciar una nueva sesión.
                              `
                            : ''
                    }

                </div>
                `;


            btnAbrirCaja.classList.toggle(
                'hidden',
                !tienePermiso
            );


            btnNuevoMovimiento.classList.add(
                'hidden'
            );


            btnCerrarCaja.classList.add(
                'hidden'
            );


            return;

        }


        cajaStatEstado.textContent =
            cajaActual.estado ||
            'ABIERTA';


        cajaStatInicial.textContent =
            monedaCaja(
                cajaActual.saldo_inicial
            );


        cajaStatIngresos.textContent =
            monedaCaja(
                cajaActual.ingresos
            );


        cajaStatEgresos.textContent =
            monedaCaja(
                cajaActual.egresos
            );


        cajaStatSaldo.textContent =
            monedaCaja(
                cajaActual.saldo_final
            );


        cajaStatId.textContent =
            `#${cajaActual.id_caja}`;


        cajaStatFecha.textContent =
            fechaCaja(
                cajaActual.fecha_apertura
            );


        cajaInfoContenido.innerHTML =
            `
            <div
                style="
                    display: grid;
                    grid-template-columns:
                        repeat(3, minmax(0, 1fr));
                    gap: 15px;
                "
            >

                <div>

                    <small>
                        Caja
                    </small>

                    <br>

                    <strong
                        style="
                            color: #0b2545;
                        "
                    >
                        #${cajaActual.id_caja}
                    </strong>

                </div>


                <div>

                    <small>
                        Fecha de apertura
                    </small>

                    <br>

                    <strong
                        style="
                            color: #0b2545;
                        "
                    >
                        ${fechaCaja(
                            cajaActual.fecha_apertura
                        )}
                    </strong>

                </div>


                <div>

                    <small>
                        Estado
                    </small>

                    <br>

                    <span class="badge badge-active">
                        ${htmlCaja(
                            cajaActual.estado ||
                            'ABIERTA'
                        )}
                    </span>

                </div>

            </div>
            `;


        btnAbrirCaja.classList.add(
            'hidden'
        );


        btnNuevoMovimiento.classList.toggle(
            'hidden',
            !tienePermiso
        );


        btnCerrarCaja.classList.toggle(
            'hidden',
            !tienePermiso
        );

    }


    /* =====================================================
       MOVIMIENTOS
       ===================================================== */

    function filtrarMovimientos(
        texto
    ) {

        const busqueda =
            String(
                texto || ''
            )
                .trim()
                .toLowerCase();


        const movimientos =
            busqueda
                ? movimientosActuales.filter(
                    movimiento => {

                        return [
                            movimiento.id_movimiento,
                            movimiento.id_caja,
                            movimiento.tipo,
                            movimiento.concepto,
                            movimiento.usuario,
                            movimiento.monto
                        ]
                            .some(
                                valor =>
                                    String(
                                        valor ?? ''
                                    )
                                        .toLowerCase()
                                        .includes(
                                            busqueda
                                        )
                            );

                    }
                )
                : movimientosActuales;


        renderizarMovimientos(
            movimientos
        );

    }


    function renderizarMovimientos(
        movimientos
    ) {

        totalMovimientosCaja.textContent =
            movimientos.length;


        if (
            movimientos.length ===
            0
        ) {

            movimientosCajaTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="7"
                        class="table-empty"
                    >
                        No existen movimientos de caja.
                    </td>

                </tr>
                `;


            return;

        }


        movimientosCajaTableBody.innerHTML =
            movimientos
                .map(
                    movimiento => {

                        const tipo =
                            String(
                                movimiento.tipo || ''
                            ).toUpperCase();


                        return `
                            <tr>

                                <td>
                                    #${movimiento.id_movimiento}
                                </td>


                                <td>
                                    #${movimiento.id_caja}
                                </td>


                                <td>
                                    ${fechaCaja(
                                        movimiento.fecha
                                    )}
                                </td>


                                <td>

                                    <span
                                        class="badge ${
                                            tipo ===
                                            'INGRESO'
                                                ? 'badge-active'
                                                : 'badge-inactive'
                                        }"
                                    >
                                        ${htmlCaja(
                                            tipo
                                        )}
                                    </span>

                                </td>


                                <td>
                                    ${htmlCaja(
                                        movimiento.concepto || ''
                                    )}
                                </td>


                                <td>
                                    ${htmlCaja(
                                        movimiento.usuario || '-'
                                    )}
                                </td>


                                <td>

                                    <strong>
                                        ${
                                            tipo ===
                                            'EGRESO'
                                                ? '- '
                                                : '+ '
                                        }

                                        ${monedaCaja(
                                            movimiento.monto
                                        )}
                                    </strong>

                                </td>

                            </tr>
                        `;

                    }
                )
                .join('');

    }


    btnBuscarMovimientoCaja.addEventListener(
        'click',

        () => {

            filtrarMovimientos(
                buscarMovimientoCaja.value
            );

        }
    );


    buscarMovimientoCaja.addEventListener(
        'keydown',

        event => {

            if (
                event.key ===
                'Enter'
            ) {

                filtrarMovimientos(
                    buscarMovimientoCaja.value
                );

            }

        }
    );


    btnRecargarCaja.addEventListener(
        'click',

        () => {

            buscarMovimientoCaja.value =
                '';


            cargarCaja();

        }
    );


    /* =====================================================
       ABRIR CAJA
       ===================================================== */

    btnAbrirCaja.addEventListener(
        'click',

        () => {

            abrirCajaForm.reset();


            saldoInicialCaja.value =
                '0';


            limpiarMensajeApertura();


            abrirCajaModal.classList.remove(
                'hidden'
            );


            saldoInicialCaja.focus();

        }
    );


    abrirCajaForm.addEventListener(
        'submit',

        async event => {

            event.preventDefault();


            limpiarMensajeApertura();


            const saldoInicial =
                Number(
                    saldoInicialCaja.value
                );


            if (
                !Number.isFinite(
                    saldoInicial
                ) ||
                saldoInicial < 0
            ) {

                mostrarMensajeApertura(
                    'El saldo inicial debe ser mayor o igual a S/ 0.00.',
                    'error'
                );


                return;

            }


            try {

                btnConfirmarAbrirCaja.disabled =
                    true;


                btnConfirmarAbrirCaja.textContent =
                    'Abriendo...';


                await apiFetch(
                    '/caja/abrir',
                    {
                        method:
                            'POST',

                        body:
                            JSON.stringify({
                                saldo_inicial:
                                    saldoInicial
                            })
                    }
                );


                cerrarModalApertura();


                await cargarCaja();


                mostrarMensaje(
                    'Caja abierta correctamente.',
                    'success'
                );


                actualizarDashboard();


            } catch (error) {

                mostrarMensajeApertura(
                    error.message,
                    'error'
                );


            } finally {

                btnConfirmarAbrirCaja.disabled =
                    false;


                btnConfirmarAbrirCaja.textContent =
                    'Abrir caja';

            }

        }
    );


    function cerrarModalApertura() {

        abrirCajaModal.classList.add(
            'hidden'
        );


        limpiarMensajeApertura();

    }


    btnCerrarAbrirCajaModal.addEventListener(
        'click',
        cerrarModalApertura
    );


    btnCancelarAbrirCaja.addEventListener(
        'click',
        cerrarModalApertura
    );


    abrirCajaModal.addEventListener(
        'click',

        event => {

            if (
                event.target ===
                abrirCajaModal
            ) {

                cerrarModalApertura();

            }

        }
    );


    /* =====================================================
       NUEVO MOVIMIENTO
       ===================================================== */

    btnNuevoMovimiento.addEventListener(
        'click',

        () => {

            if (
                !cajaActual
            ) {

                mostrarMensaje(
                    'Primero debe abrir una caja.',
                    'error'
                );


                return;

            }


            movimientoCajaForm.reset();


            limpiarMensajeMovimiento();


            saldoDisponibleMovimiento.textContent =
                monedaCaja(
                    cajaActual.saldo_final
                );


            movimientoCajaModal.classList.remove(
                'hidden'
            );


            tipoMovimientoCaja.focus();

        }
    );


    movimientoCajaForm.addEventListener(
        'submit',

        async event => {

            event.preventDefault();


            limpiarMensajeMovimiento();


            const tipo =
                String(
                    tipoMovimientoCaja.value || ''
                ).toUpperCase();


            const concepto =
                conceptoMovimientoCaja.value.trim();


            const monto =
                Number(
                    montoMovimientoCaja.value
                );


            if (
                ![
                    'INGRESO',
                    'EGRESO'
                ].includes(
                    tipo
                )
            ) {

                mostrarMensajeMovimiento(
                    'Seleccione INGRESO o EGRESO.',
                    'error'
                );


                return;

            }


            if (
                !concepto
            ) {

                mostrarMensajeMovimiento(
                    'Ingrese el concepto del movimiento.',
                    'error'
                );


                return;

            }


            if (
                !Number.isFinite(
                    monto
                ) ||
                monto <= 0
            ) {

                mostrarMensajeMovimiento(
                    'El monto debe ser mayor a S/ 0.00.',
                    'error'
                );


                return;

            }


            if (
                tipo ===
                'EGRESO' &&
                cajaActual &&
                monto >
                Number(
                    cajaActual.saldo_final || 0
                )
            ) {

                mostrarMensajeMovimiento(
                    'El egreso supera el saldo disponible en caja.',
                    'error'
                );


                return;

            }


            try {

                btnGuardarMovimientoCaja.disabled =
                    true;


                btnGuardarMovimientoCaja.textContent =
                    'Registrando...';


                await apiFetch(
                    '/caja/movimientos',
                    {
                        method:
                            'POST',

                        body:
                            JSON.stringify({
                                tipo,
                                concepto,
                                monto
                            })
                    }
                );


                cerrarModalMovimiento();


                await cargarCaja();


                mostrarMensaje(
                    `${tipo} registrado correctamente.`,
                    'success'
                );


                actualizarDashboard();


            } catch (error) {

                mostrarMensajeMovimiento(
                    error.message,
                    'error'
                );


            } finally {

                btnGuardarMovimientoCaja.disabled =
                    false;


                btnGuardarMovimientoCaja.textContent =
                    'Registrar movimiento';

            }

        }
    );


    function cerrarModalMovimiento() {

        movimientoCajaModal.classList.add(
            'hidden'
        );


        movimientoCajaForm.reset();


        limpiarMensajeMovimiento();

    }


    btnCerrarMovimientoCajaModal.addEventListener(
        'click',
        cerrarModalMovimiento
    );


    btnCancelarMovimientoCaja.addEventListener(
        'click',
        cerrarModalMovimiento
    );


    movimientoCajaModal.addEventListener(
        'click',

        event => {

            if (
                event.target ===
                movimientoCajaModal
            ) {

                cerrarModalMovimiento();

            }

        }
    );


    /* =====================================================
       CERRAR CAJA
       ===================================================== */

    btnCerrarCaja.addEventListener(
        'click',

        () => {

            if (
                !cajaActual
            ) {

                return;

            }


            limpiarMensajeCierre();


            resumenCerrarCaja.innerHTML =
                `
                <div
                    style="
                        padding: 16px;
                        border: 1px solid #e2e8f0;
                        border-radius: 10px;
                        background: #f8fafc;
                        margin-bottom: 18px;
                    "
                >

                    <div class="summary-item">

                        <span>
                            Caja
                        </span>

                        <strong>
                            #${cajaActual.id_caja}
                        </strong>

                    </div>


                    <div class="summary-item">

                        <span>
                            Saldo inicial
                        </span>

                        <strong>
                            ${monedaCaja(
                                cajaActual.saldo_inicial
                            )}
                        </strong>

                    </div>


                    <div class="summary-item">

                        <span>
                            Ingresos
                        </span>

                        <strong>
                            ${monedaCaja(
                                cajaActual.ingresos
                            )}
                        </strong>

                    </div>


                    <div class="summary-item">

                        <span>
                            Egresos
                        </span>

                        <strong>
                            ${monedaCaja(
                                cajaActual.egresos
                            )}
                        </strong>

                    </div>


                    <div class="summary-item">

                        <span>
                            Saldo final
                        </span>

                        <strong
                            style="
                                font-size: 19px;
                                color: #0b2545;
                            "
                        >
                            ${monedaCaja(
                                cajaActual.saldo_final
                            )}
                        </strong>

                    </div>

                </div>


                <div
                    style="
                        padding: 13px;
                        border-radius: 9px;
                        background: #fff0ee;
                        color: #9d2c20;
                        font-size: 12px;
                        line-height: 1.5;
                    "
                >
                    Al cerrar la caja ya no podrá registrar
                    nuevos movimientos en esta sesión.
                </div>
                `;


            if (saldoRealCerrarCaja) {
                saldoRealCerrarCaja.value = Number(cajaActual.saldo_final || 0).toFixed(2);
            }
            if (observacionCerrarCaja) {
                observacionCerrarCaja.value = '';
            }

            cerrarCajaModal.classList.remove(
                'hidden'
            );

        }
    );


    btnConfirmarCerrarCaja.addEventListener(
        'click',

        async () => {

            if (
                !cajaActual
            ) {

                return;

            }


            try {

                btnConfirmarCerrarCaja.disabled =
                    true;


                btnConfirmarCerrarCaja.textContent =
                    'Cerrando...';


                const saldoReal = Number(saldoRealCerrarCaja?.value);
                    if (!Number.isFinite(saldoReal) || saldoReal < 0) {
                        throw new Error('Ingrese un saldo real válido para realizar el cuadre.');
                    }

                    const respuesta = await apiFetch(
                        '/caja/cerrar',
                        {
                            method: 'POST',
                            body: JSON.stringify({
                                saldo_real: saldoReal,
                                observacion: observacionCerrarCaja?.value || ''
                            })
                        }
                    );


                cerrarModalCierre();


                await cargarCaja();


                const saldoFinal =
                    respuesta.resumen
                        ?.saldo_final;


                mostrarMensaje(
                    saldoFinal !==
                    undefined
                        ? `Caja cerrada correctamente. Saldo final: ${monedaCaja(saldoFinal)}`
                        : 'Caja cerrada correctamente.',
                    'success'
                );


                actualizarDashboard();


            } catch (error) {

                mostrarMensajeCierre(
                    error.message,
                    'error'
                );


            } finally {

                btnConfirmarCerrarCaja.disabled =
                    false;


                btnConfirmarCerrarCaja.textContent =
                    'Cerrar caja definitivamente';

            }

        }
    );


    function cerrarModalCierre() {

        cerrarCajaModal.classList.add(
            'hidden'
        );


        limpiarMensajeCierre();

    }


    btnCerrarCerrarCajaModal.addEventListener(
        'click',
        cerrarModalCierre
    );


    btnCancelarCerrarCaja.addEventListener(
        'click',
        cerrarModalCierre
    );


    cerrarCajaModal.addEventListener(
        'click',

        event => {

            if (
                event.target ===
                cerrarCajaModal
            ) {

                cerrarModalCierre();

            }

        }
    );


    /* =====================================================
       DASHBOARD
       ===================================================== */

    function actualizarDashboard() {

        if (
            typeof cargarDashboard ===
            'function'
        ) {

            cargarDashboard();

        }

    }


    /* =====================================================
       MENSAJES
       ===================================================== */

    function mostrarMensaje(
        mensaje,
        tipo
    ) {

        cajaMessage.textContent =
            mensaje;


        cajaMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensaje() {

        cajaMessage.textContent =
            '';


        cajaMessage.className =
            'module-message hidden';

    }


    function mostrarMensajeApertura(
        mensaje,
        tipo
    ) {

        abrirCajaMessage.textContent =
            mensaje;


        abrirCajaMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensajeApertura() {

        abrirCajaMessage.textContent =
            '';


        abrirCajaMessage.className =
            'module-message hidden';

    }


    function mostrarMensajeMovimiento(
        mensaje,
        tipo
    ) {

        movimientoCajaMessage.textContent =
            mensaje;


        movimientoCajaMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensajeMovimiento() {

        movimientoCajaMessage.textContent =
            '';


        movimientoCajaMessage.className =
            'module-message hidden';

    }


    function mostrarMensajeCierre(
        mensaje,
        tipo
    ) {

        cerrarCajaMessage.textContent =
            mensaje;


        cerrarCajaMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensajeCierre() {

        cerrarCajaMessage.textContent =
            '';


        cerrarCajaMessage.className =
            'module-message hidden';

    }


    /* =====================================================
       UTILIDADES
       ===================================================== */

    function monedaCaja(
        valor
    ) {

        return new Intl.NumberFormat(
            'es-PE',
            {
                style:
                    'currency',

                currency:
                    'PEN',

                minimumFractionDigits:
                    2
            }
        ).format(
            Number(
                valor || 0
            )
        );

    }


    function fechaCaja(
        fecha
    ) {

        if (
            !fecha
        ) {

            return '-';

        }


        const valor =
            new Date(
                fecha
            );


        if (
            Number.isNaN(
                valor.getTime()
            )
        ) {

            return '-';

        }


        return valor.toLocaleString(
            'es-PE',
            {
                dateStyle:
                    'short',

                timeStyle:
                    'short'
            }
        );

    }


    function htmlCaja(
        valor
    ) {

        return String(
            valor ?? ''
        )
            .replaceAll(
                '&',
                '&amp;'
            )
            .replaceAll(
                '<',
                '&lt;'
            )
            .replaceAll(
                '>',
                '&gt;'
            )
            .replaceAll(
                '"',
                '&quot;'
            )
            .replaceAll(
                "'",
                '&#039;'
            );

    }

})();
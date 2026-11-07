/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   MÓDULO FRONTEND - COMPRAS
   ========================================================= */

(() => {

    let comprasActuales = [];
    let proveedoresCompra = [];
    let productosCompra = [];
    let detalleNuevaCompra = [];


    /* =====================================================
       CREAR INTERFAZ
       ===================================================== */

    function crearInterfazCompras() {

        if (
            document.getElementById(
                'comprasSection'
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
                id="comprasSection"
                class="page-section hidden"
            >

                <div class="module-header">

                    <div>

                        <span class="section-label">
                            ABASTECIMIENTO
                        </span>

                        <h1>
                            Compras
                        </h1>

                        <p>
                            Registro de compras a proveedores
                            e ingreso automático al inventario.
                        </p>

                    </div>


                    <button
                        id="btnNuevaCompra"
                        class="btn-primary"
                    >
                        + Nueva compra
                    </button>

                </div>


                <div class="stats">

                    <article class="stat-card">

                        <div class="stat-icon">
                            🛒
                        </div>

                        <div>

                            <span>
                                Compras
                            </span>

                            <strong id="compraStatCantidad">
                                0
                            </strong>

                            <small>
                                Registradas
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            💰
                        </div>

                        <div>

                            <span>
                                Importe comprado
                            </span>

                            <strong
                                id="compraStatTotal"
                                style="font-size: 18px;"
                            >
                                S/ 0.00
                            </strong>

                            <small>
                                Total acumulado
                            </small>

                        </div>

                    </article>


                    <article class="stat-card">

                        <div class="stat-icon">
                            📦
                        </div>

                        <div>

                            <span>
                                Unidades compradas
                            </span>

                            <strong id="compraStatProductos">
                                0
                            </strong>

                            <small>
                                Productos ingresados
                            </small>

                        </div>

                    </article>

                </div>


                <div
                    class="module-card"
                    style="margin-top: 20px;"
                >

                    <div class="table-toolbar">

                        <div class="search-wrapper">

                            <input
                                type="text"
                                id="buscarCompra"
                                placeholder="Buscar por compra, proveedor, RUC o estado..."
                            >

                            <button
                                id="btnBuscarCompra"
                                class="btn-secondary"
                            >
                                Buscar
                            </button>

                        </div>


                        <button
                            id="btnRecargarCompras"
                            class="btn-light"
                        >
                            Actualizar
                        </button>

                    </div>


                    <div
                        id="comprasMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="table-container">

                        <table>

                            <thead>

                                <tr>
                                    <th>Compra</th>
                                    <th>Proveedor</th>
                                    <th>Fecha</th>
                                    <th>Usuario</th>
                                    <th>Productos</th>
                                    <th>Total</th>
                                    <th>Método</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>

                            </thead>


                            <tbody id="comprasTableBody">

                                <tr>

                                    <td
                                        colspan="9"
                                        class="table-empty"
                                    >
                                        Cargando compras...
                                    </td>

                                </tr>

                            </tbody>

                        </table>

                    </div>


                    <div class="table-footer">

                        Total:

                        <strong id="totalComprasTabla">
                            0
                        </strong>

                        compra(s)

                    </div>

                </div>

            </section>
            `
        );


        /* =================================================
           MODAL NUEVA COMPRA
           ================================================= */

        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="compraModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 950px;"
                >

                    <div class="modal-header">

                        <div>

                            <span class="section-label">
                                ABASTECIMIENTO
                            </span>

                            <h2>
                                Registrar compra
                            </h2>

                        </div>


                        <button
                            type="button"
                            id="btnCerrarCompraModal"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <form id="compraForm">

                        <div class="form-group">

                            <label for="proveedorCompra">
                                Proveedor
                            </label>

                            <select
                                id="proveedorCompra"
                                required
                            >

                                <option value="">
                                    Seleccione un proveedor...
                                </option>

                            </select>

                        </div>


                        <div class="form-group">

                            <label for="metodoPagoCompra">
                                Método de pago
                            </label>

                            <select
                                id="metodoPagoCompra"
                                required
                            >
                                <option value="EFECTIVO">EFECTIVO</option>
                                <option value="YAPE">YAPE</option>
                                <option value="PLIN">PLIN</option>
                                <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                                <option value="TARJETA">TARJETA</option>
                                <option value="CREDITO">CREDITO</option>
                            </select>

                            <small>
                                Los pagos distintos de CREDITO generan un egreso automático en Caja.
                            </small>

                        </div>


                        <div
                            style="
                                margin-top: 8px;
                                margin-bottom: 20px;
                                padding: 18px;
                                border: 1px solid #e2e8f0;
                                border-radius: 10px;
                                background: #f8fafc;
                            "
                        >

                            <span class="section-label">
                                AGREGAR PRODUCTO
                            </span>


                            <div
                                style="
                                    display: grid;
                                    grid-template-columns:
                                        minmax(230px, 1fr)
                                        120px
                                        160px
                                        auto;
                                    gap: 10px;
                                    margin-top: 13px;
                                    align-items: end;
                                "
                            >

                                <div class="form-group">

                                    <label for="productoCompra">
                                        Producto
                                    </label>

                                    <select id="productoCompra">

                                        <option value="">
                                            Seleccione...
                                        </option>

                                    </select>

                                </div>


                                <div class="form-group">

                                    <label for="cantidadCompra">
                                        Cantidad
                                    </label>

                                    <input
                                        type="number"
                                        id="cantidadCompra"
                                        min="1"
                                        step="1"
                                        value="1"
                                    >

                                </div>


                                <div class="form-group">

                                    <label for="costoCompra">
                                        Costo unitario
                                    </label>

                                    <input
                                        type="number"
                                        id="costoCompra"
                                        min="0.01"
                                        step="0.01"
                                        placeholder="0.00"
                                    >

                                </div>


                                <div class="form-group">

                                    <button
                                        type="button"
                                        id="btnAgregarProductoCompra"
                                        class="btn-secondary"
                                    >
                                        Agregar
                                    </button>

                                </div>

                            </div>

                        </div>


                        <div class="table-container">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Código</th>
                                        <th>Producto</th>
                                        <th>Stock actual</th>
                                        <th>Cantidad</th>
                                        <th>Costo unitario</th>
                                        <th>Subtotal</th>
                                        <th></th>
                                    </tr>

                                </thead>


                                <tbody id="detalleCompraBody">

                                    <tr>

                                        <td
                                            colspan="7"
                                            class="table-empty"
                                        >
                                            Agregue productos a la compra.
                                        </td>

                                    </tr>

                                </tbody>

                            </table>

                        </div>


                        <div
                            style="
                                display: flex;
                                justify-content: flex-end;
                                margin-top: 20px;
                            "
                        >

                            <div
                                style="
                                    width: 330px;
                                    padding: 16px;
                                    border: 1px solid #e2e8f0;
                                    border-radius: 10px;
                                    background: #f8fafc;
                                "
                            >

                                <div class="summary-item">

                                    <span>
                                        Subtotal
                                    </span>

                                    <strong id="subtotalCompra">
                                        S/ 0.00
                                    </strong>

                                </div>


                                <div class="summary-item">

                                    <span>
                                        IGV 18%
                                    </span>

                                    <strong id="igvCompra">
                                        S/ 0.00
                                    </strong>

                                </div>


                                <div class="summary-item">

                                    <span>
                                        Total
                                    </span>

                                    <strong
                                        id="totalCompra"
                                        style="font-size: 19px;"
                                    >
                                        S/ 0.00
                                    </strong>

                                </div>

                            </div>

                        </div>


                        <div
                            id="compraFormMessage"
                            class="module-message hidden"
                        ></div>


                        <div class="modal-actions">

                            <button
                                type="button"
                                id="btnCancelarCompra"
                                class="btn-light"
                            >
                                Cancelar
                            </button>


                            <button
                                type="submit"
                                id="btnGuardarCompra"
                                class="btn-primary"
                            >
                                Registrar compra
                            </button>

                        </div>

                    </form>

                </div>

            </div>
            `
        );


        /* =================================================
           MODAL DETALLE
           ================================================= */

        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="compraDetalleModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 900px;"
                >

                    <div class="modal-header">

                        <div>

                            <span class="section-label">
                                DETALLE DE COMPRA
                            </span>

                            <h2 id="compraDetalleTitulo">
                                Compra
                            </h2>

                        </div>


                        <button
                            type="button"
                            id="btnCerrarCompraDetalle"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <div id="compraDetalleContenido">
                    </div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCerrarCompraDetalleAbajo"
                            class="btn-light"
                        >
                            Cerrar
                        </button>

                    </div>

                </div>

            </div>
            `
        );

    }


    crearInterfazCompras();


    /* =====================================================
       ELEMENTOS
       ===================================================== */

    const comprasSection =
        document.getElementById(
            'comprasSection'
        );


    const moduleSection =
        document.getElementById(
            'moduleSection'
        );


    const btnNuevaCompra =
        document.getElementById(
            'btnNuevaCompra'
        );


    const buscarCompra =
        document.getElementById(
            'buscarCompra'
        );


    const btnBuscarCompra =
        document.getElementById(
            'btnBuscarCompra'
        );


    const btnRecargarCompras =
        document.getElementById(
            'btnRecargarCompras'
        );


    const comprasTableBody =
        document.getElementById(
            'comprasTableBody'
        );


    const totalComprasTabla =
        document.getElementById(
            'totalComprasTabla'
        );


    const comprasMessage =
        document.getElementById(
            'comprasMessage'
        );


    const compraStatCantidad =
        document.getElementById(
            'compraStatCantidad'
        );


    const compraStatTotal =
        document.getElementById(
            'compraStatTotal'
        );


    const compraStatProductos =
        document.getElementById(
            'compraStatProductos'
        );


    /* =====================================================
       NUEVA COMPRA
       ===================================================== */

    const compraModal =
        document.getElementById(
            'compraModal'
        );


    const compraForm =
        document.getElementById(
            'compraForm'
        );


    const proveedorCompra =
        document.getElementById(
            'proveedorCompra'
        );


    const metodoPagoCompra =
        document.getElementById(
            'metodoPagoCompra'
        );


    const productoCompra =
        document.getElementById(
            'productoCompra'
        );


    const cantidadCompra =
        document.getElementById(
            'cantidadCompra'
        );


    const costoCompra =
        document.getElementById(
            'costoCompra'
        );


    const btnAgregarProductoCompra =
        document.getElementById(
            'btnAgregarProductoCompra'
        );


    const detalleCompraBody =
        document.getElementById(
            'detalleCompraBody'
        );


    const subtotalCompra =
        document.getElementById(
            'subtotalCompra'
        );


    const igvCompra =
        document.getElementById(
            'igvCompra'
        );


    const totalCompra =
        document.getElementById(
            'totalCompra'
        );


    const compraFormMessage =
        document.getElementById(
            'compraFormMessage'
        );


    const btnGuardarCompra =
        document.getElementById(
            'btnGuardarCompra'
        );


    const btnCerrarCompraModal =
        document.getElementById(
            'btnCerrarCompraModal'
        );


    const btnCancelarCompra =
        document.getElementById(
            'btnCancelarCompra'
        );


    /* =====================================================
       DETALLE
       ===================================================== */

    const compraDetalleModal =
        document.getElementById(
            'compraDetalleModal'
        );


    const compraDetalleTitulo =
        document.getElementById(
            'compraDetalleTitulo'
        );


    const compraDetalleContenido =
        document.getElementById(
            'compraDetalleContenido'
        );


    const btnCerrarCompraDetalle =
        document.getElementById(
            'btnCerrarCompraDetalle'
        );


    const btnCerrarCompraDetalleAbajo =
        document.getElementById(
            'btnCerrarCompraDetalleAbajo'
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

                        comprasSection.classList.add(
                            'hidden'
                        );


                        if (
                            boton.dataset.section !==
                            'compras'
                        ) {

                            return;

                        }


                        moduleSection.classList.add(
                            'hidden'
                        );


                        comprasSection.classList.remove(
                            'hidden'
                        );


                        if (
                            document.getElementById(
                                'pageTitle'
                            )
                        ) {

                            document.getElementById(
                                'pageTitle'
                            ).textContent =
                                'Compras';

                        }


                        aplicarPermisos();


                        cargarCompras();

                    }
                );

            }
        );


    /* =====================================================
       PERMISOS

       ADMINISTRADOR: consultar y registrar
       CAJA: consultar
       ===================================================== */

    function aplicarPermisos() {

        const rol =
            usuarioActual?.rol || '';


        if (
            rol ===
            'ADMINISTRADOR'
        ) {

            btnNuevaCompra.classList.remove(
                'hidden'
            );

        } else {

            btnNuevaCompra.classList.add(
                'hidden'
            );

        }

    }


    /* =====================================================
       LISTAR COMPRAS
       ===================================================== */

    async function cargarCompras(
        buscar = ''
    ) {

        try {

            limpiarMensaje();


            comprasTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="9"
                        class="table-empty"
                    >
                        Cargando compras...
                    </td>

                </tr>
                `;


            const respuesta =
                await apiFetch(
                    '/compras'
                );


            comprasActuales =
                respuesta.compras || [];


            const texto =
                String(
                    buscar || ''
                )
                    .trim()
                    .toLowerCase();


            const filtradas =
                texto
                    ? comprasActuales.filter(
                        compra => {

                            return [
                                compra.id_compra,
                                compra.proveedor,
                                compra.ruc_documento,
                                compra.estado,
                                compra.usuario_registro
                            ]
                                .some(
                                    valor =>
                                        String(
                                            valor ?? ''
                                        )
                                            .toLowerCase()
                                            .includes(
                                                texto
                                            )
                                );

                        }
                    )
                    : comprasActuales;


            renderizarCompras(
                filtradas
            );


            actualizarEstadisticas(
                comprasActuales
            );


        } catch (error) {

            comprasTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="9"
                        class="table-empty"
                    >
                        No se pudieron cargar las compras.
                    </td>

                </tr>
                `;


            mostrarMensaje(
                error.message,
                'error'
            );

        }

    }


    /* =====================================================
       RENDER TABLA
       ===================================================== */

    function renderizarCompras(
        compras
    ) {

        totalComprasTabla.textContent =
            compras.length;


        if (
            compras.length ===
            0
        ) {

            comprasTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="9"
                        class="table-empty"
                    >
                        No se encontraron compras.
                    </td>

                </tr>
                `;


            return;

        }


        comprasTableBody.innerHTML =
            compras
                .map(
                    compra => {

                        return `
                            <tr>

                                <td>

                                    <strong>
                                        #${compra.id_compra}
                                    </strong>

                                </td>


                                <td>

                                    <strong>
                                        ${escaparHTML(
                                            compra.proveedor || ''
                                        )}
                                    </strong>

                                    <br>

                                    <small>
                                        ${escaparHTML(
                                            compra.ruc_documento || ''
                                        )}
                                    </small>

                                </td>


                                <td>
                                    ${formatearFecha(
                                        compra.fecha
                                    )}
                                </td>


                                <td>
                                    ${escaparHTML(
                                        compra.usuario_registro || '-'
                                    )}
                                </td>


                                <td>

                                    <strong>
                                        ${Number(
                                            compra.cantidad_productos || 0
                                        )}
                                    </strong>

                                </td>


                                <td>

                                    <strong>
                                        ${moneda(
                                            compra.total
                                        )}
                                    </strong>

                                </td>


                                <td>
                                    ${escaparHTML(
                                        compra.metodo_pago || 'EFECTIVO'
                                    )}
                                </td>


                                <td>

                                    <span class="badge badge-active">
                                        ${escaparHTML(
                                            compra.estado || ''
                                        )}
                                    </span>

                                </td>


                                <td>

                                    <button
                                        type="button"
                                        class="btn-table"
                                        data-ver-compra="${compra.id_compra}"
                                    >
                                        Ver detalle
                                    </button>

                                </td>

                            </tr>
                        `;

                    }
                )
                .join('');

    }


    /* =====================================================
       ESTADÍSTICAS
       ===================================================== */

    function actualizarEstadisticas(
        compras
    ) {

        compraStatCantidad.textContent =
            compras.length;


        const importe =
            compras.reduce(
                (
                    acumulado,
                    compra
                ) => {

                    return acumulado +
                        Number(
                            compra.total || 0
                        );

                },
                0
            );


        const productos =
            compras.reduce(
                (
                    acumulado,
                    compra
                ) => {

                    return acumulado +
                        Number(
                            compra.cantidad_productos || 0
                        );

                },
                0
            );


        compraStatTotal.textContent =
            moneda(
                importe
            );


        compraStatProductos.textContent =
            productos;

    }


    /* =====================================================
       BUSCADOR
       ===================================================== */

    btnBuscarCompra.addEventListener(
        'click',

        () => {

            cargarCompras(
                buscarCompra.value
            );

        }
    );


    buscarCompra.addEventListener(
        'keydown',

        event => {

            if (
                event.key ===
                'Enter'
            ) {

                cargarCompras(
                    buscarCompra.value
                );

            }

        }
    );


    btnRecargarCompras.addEventListener(
        'click',

        () => {

            buscarCompra.value =
                '';


            cargarCompras();

        }
    );


    /* =====================================================
       ABRIR NUEVA COMPRA
       ===================================================== */

    btnNuevaCompra.addEventListener(
        'click',

        async () => {

            try {

                await abrirNuevaCompra();


            } catch (error) {

                mostrarMensaje(
                    error.message,
                    'error'
                );

            }

        }
    );


    async function abrirNuevaCompra() {

        compraForm.reset();


        detalleNuevaCompra =
            [];


        cantidadCompra.value =
            1;


        metodoPagoCompra.value =
            'EFECTIVO';


        limpiarMensajeFormulario();


        const resultados =
            await Promise.all([

                apiFetch(
                    '/proveedores'
                ),

                apiFetch(
                    '/productos'
                )

            ]);


        proveedoresCompra =
            resultados[0].proveedores || [];


        productosCompra =
            resultados[1].productos || [];


        /* =================================================
           PROVEEDORES ACTIVOS
           ================================================= */

        proveedorCompra.innerHTML =
            `
            <option value="">
                Seleccione un proveedor...
            </option>
            ` +
            proveedoresCompra
                .filter(
                    proveedor =>
                        Boolean(
                            proveedor.estado
                        )
                )
                .map(
                    proveedor => {

                        return `
                            <option
                                value="${proveedor.id_proveedor}"
                            >
                                ${escaparHTML(
                                    proveedor.ruc_documento || ''
                                )}
                                -
                                ${escaparHTML(
                                    proveedor.razon_social || ''
                                )}
                            </option>
                        `;

                    }
                )
                .join('');


        /* =================================================
           PRODUCTOS ACTIVOS
           ================================================= */

        productoCompra.innerHTML =
            `
            <option value="">
                Seleccione un producto...
            </option>
            ` +
            productosCompra
                .filter(
                    producto =>
                        Boolean(
                            producto.estado
                        )
                )
                .map(
                    producto => {

                        return `
                            <option
                                value="${producto.id_producto}"
                            >
                                ${escaparHTML(
                                    producto.codigo || ''
                                )}
                                -
                                ${escaparHTML(
                                    producto.nombre || ''
                                )}
                                |
                                Stock actual:
                                ${Number(
                                    producto.stock || 0
                                )}
                            </option>
                        `;

                    }
                )
                .join('');


        renderizarDetalleNuevaCompra();


        compraModal.classList.remove(
            'hidden'
        );

    }


    /* =====================================================
       AGREGAR PRODUCTO
       ===================================================== */

    btnAgregarProductoCompra.addEventListener(
        'click',

        () => {

            limpiarMensajeFormulario();


            const idProducto =
                Number(
                    productoCompra.value
                );


            const cantidad =
                Number(
                    cantidadCompra.value
                );


            const costo =
                Number(
                    costoCompra.value
                );


            if (
                !Number.isInteger(
                    idProducto
                ) ||
                idProducto <= 0
            ) {

                mostrarMensajeFormulario(
                    'Seleccione un producto.',
                    'error'
                );

                return;

            }


            if (
                !Number.isInteger(
                    cantidad
                ) ||
                cantidad <= 0
            ) {

                mostrarMensajeFormulario(
                    'La cantidad debe ser un número entero mayor a 0.',
                    'error'
                );

                return;

            }


            if (
                !Number.isFinite(
                    costo
                ) ||
                costo <= 0
            ) {

                mostrarMensajeFormulario(
                    'Ingrese un costo unitario válido.',
                    'error'
                );

                return;

            }


            const producto =
                productosCompra.find(
                    item =>
                        Number(
                            item.id_producto
                        ) ===
                        idProducto
                );


            if (
                !producto
            ) {

                mostrarMensajeFormulario(
                    'Producto no encontrado.',
                    'error'
                );

                return;

            }


            const existente =
                detalleNuevaCompra.find(
                    item =>
                        Number(
                            item.id_producto
                        ) ===
                        idProducto
                );


            if (
                existente
            ) {

                mostrarMensajeFormulario(
                    'Este producto ya fue agregado. Elimínelo y vuelva a agregarlo si desea cambiar la cantidad.',
                    'error'
                );

                return;

            }


            detalleNuevaCompra.push({

                id_producto:
                    producto.id_producto,

                codigo:
                    producto.codigo,

                nombre:
                    producto.nombre,

                stock_actual:
                    Number(
                        producto.stock || 0
                    ),

                cantidad,

                costo_unitario:
                    costo

            });


            productoCompra.value =
                '';


            cantidadCompra.value =
                1;


            costoCompra.value =
                '';


            renderizarDetalleNuevaCompra();

        }
    );


    /* =====================================================
       DETALLE DE NUEVA COMPRA
       ===================================================== */

    function renderizarDetalleNuevaCompra() {

        if (
            detalleNuevaCompra.length ===
            0
        ) {

            detalleCompraBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="7"
                        class="table-empty"
                    >
                        Agregue productos a la compra.
                    </td>

                </tr>
                `;

        } else {

            detalleCompraBody.innerHTML =
                detalleNuevaCompra
                    .map(
                        item => {

                            const subtotal =
                                Number(
                                    item.cantidad
                                ) *
                                Number(
                                    item.costo_unitario
                                );


                            return `
                                <tr>

                                    <td>

                                        <strong>
                                            ${escaparHTML(
                                                item.codigo
                                            )}
                                        </strong>

                                    </td>


                                    <td>
                                        ${escaparHTML(
                                            item.nombre
                                        )}
                                    </td>


                                    <td>
                                        ${item.stock_actual}
                                    </td>


                                    <td>
                                        ${item.cantidad}
                                    </td>


                                    <td>
                                        ${moneda(
                                            item.costo_unitario
                                        )}
                                    </td>


                                    <td>

                                        <strong>
                                            ${moneda(
                                                subtotal
                                            )}
                                        </strong>

                                    </td>


                                    <td>

                                        <button
                                            type="button"
                                            class="btn-danger"
                                            data-quitar-producto-compra="${item.id_producto}"
                                        >
                                            Quitar
                                        </button>

                                    </td>

                                </tr>
                            `;

                        }
                    )
                    .join('');

        }


        actualizarTotales();

    }


    detalleCompraBody.addEventListener(
        'click',

        event => {

            const boton =
                event.target.closest(
                    '[data-quitar-producto-compra]'
                );


            if (
                !boton
            ) {

                return;

            }


            const id =
                Number(
                    boton.dataset.quitarProductoCompra
                );


            detalleNuevaCompra =
                detalleNuevaCompra.filter(
                    item =>
                        Number(
                            item.id_producto
                        ) !==
                        id
                );


            renderizarDetalleNuevaCompra();

        }
    );


    /* =====================================================
       TOTALES
       ===================================================== */

    function actualizarTotales() {

        const subtotal =
            detalleNuevaCompra.reduce(
                (
                    acumulado,
                    item
                ) => {

                    return acumulado +
                        (
                            Number(
                                item.cantidad
                            ) *
                            Number(
                                item.costo_unitario
                            )
                        );

                },
                0
            );


        const igv =
            subtotal *
            0.18;


        const total =
            subtotal +
            igv;


        subtotalCompra.textContent =
            moneda(
                subtotal
            );


        igvCompra.textContent =
            moneda(
                igv
            );


        totalCompra.textContent =
            moneda(
                total
            );

    }


    /* =====================================================
       REGISTRAR COMPRA
       ===================================================== */

    compraForm.addEventListener(
        'submit',

        async event => {

            event.preventDefault();


            limpiarMensajeFormulario();


            const idProveedor =
                Number(
                    proveedorCompra.value
                );


            if (
                !Number.isInteger(
                    idProveedor
                ) ||
                idProveedor <= 0
            ) {

                mostrarMensajeFormulario(
                    'Seleccione un proveedor.',
                    'error'
                );

                return;

            }


            if (
                detalleNuevaCompra.length ===
                0
            ) {

                mostrarMensajeFormulario(
                    'Debe agregar por lo menos un producto.',
                    'error'
                );

                return;

            }


            /*
             * Este es el contrato del backend:
             *
             * {
             *   id_proveedor,
             *   productos: [
             *     {
             *       id_producto,
             *       cantidad,
             *       costo_unitario
             *     }
             *   ]
             * }
             */

            const datos = {

                id_proveedor:
                    idProveedor,

                metodo_pago:
                    metodoPagoCompra.value,

                productos:
                    detalleNuevaCompra.map(
                        item => ({

                            id_producto:
                                item.id_producto,

                            cantidad:
                                item.cantidad,

                            costo_unitario:
                                item.costo_unitario

                        })
                    )

            };


            try {

                btnGuardarCompra.disabled =
                    true;


                btnGuardarCompra.textContent =
                    'Registrando...';


                const respuesta =
                    await apiFetch(
                        '/compras',
                        {
                            method:
                                'POST',

                            body:
                                JSON.stringify(
                                    datos
                                )
                        }
                    );


                const idCompra =
                    respuesta.compra
                        ?.id_compra;


                cerrarCompraModal();


                await cargarCompras();


                mostrarMensaje(
                    idCompra
                        ? `Compra #${idCompra} registrada correctamente. El stock fue actualizado.${respuesta.compra?.registrado_en_caja ? ' Egreso registrado en Caja.' : ' Compra registrada a crédito.'}`
                        : 'Compra registrada correctamente. El stock fue actualizado.',
                    'success'
                );


                if (
                    typeof cargarDashboard ===
                    'function'
                ) {

                    cargarDashboard();

                }


            } catch (error) {

                mostrarMensajeFormulario(
                    error.message,
                    'error'
                );


            } finally {

                btnGuardarCompra.disabled =
                    false;


                btnGuardarCompra.textContent =
                    'Registrar compra';

            }

        }
    );


    /* =====================================================
       VER DETALLE
       ===================================================== */

    comprasTableBody.addEventListener(
        'click',

        event => {

            const boton =
                event.target.closest(
                    '[data-ver-compra]'
                );


            if (
                !boton
            ) {

                return;

            }


            verCompra(
                Number(
                    boton.dataset.verCompra
                )
            );

        }
    );


    async function verCompra(
        id
    ) {

        try {

            const respuesta =
                await apiFetch(
                    `/compras/${id}`
                );


            const compra =
                respuesta.compra;


            if (
                !compra
            ) {

                throw new Error(
                    'No se encontró la compra.'
                );

            }


            const detalle =
                Array.isArray(
                    compra.detalle
                )
                    ? compra.detalle
                    : [];


            compraDetalleTitulo.textContent =
                `Compra #${compra.id_compra}`;


            compraDetalleContenido.innerHTML =
                `
                <div
                    style="
                        display: grid;
                        grid-template-columns:
                            repeat(2, minmax(0, 1fr));
                        gap: 16px;
                        margin-bottom: 22px;
                    "
                >

                    <div>

                        <small>
                            Proveedor
                        </small>

                        <br>

                        <strong>
                            ${escaparHTML(
                                compra.proveedor || ''
                            )}
                        </strong>

                    </div>


                    <div>

                        <small>
                            RUC / Documento
                        </small>

                        <br>

                        <strong>
                            ${escaparHTML(
                                compra.ruc_documento || ''
                            )}
                        </strong>

                    </div>


                    <div>

                        <small>
                            Fecha
                        </small>

                        <br>

                        <strong>
                            ${formatearFecha(
                                compra.fecha
                            )}
                        </strong>

                    </div>


                    <div>

                        <small>
                            Registrado por
                        </small>

                        <br>

                        <strong>
                            ${escaparHTML(
                                compra.usuario_registro || '-'
                            )}
                        </strong>

                    </div>


                    <div>

                        <small>
                            Método de pago
                        </small>

                        <br>

                        <strong>
                            ${escaparHTML(
                                compra.metodo_pago || 'EFECTIVO'
                            )}
                        </strong>

                    </div>


                    <div>

                        <small>
                            Estado
                        </small>

                        <br>

                        <span class="badge badge-active">
                            ${escaparHTML(
                                compra.estado || ''
                            )}
                        </span>

                    </div>

                </div>


                <div class="table-container">

                    <table>

                        <thead>

                            <tr>
                                <th>Código</th>
                                <th>Producto</th>
                                <th>Cantidad</th>
                                <th>Costo unitario</th>
                                <th>Subtotal</th>
                            </tr>

                        </thead>


                        <tbody>

                            ${
                                detalle.length > 0
                                    ? detalle
                                        .map(
                                            item => {

                                                return `
                                                    <tr>

                                                        <td>
                                                            ${escaparHTML(
                                                                item.codigo || ''
                                                            )}
                                                        </td>


                                                        <td>
                                                            ${escaparHTML(
                                                                item.producto || ''
                                                            )}
                                                        </td>


                                                        <td>
                                                            ${Number(
                                                                item.cantidad || 0
                                                            )}
                                                        </td>


                                                        <td>
                                                            ${moneda(
                                                                item.costo_unitario
                                                            )}
                                                        </td>


                                                        <td>

                                                            <strong>
                                                                ${moneda(
                                                                    item.subtotal
                                                                )}
                                                            </strong>

                                                        </td>

                                                    </tr>
                                                `;

                                            }
                                        )
                                        .join('')

                                    : `
                                        <tr>

                                            <td
                                                colspan="5"
                                                class="table-empty"
                                            >
                                                La compra no tiene detalle.
                                            </td>

                                        </tr>
                                      `
                            }

                        </tbody>

                    </table>

                </div>


                <div
                    style="
                        display: flex;
                        justify-content: flex-end;
                        margin-top: 20px;
                    "
                >

                    <div
                        style="
                            width: 330px;
                            padding: 16px;
                            border: 1px solid #e2e8f0;
                            border-radius: 10px;
                            background: #f8fafc;
                        "
                    >

                        <div class="summary-item">

                            <span>
                                Subtotal
                            </span>

                            <strong>
                                ${moneda(
                                    compra.subtotal
                                )}
                            </strong>

                        </div>


                        <div class="summary-item">

                            <span>
                                IGV 18%
                            </span>

                            <strong>
                                ${moneda(
                                    compra.igv
                                )}
                            </strong>

                        </div>


                        <div class="summary-item">

                            <span>
                                Total
                            </span>

                            <strong
                                style="font-size: 19px;"
                            >
                                ${moneda(
                                    compra.total
                                )}
                            </strong>

                        </div>

                    </div>

                </div>
                `;


            compraDetalleModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensaje(
                error.message,
                'error'
            );

        }

    }


    /* =====================================================
       CERRAR MODAL COMPRA
       ===================================================== */

    function cerrarCompraModal() {

        compraModal.classList.add(
            'hidden'
        );


        compraForm.reset();


        detalleNuevaCompra =
            [];


        renderizarDetalleNuevaCompra();


        limpiarMensajeFormulario();

    }


    btnCerrarCompraModal.addEventListener(
        'click',
        cerrarCompraModal
    );


    btnCancelarCompra.addEventListener(
        'click',
        cerrarCompraModal
    );


    compraModal.addEventListener(
        'click',

        event => {

            if (
                event.target ===
                compraModal
            ) {

                cerrarCompraModal();

            }

        }
    );


    /* =====================================================
       CERRAR DETALLE
       ===================================================== */

    function cerrarDetalleCompra() {

        compraDetalleModal.classList.add(
            'hidden'
        );

    }


    btnCerrarCompraDetalle.addEventListener(
        'click',
        cerrarDetalleCompra
    );


    btnCerrarCompraDetalleAbajo.addEventListener(
        'click',
        cerrarDetalleCompra
    );


    compraDetalleModal.addEventListener(
        'click',

        event => {

            if (
                event.target ===
                compraDetalleModal
            ) {

                cerrarDetalleCompra();

            }

        }
    );


    /* =====================================================
       MENSAJES
       ===================================================== */

    function mostrarMensaje(
        mensaje,
        tipo
    ) {

        comprasMessage.textContent =
            mensaje;


        comprasMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensaje() {

        comprasMessage.textContent =
            '';


        comprasMessage.className =
            'module-message hidden';

    }


    function mostrarMensajeFormulario(
        mensaje,
        tipo
    ) {

        compraFormMessage.textContent =
            mensaje;


        compraFormMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensajeFormulario() {

        compraFormMessage.textContent =
            '';


        compraFormMessage.className =
            'module-message hidden';

    }

})();
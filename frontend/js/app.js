/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   FRONTEND PRINCIPAL - APF2
   ========================================================= */

const API = '/api';

let token =
    localStorage.getItem('dmv_token');

let usuarioActual =
    JSON.parse(
        localStorage.getItem('dmv_usuario') || 'null'
    );

let clientesActuales = [];
let productosActuales = [];
let categoriasActuales = [];
let cotizacionesActuales = [];
let ventasActuales = [];
let serviciosActuales = [];
let tecnicosActuales = [];
let productosCobroServicio = [];
let itemsCobroServicio = [];
let contadorItemCobroServicio = 0;

let usuariosActuales = [];
let rolesUsuariosActuales = [];

let itemsCotizacion = [];
let ventaSeleccionada = null;


/* =========================================================
   UTILIDAD DOM
   ========================================================= */

function $(id) {

    return document.getElementById(id);

}



/* =========================================================
   CREAR SECCIÓN USUARIOS Y ROLES
   ========================================================= */

function crearEstructuraUsuarios() {

    if ($('usuariosSection')) {
        return;
    }


    $('moduleSection').insertAdjacentHTML(
        'beforebegin',
        `
        <section
            id="usuariosSection"
            class="page-section hidden"
        >

            <div class="module-header">

                <div>
                    <span class="section-label">
                        SEGURIDAD Y ACCESOS
                    </span>

                    <h1>Usuarios y Roles</h1>

                    <p>
                        Administración de cuentas, roles,
                        estados y contraseñas del sistema.
                    </p>
                </div>


                <button
                    id="btnNuevoUsuario"
                    class="btn-primary"
                >
                    + Nuevo usuario
                </button>

            </div>


            <div class="module-card">

                <div class="table-toolbar">

                    <div class="search-wrapper">

                        <input
                            type="text"
                            id="buscarUsuario"
                            placeholder="Buscar por usuario, nombre, correo o rol..."
                        >

                        <button
                            id="btnBuscarUsuario"
                            class="btn-secondary"
                        >
                            Buscar
                        </button>

                    </div>


                    <button
                        id="btnRecargarUsuarios"
                        class="btn-light"
                    >
                        Actualizar
                    </button>

                </div>


                <div
                    id="usuariosMessage"
                    class="module-message hidden"
                ></div>


                <div class="table-container">

                    <table>

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Usuario</th>
                                <th>Nombre</th>
                                <th>Correo</th>
                                <th>Rol</th>
                                <th>Estado</th>
                                <th>Registro</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>


                        <tbody id="usuariosTableBody">

                            <tr>
                                <td
                                    colspan="8"
                                    class="table-empty"
                                >
                                    Cargando usuarios...
                                </td>
                            </tr>

                        </tbody>

                    </table>

                </div>


                <div class="table-footer">
                    Total:
                    <strong id="totalUsuariosTabla">
                        0
                    </strong>
                    usuario(s)
                </div>

            </div>

        </section>
        `
    );


    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="usuarioModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 760px;"
            >

                <div class="modal-header">

                    <div>
                        <span class="section-label">
                            CUENTA DE ACCESO
                        </span>

                        <h2 id="usuarioModalTitle">
                            Nuevo usuario
                        </h2>
                    </div>


                    <button
                        type="button"
                        id="btnCerrarUsuarioModal"
                        class="modal-close"
                    >
                        ×
                    </button>

                </div>


                <form id="usuarioForm">

                    <input
                        type="hidden"
                        id="usuarioId"
                    >


                    <div class="form-grid">

                        <div class="form-group">

                            <label for="nombresUsuario">
                                Nombres
                            </label>

                            <input
                                id="nombresUsuario"
                                type="text"
                                maxlength="100"
                                required
                            >

                        </div>


                        <div class="form-group">

                            <label for="apellidosUsuario">
                                Apellidos
                            </label>

                            <input
                                id="apellidosUsuario"
                                type="text"
                                maxlength="100"
                                required
                            >

                        </div>


                        <div class="form-group">

                            <label for="correoUsuario">
                                Correo
                            </label>

                            <input
                                id="correoUsuario"
                                type="email"
                                maxlength="150"
                            >

                        </div>


                        <div class="form-group">

                            <label for="loginUsuario">
                                Usuario
                            </label>

                            <input
                                id="loginUsuario"
                                type="text"
                                maxlength="80"
                                autocomplete="off"
                                required
                            >

                        </div>


                        <div class="form-group">

                            <label for="rolUsuario">
                                Rol
                            </label>

                            <select
                                id="rolUsuario"
                                required
                            >
                                <option value="">
                                    Seleccione...
                                </option>
                            </select>

                        </div>


                        <div
                            id="passwordUsuarioGrupo"
                            class="form-group"
                        >

                            <label for="passwordUsuario">
                                Contraseña inicial
                            </label>

                            <input
                                id="passwordUsuario"
                                type="password"
                                minlength="8"
                                autocomplete="new-password"
                            >

                        </div>

                    </div>


                    <div
                        id="usuarioFormMessage"
                        class="module-message hidden"
                        style="margin-left: 0; margin-right: 0;"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarUsuario"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            id="btnGuardarUsuario"
                            class="btn-primary"
                        >
                            Guardar usuario
                        </button>

                    </div>

                </form>

            </div>

        </div>


        <div
            id="usuarioPasswordModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 540px;"
            >

                <div class="modal-header">

                    <div>
                        <span class="section-label">
                            SEGURIDAD
                        </span>

                        <h2>
                            Restablecer contraseña
                        </h2>
                    </div>


                    <button
                        type="button"
                        id="btnCerrarPasswordUsuario"
                        class="modal-close"
                    >
                        ×
                    </button>

                </div>


                <form id="usuarioPasswordForm">

                    <input
                        type="hidden"
                        id="usuarioPasswordId"
                    >


                    <p
                        id="usuarioPasswordNombre"
                        style="
                            margin-bottom: 18px;
                            color: #64748b;
                            font-size: 13px;
                        "
                    ></p>


                    <div class="form-group">

                        <label for="nuevaPasswordUsuario">
                            Nueva contraseña
                        </label>

                        <input
                            id="nuevaPasswordUsuario"
                            type="password"
                            minlength="8"
                            autocomplete="new-password"
                            required
                        >

                    </div>


                    <div class="form-group">

                        <label for="confirmarPasswordUsuario">
                            Confirmar contraseña
                        </label>

                        <input
                            id="confirmarPasswordUsuario"
                            type="password"
                            minlength="8"
                            autocomplete="new-password"
                            required
                        >

                    </div>


                    <div
                        id="usuarioPasswordMessage"
                        class="module-message hidden"
                        style="margin-left: 0; margin-right: 0;"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarPasswordUsuario"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            class="btn-primary"
                        >
                            Restablecer
                        </button>

                    </div>

                </form>

            </div>

        </div>
        `
    );

}


/* =========================================================
   CREAR SECCIÓN PRODUCTOS
   ========================================================= */

function crearEstructuraProductos() {

    if ($('productosSection')) {
        return;
    }

    $('moduleSection').insertAdjacentHTML(
        'beforebegin',
        `
        <section
            id="productosSection"
            class="page-section hidden"
        >

            <div class="module-header">

                <div>
                    <span class="section-label">
                        INVENTARIO
                    </span>

                    <h1>Productos</h1>

                    <p>
                        Gestión del catálogo, categorías,
                        precios y existencias.
                    </p>
                </div>


                <button
                    id="btnNuevoProducto"
                    class="btn-primary"
                >
                    + Nuevo producto
                </button>

            </div>


            <div
                id="stockAlertasResumen"
                class="module-message hidden"
                style="margin-bottom: 18px;"
            ></div>


            <div class="module-card">

                <div class="table-toolbar">

                    <div class="search-wrapper">

                        <input
                            type="text"
                            id="buscarProducto"
                            placeholder="Buscar por código, producto o categoría..."
                        >

                        <button
                            id="btnBuscarProducto"
                            class="btn-secondary"
                        >
                            Buscar
                        </button>

                    </div>


                    <button
                        id="btnRecargarProductos"
                        class="btn-light"
                    >
                        Actualizar
                    </button>

                </div>


                <div
                    id="productosMessage"
                    class="module-message hidden"
                ></div>


                <div class="table-container">

                    <table>

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Código</th>
                                <th>Producto</th>
                                <th>Categoría</th>
                                <th>Precio</th>
                                <th>Stock</th>
                                <th>Mínimo</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>


                        <tbody id="productosTableBody">

                            <tr>
                                <td
                                    colspan="9"
                                    class="table-empty"
                                >
                                    Cargando productos...
                                </td>
                            </tr>

                        </tbody>

                    </table>

                </div>


                <div class="table-footer">
                    Total:
                    <strong id="totalProductosTabla">
                        0
                    </strong>
                    producto(s)
                </div>

            </div>

        </section>
        `
    );


    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="productoModal"
            class="modal-overlay hidden"
        >

            <div class="modal-card">

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            INVENTARIO
                        </span>

                        <h2 id="productoModalTitle">
                            Nuevo producto
                        </h2>

                    </div>


                    <button
                        type="button"
                        id="btnCerrarProductoModal"
                        class="modal-close"
                    >
                        ×
                    </button>

                </div>


                <form id="productoForm">

                    <input
                        type="hidden"
                        id="productoId"
                    >


                    <div class="form-grid">

                        <div class="form-group">

                            <label for="categoriaProducto">
                                Categoría
                            </label>

                            <select
                                id="categoriaProducto"
                                required
                            >
                                <option value="">
                                    Seleccione...
                                </option>
                            </select>

                        </div>


                        <div class="form-group">

                            <label for="codigoProducto">
                                Código
                            </label>

                            <input
                                type="text"
                                id="codigoProducto"
                                required
                            >

                        </div>


                        <div class="form-group full-column">

                            <label for="nombreProducto">
                                Nombre
                            </label>

                            <input
                                type="text"
                                id="nombreProducto"
                                required
                            >

                        </div>


                        <div class="form-group full-column">

                            <label for="descripcionProducto">
                                Descripción
                            </label>

                            <input
                                type="text"
                                id="descripcionProducto"
                            >

                        </div>


                        <div class="form-group">

                            <label for="precioProducto">
                                Precio
                            </label>

                            <input
                                type="number"
                                id="precioProducto"
                                min="0"
                                step="0.01"
                                required
                            >

                        </div>


                        <div class="form-group">

                            <label for="stockProducto">
                                Stock
                            </label>

                            <input
                                type="number"
                                id="stockProducto"
                                min="0"
                                step="1"
                                required
                            >

                        </div>


                        <div class="form-group">

                            <label for="stockMinimoProducto">
                                Stock mínimo
                            </label>

                            <input
                                type="number"
                                id="stockMinimoProducto"
                                min="0"
                                step="1"
                                value="5"
                                required
                            >

                            <small style="color:#64748b;">
                                Genera una alerta cuando el stock llega a este valor.
                            </small>

                        </div>

                    </div>


                    <div
                        id="productoFormMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarProducto"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            id="btnGuardarProducto"
                            class="btn-primary"
                        >
                            Guardar producto
                        </button>

                    </div>

                </form>

            </div>

        </div>
        `
    );

}


/* =========================================================
   CREAR SECCIÓN COTIZACIONES
   ========================================================= */

function crearEstructuraCotizaciones() {

    if ($('cotizacionesSection')) {
        return;
    }


    $('moduleSection').insertAdjacentHTML(
        'beforebegin',
        `
        <section
            id="cotizacionesSection"
            class="page-section hidden"
        >

            <div class="module-header">

                <div>

                    <span class="section-label">
                        GESTIÓN COMERCIAL
                    </span>

                    <h1>Cotizaciones</h1>

                    <p>
                        Creación, aprobación y conversión
                        de cotizaciones en ventas.
                    </p>

                </div>


                <button
                    id="btnNuevaCotizacion"
                    class="btn-primary"
                >
                    + Nueva cotización
                </button>

            </div>


            <div class="module-card">

                <div class="table-toolbar">

                    <div class="search-wrapper">

                        <input
                            type="text"
                            id="buscarCotizacion"
                            placeholder="Buscar por ID, cliente, documento o estado..."
                        >

                        <button
                            id="btnBuscarCotizacion"
                            class="btn-secondary"
                        >
                            Buscar
                        </button>

                    </div>


                    <button
                        id="btnRecargarCotizaciones"
                        class="btn-light"
                    >
                        Actualizar
                    </button>

                </div>


                <div
                    id="cotizacionesMessage"
                    class="module-message hidden"
                ></div>


                <div class="table-container">

                    <table>

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Cliente</th>
                                <th>Fecha</th>
                                <th>Subtotal</th>
                                <th>IGV</th>
                                <th>Total</th>
                                <th>Vigencia</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>


                        <tbody id="cotizacionesTableBody"></tbody>

                    </table>

                </div>


                <div class="table-footer">
                    Total:
                    <strong id="totalCotizacionesTabla">
                        0
                    </strong>
                    cotización(es)
                </div>

            </div>

        </section>
        `
    );


    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="cotizacionModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 900px;"
            >

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            COTIZACIONES
                        </span>

                        <h2>Nueva cotización</h2>

                    </div>


                    <button
                        type="button"
                        id="btnCerrarCotizacionModal"
                        class="modal-close"
                    >
                        ×
                    </button>

                </div>


                <form id="cotizacionForm">

                    <div class="form-group">

                        <label for="clienteCotizacion">
                            Cliente
                        </label>

                        <select
                            id="clienteCotizacion"
                            required
                        >
                            <option value="">
                                Seleccione un cliente...
                            </option>
                        </select>

                    </div>


                    <div
                        style="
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
                                grid-template-columns: 1fr 130px auto;
                                gap: 10px;
                                margin-top: 12px;
                                align-items: end;
                            "
                        >

                            <div class="form-group">

                                <label for="productoCotizacion">
                                    Producto
                                </label>

                                <select id="productoCotizacion">
                                    <option value="">
                                        Seleccione...
                                    </option>
                                </select>

                            </div>


                            <div class="form-group">

                                <label for="cantidadCotizacion">
                                    Cantidad
                                </label>

                                <input
                                    type="number"
                                    id="cantidadCotizacion"
                                    min="1"
                                    step="1"
                                    value="1"
                                >

                            </div>


                            <div class="form-group">

                                <button
                                    type="button"
                                    id="btnAgregarProductoCotizacion"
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
                                    <th>Precio</th>
                                    <th>Cantidad</th>
                                    <th>Subtotal</th>
                                    <th></th>
                                </tr>
                            </thead>


                            <tbody id="detalleCotizacionBody"></tbody>

                        </table>

                    </div>


                    <div
                        style="
                            display: flex;
                            justify-content: flex-end;
                            margin-top: 18px;
                        "
                    >

                        <div
                            style="
                                width: 320px;
                                padding: 16px;
                                border: 1px solid #e2e8f0;
                                border-radius: 10px;
                                background: #f8fafc;
                            "
                        >

                            <div class="summary-item">
                                <span>Subtotal</span>
                                <strong id="subtotalCotizacion">
                                    S/ 0.00
                                </strong>
                            </div>


                            <div class="summary-item">
                                <span>IGV 18%</span>
                                <strong id="igvCotizacion">
                                    S/ 0.00
                                </strong>
                            </div>


                            <div class="summary-item">
                                <span>Total</span>
                                <strong
                                    id="totalCotizacion"
                                    style="font-size: 18px;"
                                >
                                    S/ 0.00
                                </strong>
                            </div>

                        </div>

                    </div>


                    <div class="form-grid" style="margin-top:18px;">

                        <div class="form-group">
                            <label for="validezCotizacion">Vigencia (días)</label>
                            <input type="number" id="validezCotizacion" min="1" max="90" step="1" value="15" required>
                            <small style="color:#64748b;">La fecha de vencimiento se calcula automáticamente.</small>
                        </div>

                        <div class="form-group full-column">
                            <label for="observacionesCotizacion">Observaciones</label>
                            <textarea id="observacionesCotizacion" maxlength="1000" rows="3" placeholder="Ej.: Entrega coordinada con el cliente."></textarea>
                        </div>

                        <div class="form-group full-column">
                            <label for="condicionesCotizacion">Condiciones comerciales</label>
                            <textarea id="condicionesCotizacion" maxlength="1000" rows="3" placeholder="Ej.: Sujeto a disponibilidad de stock. Forma de pago según coordinación."></textarea>
                        </div>

                    </div>


                    <div
                        id="cotizacionFormMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarCotizacion"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            id="btnGuardarCotizacion"
                            class="btn-primary"
                        >
                            Registrar cotización
                        </button>

                    </div>

                </form>

            </div>

        </div>


        <div
            id="cotizacionDetalleModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 850px;"
            >

                <div class="modal-header">

                    <div>
                        <span class="section-label">
                            DETALLE
                        </span>

                        <h2 id="detalleCotizacionTitulo">
                            Cotización
                        </h2>
                    </div>


                    <button
                        id="btnCerrarDetalleCotizacion"
                        class="modal-close"
                    >
                        ×
                    </button>

                </div>


                <div id="detalleCotizacionContenido"></div>


                <div class="modal-actions">

                    <button
                        id="btnCerrarDetalleCotizacionAbajo"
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


/* =========================================================
   CREAR SECCIÓN VENTAS
   ========================================================= */

function crearEstructuraVentas() {

    if ($('ventasSection')) {
        return;
    }


    $('moduleSection').insertAdjacentHTML(
        'beforebegin',
        `
        <section
            id="ventasSection"
            class="page-section hidden"
        >

            <div class="module-header">

                <div>

                    <span class="section-label">
                        GESTIÓN COMERCIAL
                    </span>

                    <h1>Ventas</h1>

                    <p>
                        Historial de ventas y comprobantes.
                    </p>

                </div>


                <button
                    id="btnIrCotizaciones"
                    class="btn-primary"
                >
                    + Nueva venta desde cotización
                </button>

            </div>


            <div class="module-card">

                <div class="table-toolbar">

                    <div class="search-wrapper">

                        <input
                            id="buscarVenta"
                            type="text"
                            placeholder="Buscar venta, cliente o cotización..."
                        >

                        <button
                            id="btnBuscarVenta"
                            class="btn-secondary"
                        >
                            Buscar
                        </button>

                    </div>


                    <button
                        id="btnRecargarVentas"
                        class="btn-light"
                    >
                        Actualizar
                    </button>

                </div>


                <div
                    id="ventasMessage"
                    class="module-message hidden"
                ></div>


                <div class="table-container">

                    <table>

                        <thead>
                            <tr>
                                <th>Venta</th>
                                <th>Origen</th>
                                <th>Referencia</th>
                                <th>Cliente</th>
                                <th>Fecha</th>
                                <th>Usuario</th>
                                <th>Total</th>
                                <th>Método</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>


                        <tbody id="ventasTableBody"></tbody>

                    </table>

                </div>


                <div class="table-footer">

                    Total:
                    <strong id="totalVentasTabla">
                        0
                    </strong>

                    &nbsp; | &nbsp;

                    Importe:
                    <strong id="importeVentasTabla">
                        S/ 0.00
                    </strong>

                </div>

            </div>

        </section>
        `
    );


    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="ventaDetalleModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 900px;"
            >

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            COMPROBANTE
                        </span>

                        <h2 id="ventaDetalleTitulo">
                            Venta
                        </h2>

                    </div>


                    <button
                        id="btnCerrarVentaDetalle"
                        class="modal-close"
                    >
                        ×
                    </button>

                </div>


                <div id="ventaDetalleContenido"></div>


                <div class="modal-actions">

                    <button
                        id="btnImprimirVenta"
                        class="btn-secondary"
                    >
                        Imprimir comprobante
                    </button>


                    <button
                        id="btnCerrarVentaDetalleAbajo"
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


/* =========================================================
   CREAR SERVICIOS TÉCNICOS
   ========================================================= */

function crearEstructuraServicios() {

    if ($('serviciosSection')) {
        return;
    }


    $('moduleSection').insertAdjacentHTML(
        'beforebegin',
        `
        <section
            id="serviciosSection"
            class="page-section hidden"
        >

            <div class="module-header">

                <div>

                    <span class="section-label">
                        SOPORTE TÉCNICO
                    </span>

                    <h1>
                        Servicios Técnicos
                    </h1>

                    <p>
                        Registro, asignación y seguimiento
                        de atenciones técnicas.
                    </p>

                </div>


                <button
                    id="btnNuevoServicio"
                    class="btn-primary"
                >
                    + Nuevo servicio
                </button>

            </div>


            <div class="stats">

                <article class="stat-card">

                    <div class="stat-icon">
                        🔧
                    </div>

                    <div>
                        <span>Total servicios</span>
                        <strong id="servicioStatTotal">
                            0
                        </strong>
                        <small>Registrados</small>
                    </div>

                </article>


                <article class="stat-card">

                    <div class="stat-icon">
                        ⏳
                    </div>

                    <div>
                        <span>Pendientes</span>
                        <strong id="servicioStatPendientes">
                            0
                        </strong>
                        <small>Por atender</small>
                    </div>

                </article>


                <article class="stat-card">

                    <div class="stat-icon">
                        ✅
                    </div>

                    <div>
                        <span>Finalizados</span>
                        <strong id="servicioStatFinalizados">
                            0
                        </strong>
                        <small>Completados</small>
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
                            id="buscarServicio"
                            type="text"
                            placeholder="Buscar por ID, cliente, descripción o estado..."
                        >

                        <button
                            id="btnBuscarServicio"
                            class="btn-secondary"
                        >
                            Buscar
                        </button>

                    </div>


                    <button
                        id="btnRecargarServicios"
                        class="btn-light"
                    >
                        Actualizar
                    </button>

                </div>


                <div
                    id="serviciosMessage"
                    class="module-message hidden"
                ></div>


                <div class="table-container">

                    <table>

                        <thead>

                            <tr>
                                <th>ID</th>
                                <th>Cliente</th>
                                <th>Descripción</th>
                                <th>Técnico</th>
                                <th>Registro</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>

                        </thead>


                        <tbody id="serviciosTableBody">

                            <tr>

                                <td
                                    colspan="7"
                                    class="table-empty"
                                >
                                    Cargando servicios...
                                </td>

                            </tr>

                        </tbody>

                    </table>

                </div>


                <div class="table-footer">

                    Total:
                    <strong id="totalServiciosTabla">
                        0
                    </strong>
                    servicio(s)

                </div>

            </div>

        </section>
        `
    );


    /* =====================================================
       NUEVO SERVICIO
       ===================================================== */

    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="servicioModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 700px;"
            >

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            SERVICIO TÉCNICO
                        </span>

                        <h2>
                            Registrar servicio
                        </h2>

                    </div>


                    <button
                        id="btnCerrarServicioModal"
                        class="modal-close"
                        type="button"
                    >
                        ×
                    </button>

                </div>


                <form id="servicioForm">

                    <div class="form-group">

                        <label for="clienteServicio">
                            Cliente
                        </label>

                        <select
                            id="clienteServicio"
                            required
                        >

                            <option value="">
                                Seleccione un cliente...
                            </option>

                        </select>

                    </div>


                    <div class="form-group">

                        <label for="descripcionServicio">
                            Descripción del servicio
                        </label>

                        <textarea
                            id="descripcionServicio"
                            rows="5"
                            required
                            style="
                                width: 100%;
                                padding: 12px;
                                border: 1px solid #d5dce6;
                                border-radius: 9px;
                                resize: vertical;
                                font-family: inherit;
                            "
                            placeholder="Describa el trabajo solicitado..."
                        ></textarea>

                    </div>


                    <div class="form-group">

                        <label for="observacionesServicio">
                            Observaciones
                        </label>

                        <textarea
                            id="observacionesServicio"
                            rows="3"
                            style="
                                width: 100%;
                                padding: 12px;
                                border: 1px solid #d5dce6;
                                border-radius: 9px;
                                resize: vertical;
                                font-family: inherit;
                            "
                            placeholder="Información adicional..."
                        ></textarea>

                    </div>


                    <div
                        id="servicioFormMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarServicio"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            id="btnGuardarServicio"
                            class="btn-primary"
                        >
                            Registrar servicio
                        </button>

                    </div>

                </form>

            </div>

        </div>
        `
    );


    /* =====================================================
       ASIGNAR TÉCNICO
       ===================================================== */

    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="asignarTecnicoModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 550px;"
            >

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            ASIGNACIÓN
                        </span>

                        <h2 id="asignarTecnicoTitulo">
                            Asignar técnico
                        </h2>

                    </div>


                    <button
                        id="btnCerrarAsignarTecnico"
                        class="modal-close"
                        type="button"
                    >
                        ×
                    </button>

                </div>


                <form id="asignarTecnicoForm">

                    <input
                        type="hidden"
                        id="servicioAsignarId"
                    >


                    <div class="form-group">

                        <label for="tecnicoServicio">
                            Técnico disponible
                        </label>

                        <select
                            id="tecnicoServicio"
                            required
                        >
                            <option value="">
                                Seleccione un técnico...
                            </option>
                        </select>

                    </div>


                    <div
                        id="asignarTecnicoMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarAsignarTecnico"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            id="btnGuardarAsignacion"
                            class="btn-primary"
                        >
                            Asignar técnico
                        </button>

                    </div>

                </form>

            </div>

        </div>
        `
    );


    /* =====================================================
       CAMBIAR ESTADO
       ===================================================== */

    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="estadoServicioModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 600px;"
            >

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            SEGUIMIENTO
                        </span>

                        <h2 id="estadoServicioTitulo">
                            Actualizar servicio
                        </h2>

                    </div>


                    <button
                        id="btnCerrarEstadoServicio"
                        class="modal-close"
                        type="button"
                    >
                        ×
                    </button>

                </div>


                <form id="estadoServicioForm">

                    <input
                        type="hidden"
                        id="estadoServicioId"
                    >


                    <div class="form-group">

                        <label for="nuevoEstadoServicio">
                            Nuevo estado
                        </label>

                        <select
                            id="nuevoEstadoServicio"
                            required
                        >
                            <option value="">
                                Seleccione...
                            </option>

                            <option value="EN PROCESO">
                                EN PROCESO
                            </option>

                            <option value="FINALIZADO">
                                FINALIZADO
                            </option>

                            <option value="CANCELADO">
                                CANCELADO
                            </option>
                        </select>

                    </div>


                    <div class="form-group">

                        <label for="observacionEstadoServicio">
                            Observaciones
                        </label>

                        <textarea
                            id="observacionEstadoServicio"
                            rows="4"
                            style="
                                width: 100%;
                                padding: 12px;
                                border: 1px solid #d5dce6;
                                border-radius: 9px;
                                resize: vertical;
                                font-family: inherit;
                            "
                            placeholder="Detalle del trabajo realizado..."
                        ></textarea>

                    </div>


                    <div
                        id="estadoServicioMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            id="btnCancelarEstadoServicio"
                            class="btn-light"
                        >
                            Cancelar
                        </button>


                        <button
                            type="submit"
                            id="btnGuardarEstadoServicio"
                            class="btn-primary"
                        >
                            Actualizar estado
                        </button>

                    </div>

                </form>

            </div>

        </div>
        `
    );


    /* =====================================================
       DETALLE
       ===================================================== */

    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div
            id="servicioDetalleModal"
            class="modal-overlay hidden"
        >

            <div
                class="modal-card"
                style="max-width: 800px;"
            >

                <div class="modal-header">

                    <div>

                        <span class="section-label">
                            DETALLE DEL SERVICIO
                        </span>

                        <h2 id="servicioDetalleTitulo">
                            Servicio
                        </h2>

                    </div>


                    <button
                        id="btnCerrarServicioDetalle"
                        class="modal-close"
                        type="button"
                    >
                        ×
                    </button>

                </div>


                <div id="servicioDetalleContenido"></div>


                <div class="modal-actions">

                    <button
                        id="btnCerrarServicioDetalleAbajo"
                        class="btn-light"
                        type="button"
                    >
                        Cerrar
                    </button>

                </div>

            </div>

        </div>
        `
    );


    /* =====================================================
       COBRAR SERVICIO / GENERAR VENTA
       ===================================================== */

    document.body.insertAdjacentHTML(
        'beforeend',
        `
        <div id="cobrarServicioModal" class="modal-overlay hidden">
            <div class="modal-card" style="max-width: 900px;">
                <div class="modal-header">
                    <div>
                        <span class="section-label">SERVICIO → VENTA → CAJA</span>
                        <h2 id="cobrarServicioTitulo">Cobrar servicio técnico</h2>
                    </div>
                    <button id="btnCerrarCobrarServicio" class="modal-close" type="button">×</button>
                </div>

                <form id="cobrarServicioForm">
                    <input type="hidden" id="cobrarServicioId">

                    <div id="cobrarServicioResumen" class="module-card" style="box-shadow:none;margin-bottom:16px;padding:16px;"></div>

                    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;">
                        <div class="form-group">
                            <label for="cobrarServicioPrecio">Valor del servicio sin IGV (S/)</label>
                            <input id="cobrarServicioPrecio" type="number" min="0.01" step="0.01" required placeholder="0.00">
                        </div>

                        <div class="form-group">
                            <label for="cobrarServicioMetodo">Método de pago</label>
                            <select id="cobrarServicioMetodo" required>
                                <option value="EFECTIVO">EFECTIVO</option>
                                <option value="YAPE">YAPE</option>
                                <option value="PLIN">PLIN</option>
                                <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                                <option value="TARJETA">TARJETA</option>
                                <option value="CREDITO">CRÉDITO</option>
                            </select>
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="cobrarServicioDescripcion">Descripción que aparecerá en la venta/comprobante</label>
                        <textarea id="cobrarServicioDescripcion" rows="3" maxlength="1000" style="width:100%;padding:12px;border:1px solid #d5dce6;border-radius:9px;resize:vertical;font-family:inherit;"></textarea>
                    </div>

                    <div class="module-card" style="box-shadow:none;padding:16px;margin:16px 0;">
                        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:12px;">
                            <div>
                                <strong>Repuestos o productos utilizados</strong>
                                <div><small>Opcional. Se descontarán del stock y quedarán registrados en Kardex.</small></div>
                            </div>
                            <button id="btnAgregarProductoServicio" type="button" class="btn-secondary">+ Agregar producto</button>
                        </div>

                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr><th>Producto</th><th>Stock</th><th>Cantidad</th><th></th></tr>
                                </thead>
                                <tbody id="cobrarServicioProductosBody">
                                    <tr><td colspan="4" class="table-empty">Sin productos adicionales.</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div id="cobrarServicioTotales" class="module-card" style="box-shadow:none;padding:16px;margin-bottom:16px;background:#f8fafc;">
                        Subtotal: <strong>S/ 0.00</strong> &nbsp; | &nbsp; IGV: <strong>S/ 0.00</strong> &nbsp; | &nbsp; Total: <strong>S/ 0.00</strong>
                    </div>

                    <div class="module-card" style="box-shadow:none;padding:16px;margin-bottom:16px;">
                        <strong>Registro comercial interno</strong>
                        <p style="margin:8px 0 12px;">La venta se registra en DMV. La emisión electrónica está desactivada por falta de autorización del titular. Los registros internos NO sustituyen una boleta o factura válida.</p>
                        <input id="cobrarServicioIrSunat" type="checkbox" style="display:none" disabled>
                    </div>

                    <div id="cobrarServicioMessage" class="module-message hidden"></div>

                    <div class="modal-actions">
                        <button id="btnCancelarCobrarServicio" type="button" class="btn-light">Cancelar</button>
                        <button id="btnConfirmarCobrarServicio" type="submit" class="btn-primary">Registrar cobro y venta</button>
                    </div>
                </form>
            </div>
        </div>
        `
    );

}



/* =========================================================
   CREAR SECCIÓN REPORTES
   ========================================================= */

function crearEstructuraReportes() {

    if ($('reportesSection')) {
        return;
    }

    $('moduleSection').insertAdjacentHTML(
        'beforebegin',
        `
        <section id="reportesSection" class="page-section hidden">

            <div class="module-header">
                <div>
                    <span class="section-label">ANÁLISIS Y CONTROL</span>
                    <h1>Reportes</h1>
                    <p>Indicadores comerciales, inventario, caja y servicios.</p>
                </div>

                <button id="btnActualizarReportes" class="btn-primary">
                    Actualizar reporte
                </button>
            </div>

            <div class="module-card" style="margin-bottom: 20px;">
                <div class="table-toolbar">
                    <div class="search-wrapper" style="display:flex; gap:10px; flex-wrap:wrap; align-items:end;">
                        <div class="form-group" style="margin:0;">
                            <label for="reporteDesde">Desde</label>
                            <input type="date" id="reporteDesde">
                        </div>
                        <div class="form-group" style="margin:0;">
                            <label for="reporteHasta">Hasta</label>
                            <input type="date" id="reporteHasta">
                        </div>
                        <button id="btnFiltrarReportes" class="btn-secondary">Consultar</button>
                        <button id="btnLimpiarReportes" class="btn-light">Limpiar</button>
                        <button id="btnExportarReporteExcel" class="btn-secondary">Exportar Excel</button>
                        <button id="btnExportarReportePdf" class="btn-secondary">Exportar PDF</button>
                    </div>
                </div>
                <div id="reportesMessage" class="module-message hidden"></div>
            </div>

            <div class="stats" style="margin-bottom:20px;">
                <article class="stat-card"><div class="stat-icon">💰</div><div><span>Ventas</span><strong id="repVentasTotal">S/ 0.00</strong><small id="repVentasCantidad">0 operación(es)</small></div></article>
                <article class="stat-card"><div class="stat-icon">🛒</div><div><span>Compras</span><strong id="repComprasTotal">S/ 0.00</strong><small id="repComprasCantidad">0 operación(es)</small></div></article>
                <article class="stat-card"><div class="stat-icon">💵</div><div><span>Balance caja</span><strong id="repBalanceCaja">S/ 0.00</strong><small id="repCajaDetalle">Ingresos S/ 0.00 | Egresos S/ 0.00</small></div></article>
                <article class="stat-card"><div class="stat-icon">⚠️</div><div><span>Stock bajo</span><strong id="repStockBajo">0</strong><small id="repStockTotal">0 unidades en inventario</small></div></article>
            </div>

            <div class="module-card" style="margin-bottom:20px;">
                <div class="module-header" style="margin-bottom:12px;"><div><h2>Productos más vendidos</h2></div></div>
                <div class="table-container"><table><thead><tr><th>Código</th><th>Producto</th><th>Cantidad</th><th>Importe</th></tr></thead><tbody id="repTopProductosBody"></tbody></table></div>
            </div>

            <div class="module-card" style="margin-bottom:20px;">
                <div class="module-header" style="margin-bottom:12px;"><div><h2>Productos con stock bajo</h2></div></div>
                <div class="table-container"><table><thead><tr><th>Código</th><th>Producto</th><th>Stock</th><th>Precio</th></tr></thead><tbody id="repStockBajoBody"></tbody></table></div>
            </div>

            <div class="module-card" style="margin-bottom:20px;">
                <div class="module-header" style="margin-bottom:12px;"><div><h2>Servicios por estado</h2></div></div>
                <div class="table-container"><table><thead><tr><th>Estado</th><th>Cantidad</th></tr></thead><tbody id="repServiciosBody"></tbody></table></div>
            </div>

            <div class="module-card" style="margin-bottom:20px;">
                <div class="module-header" style="margin-bottom:12px;"><div><h2>Ventas recientes</h2></div></div>
                <div class="table-container"><table><thead><tr><th>ID</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Estado</th></tr></thead><tbody id="repVentasBody"></tbody></table></div>
            </div>

            <div class="module-card">
                <div class="module-header" style="margin-bottom:12px;"><div><h2>Compras recientes</h2></div></div>
                <div class="table-container"><table><thead><tr><th>ID</th><th>Fecha</th><th>Proveedor</th><th>Total</th><th>Estado</th></tr></thead><tbody id="repComprasBody"></tbody></table></div>
            </div>

        </section>
        `
    );
}

crearEstructuraUsuarios();
crearEstructuraReportes();
crearEstructuraProductos();
crearEstructuraCotizaciones();
crearEstructuraVentas();
crearEstructuraServicios();


/* =========================================================
   ELEMENTOS GENERALES
   ========================================================= */

const loginView = $('loginView');
const appView = $('appView');
const loginForm = $('loginForm');

const inputUsuario = $('usuario');
const inputPassword = $('password');

const btnLogin = $('btnLogin');
const btnMostrarPassword =
    $('btnMostrarPassword');

const loginMessage =
    $('loginMessage');

const btnLogout =
    $('btnLogout');


const dashboardSection =
    $('dashboardSection');

const usuariosSection =
    $('usuariosSection');

const reportesSection =
    $('reportesSection');

const clientesSection =
    $('clientesSection');

const productosSection =
    $('productosSection');

const cotizacionesSection =
    $('cotizacionesSection');

const ventasSection =
    $('ventasSection');

const serviciosSection =
    $('serviciosSection');

const whatsappSection =
    $('whatsappSection');

const greSection =
    $('greSection');

const moduleSection =
    $('moduleSection');


const pageTitle =
    $('pageTitle');

const moduleTitle =
    $('moduleTitle');

const moduleDescription =
    $('moduleDescription');


/* =========================================================
   REPORTES
   ========================================================= */

const navReportes = $('navReportes');
const reporteDesde = $('reporteDesde');
const reporteHasta = $('reporteHasta');
const btnFiltrarReportes = $('btnFiltrarReportes');
const btnLimpiarReportes = $('btnLimpiarReportes');
const btnActualizarReportes = $('btnActualizarReportes');
const btnExportarReporteExcel = $('btnExportarReporteExcel');
const btnExportarReportePdf = $('btnExportarReportePdf');
const reportesMessage = $('reportesMessage');
const repTopProductosBody = $('repTopProductosBody');
const repStockBajoBody = $('repStockBajoBody');
const repServiciosBody = $('repServiciosBody');
const repVentasBody = $('repVentasBody');
const repComprasBody = $('repComprasBody');


/* =========================================================
   USUARIOS
   ========================================================= */

const navUsuarios =
    $('navUsuarios');

const btnNuevoUsuario =
    $('btnNuevoUsuario');

const btnBuscarUsuario =
    $('btnBuscarUsuario');

const btnRecargarUsuarios =
    $('btnRecargarUsuarios');

const buscarUsuario =
    $('buscarUsuario');

const usuariosTableBody =
    $('usuariosTableBody');

const totalUsuariosTabla =
    $('totalUsuariosTabla');

const usuariosMessage =
    $('usuariosMessage');

const usuarioModal =
    $('usuarioModal');

const usuarioModalTitle =
    $('usuarioModalTitle');

const usuarioForm =
    $('usuarioForm');

const usuarioId =
    $('usuarioId');

const nombresUsuario =
    $('nombresUsuario');

const apellidosUsuario =
    $('apellidosUsuario');

const correoUsuario =
    $('correoUsuario');

const loginUsuario =
    $('loginUsuario');

const rolUsuario =
    $('rolUsuario');

const passwordUsuario =
    $('passwordUsuario');

const passwordUsuarioGrupo =
    $('passwordUsuarioGrupo');

const usuarioFormMessage =
    $('usuarioFormMessage');

const btnCerrarUsuarioModal =
    $('btnCerrarUsuarioModal');

const btnCancelarUsuario =
    $('btnCancelarUsuario');

const usuarioPasswordModal =
    $('usuarioPasswordModal');

const usuarioPasswordForm =
    $('usuarioPasswordForm');

const usuarioPasswordId =
    $('usuarioPasswordId');

const usuarioPasswordNombre =
    $('usuarioPasswordNombre');

const nuevaPasswordUsuario =
    $('nuevaPasswordUsuario');

const confirmarPasswordUsuario =
    $('confirmarPasswordUsuario');

const usuarioPasswordMessage =
    $('usuarioPasswordMessage');

const btnCerrarPasswordUsuario =
    $('btnCerrarPasswordUsuario');

const btnCancelarPasswordUsuario =
    $('btnCancelarPasswordUsuario');


/* =========================================================
   CLIENTES
   ========================================================= */

const btnNuevoCliente =
    $('btnNuevoCliente');

const btnBuscarCliente =
    $('btnBuscarCliente');

const btnRecargarClientes =
    $('btnRecargarClientes');

const buscarCliente =
    $('buscarCliente');

const clientesTableBody =
    $('clientesTableBody');

const totalClientesTabla =
    $('totalClientesTabla');

const clientesMessage =
    $('clientesMessage');

const clienteModal =
    $('clienteModal');

const clienteModalTitle =
    $('clienteModalTitle');

const btnCerrarClienteModal =
    $('btnCerrarClienteModal');

const btnCancelarCliente =
    $('btnCancelarCliente');

const clienteForm =
    $('clienteForm');

const clienteId =
    $('clienteId');

const tipoDocumentoCliente =
    $('tipoDocumentoCliente');

const numeroDocumentoCliente =
    $('numeroDocumentoCliente');

const nombreCliente =
    $('nombreCliente');

const direccionCliente =
    $('direccionCliente');

const telefonoCliente =
    $('telefonoCliente');

const correoCliente =
    $('correoCliente');

const clienteFormMessage =
    $('clienteFormMessage');

const btnGuardarCliente =
    $('btnGuardarCliente');


/* =========================================================
   PRODUCTOS
   ========================================================= */

const btnNuevoProducto =
    $('btnNuevoProducto');

const btnBuscarProducto =
    $('btnBuscarProducto');

const btnRecargarProductos =
    $('btnRecargarProductos');

const buscarProducto =
    $('buscarProducto');

const productosTableBody =
    $('productosTableBody');

const totalProductosTabla =
    $('totalProductosTabla');

const productosMessage =
    $('productosMessage');

const productoModal =
    $('productoModal');

const productoModalTitle =
    $('productoModalTitle');

const btnCerrarProductoModal =
    $('btnCerrarProductoModal');

const btnCancelarProducto =
    $('btnCancelarProducto');

const productoForm =
    $('productoForm');

const productoId =
    $('productoId');

const categoriaProducto =
    $('categoriaProducto');

const codigoProducto =
    $('codigoProducto');

const nombreProducto =
    $('nombreProducto');

const descripcionProducto =
    $('descripcionProducto');

const precioProducto =
    $('precioProducto');

const stockProducto =
    $('stockProducto');

const stockMinimoProducto =
    $('stockMinimoProducto');

const stockAlertasResumen =
    $('stockAlertasResumen');

const productoFormMessage =
    $('productoFormMessage');

const btnGuardarProducto =
    $('btnGuardarProducto');


/* =========================================================
   COTIZACIONES
   ========================================================= */

const btnNuevaCotizacion =
    $('btnNuevaCotizacion');

const btnBuscarCotizacion =
    $('btnBuscarCotizacion');

const btnRecargarCotizaciones =
    $('btnRecargarCotizaciones');

const buscarCotizacion =
    $('buscarCotizacion');

const cotizacionesTableBody =
    $('cotizacionesTableBody');

const totalCotizacionesTabla =
    $('totalCotizacionesTabla');

const cotizacionesMessage =
    $('cotizacionesMessage');

const cotizacionModal =
    $('cotizacionModal');

const cotizacionForm =
    $('cotizacionForm');

const clienteCotizacion =
    $('clienteCotizacion');

const productoCotizacion =
    $('productoCotizacion');

const cantidadCotizacion =
    $('cantidadCotizacion');

const btnAgregarProductoCotizacion =
    $('btnAgregarProductoCotizacion');

const detalleCotizacionBody =
    $('detalleCotizacionBody');

const subtotalCotizacion =
    $('subtotalCotizacion');

const igvCotizacion =
    $('igvCotizacion');

const totalCotizacion =
    $('totalCotizacion');

const cotizacionFormMessage =
    $('cotizacionFormMessage');

const validezCotizacion = $('validezCotizacion');
const observacionesCotizacion = $('observacionesCotizacion');
const condicionesCotizacion = $('condicionesCotizacion');

const btnGuardarCotizacion =
    $('btnGuardarCotizacion');

const btnCerrarCotizacionModal =
    $('btnCerrarCotizacionModal');

const btnCancelarCotizacion =
    $('btnCancelarCotizacion');

const cotizacionDetalleModal =
    $('cotizacionDetalleModal');

const detalleCotizacionTitulo =
    $('detalleCotizacionTitulo');

const detalleCotizacionContenido =
    $('detalleCotizacionContenido');

const btnCerrarDetalleCotizacion =
    $('btnCerrarDetalleCotizacion');

const btnCerrarDetalleCotizacionAbajo =
    $('btnCerrarDetalleCotizacionAbajo');


/* =========================================================
   VENTAS
   ========================================================= */

const btnIrCotizaciones =
    $('btnIrCotizaciones');

const btnBuscarVenta =
    $('btnBuscarVenta');

const btnRecargarVentas =
    $('btnRecargarVentas');

const buscarVenta =
    $('buscarVenta');

const ventasTableBody =
    $('ventasTableBody');

const totalVentasTabla =
    $('totalVentasTabla');

const importeVentasTabla =
    $('importeVentasTabla');

const ventasMessage =
    $('ventasMessage');

const ventaDetalleModal =
    $('ventaDetalleModal');

const ventaDetalleTitulo =
    $('ventaDetalleTitulo');

const ventaDetalleContenido =
    $('ventaDetalleContenido');

const btnCerrarVentaDetalle =
    $('btnCerrarVentaDetalle');

const btnCerrarVentaDetalleAbajo =
    $('btnCerrarVentaDetalleAbajo');

const btnImprimirVenta =
    $('btnImprimirVenta');


/* =========================================================
   SERVICIOS
   ========================================================= */

const btnNuevoServicio =
    $('btnNuevoServicio');

const buscarServicio =
    $('buscarServicio');

const btnBuscarServicio =
    $('btnBuscarServicio');

const btnRecargarServicios =
    $('btnRecargarServicios');

const serviciosTableBody =
    $('serviciosTableBody');

const totalServiciosTabla =
    $('totalServiciosTabla');

const serviciosMessage =
    $('serviciosMessage');

const servicioStatTotal =
    $('servicioStatTotal');

const servicioStatPendientes =
    $('servicioStatPendientes');

const servicioStatFinalizados =
    $('servicioStatFinalizados');


const servicioModal =
    $('servicioModal');

const servicioForm =
    $('servicioForm');

const clienteServicio =
    $('clienteServicio');

const descripcionServicio =
    $('descripcionServicio');

const observacionesServicio =
    $('observacionesServicio');

const servicioFormMessage =
    $('servicioFormMessage');

const btnCerrarServicioModal =
    $('btnCerrarServicioModal');

const btnCancelarServicio =
    $('btnCancelarServicio');

const btnGuardarServicio =
    $('btnGuardarServicio');


const asignarTecnicoModal =
    $('asignarTecnicoModal');

const asignarTecnicoForm =
    $('asignarTecnicoForm');

const servicioAsignarId =
    $('servicioAsignarId');

const tecnicoServicio =
    $('tecnicoServicio');

const asignarTecnicoMessage =
    $('asignarTecnicoMessage');

const btnCerrarAsignarTecnico =
    $('btnCerrarAsignarTecnico');

const btnCancelarAsignarTecnico =
    $('btnCancelarAsignarTecnico');

const btnGuardarAsignacion =
    $('btnGuardarAsignacion');


const estadoServicioModal =
    $('estadoServicioModal');

const estadoServicioForm =
    $('estadoServicioForm');

const estadoServicioId =
    $('estadoServicioId');

const nuevoEstadoServicio =
    $('nuevoEstadoServicio');

const observacionEstadoServicio =
    $('observacionEstadoServicio');

const estadoServicioMessage =
    $('estadoServicioMessage');

const btnCerrarEstadoServicio =
    $('btnCerrarEstadoServicio');

const btnCancelarEstadoServicio =
    $('btnCancelarEstadoServicio');

const btnGuardarEstadoServicio =
    $('btnGuardarEstadoServicio');


const servicioDetalleModal =
    $('servicioDetalleModal');

const servicioDetalleTitulo =
    $('servicioDetalleTitulo');

const servicioDetalleContenido =
    $('servicioDetalleContenido');

const btnCerrarServicioDetalle =
    $('btnCerrarServicioDetalle');

const btnCerrarServicioDetalleAbajo =
    $('btnCerrarServicioDetalleAbajo');

const cobrarServicioModal =
    $('cobrarServicioModal');

const cobrarServicioForm =
    $('cobrarServicioForm');

const cobrarServicioId =
    $('cobrarServicioId');

const cobrarServicioResumen =
    $('cobrarServicioResumen');

const cobrarServicioPrecio =
    $('cobrarServicioPrecio');

const cobrarServicioMetodo =
    $('cobrarServicioMetodo');

const cobrarServicioDescripcion =
    $('cobrarServicioDescripcion');

const cobrarServicioProductosBody =
    $('cobrarServicioProductosBody');

const cobrarServicioMessage =
    $('cobrarServicioMessage');

const cobrarServicioTotales =
    $('cobrarServicioTotales');

const cobrarServicioIrSunat =
    $('cobrarServicioIrSunat');

const btnAgregarProductoServicio =
    $('btnAgregarProductoServicio');

const btnCerrarCobrarServicio =
    $('btnCerrarCobrarServicio');

const btnCancelarCobrarServicio =
    $('btnCancelarCobrarServicio');

const btnConfirmarCobrarServicio =
    $('btnConfirmarCobrarServicio');


/* =========================================================
   API
   ========================================================= */

// Solo para evitar llamadas con sesiones evidentemente vencidas; el servidor valida la firma JWT.
function tokenVencidoLocal(valor) {
    if (!valor) return true;
    try {
        const parte = valor.split('.')[1];
        const payload = JSON.parse(atob(parte.replace(/-/g, '+').replace(/_/g, '/')));
        return typeof payload.exp !== 'number' || payload.exp <= Date.now() / 1000;
    } catch { return true; }
}

async function apiFetch(
    endpoint,
    options = {}
) {

    const tokenSolicitud = token;
    const esLogin = endpoint === '/auth/login';
    if (!esLogin && tokenVencidoLocal(tokenSolicitud)) {
        if (tokenSolicitud && token === tokenSolicitud) { cerrarSesion(); mostrarMensajeLogin('Tu sesión terminó. Inicia sesión nuevamente.', 'error'); }
        throw new Error('Inicia sesión nuevamente');
    }
    const headers = {
        ...(options.headers || {})
    };


    if (options.body) {

        headers['Content-Type'] =
            'application/json';

    }


    if (tokenSolicitud && !esLogin) {

        headers.Authorization =
            `Bearer ${tokenSolicitud}`;

    }


    const response =
        await fetch(
            `${API}${endpoint}`,
            {
                ...options,
                headers
            }
        );


    let data = {};


    try {

        data =
            await response.json();

    } catch {

        data = {};

    }


    if (
        response.status === 401
    ) {

        if (!esLogin && tokenSolicitud && token === tokenSolicitud) {
            cerrarSesion();
            mostrarMensajeLogin('Tu sesión terminó. Inicia sesión nuevamente.', 'error');
        }

        throw new Error(
            data.mensaje ||
            'La sesión ha expirado'
        );

    }


    if (!esLogin && tokenSolicitud !== token) throw new Error('La sesión cambió');
    if (!response.ok) {

        throw new Error(
            data.mensaje ||
            data.detalle ||
            'Ocurrió un error'
        );

    }


    return data;

}


/* =========================================================
   LOGIN
   ========================================================= */

function mostrarMensajeLogin(
    mensaje,
    tipo
) {

    loginMessage.textContent =
        mensaje;

    loginMessage.className =
        `message message-${tipo}`;

}


function limpiarMensajeLogin() {

    loginMessage.className =
        'message hidden';

}


loginForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();

        limpiarMensajeLogin();


        const usuario =
            inputUsuario.value.trim();

        const password =
            inputPassword.value;


        try {

            btnLogin.disabled =
                true;


            const respuesta =
                await apiFetch(
                    '/auth/login',
                    {
                        method:
                            'POST',

                        body:
                            JSON.stringify({
                                usuario,
                                password
                            })
                    }
                );


            token =
                respuesta.token;

            usuarioActual =
                respuesta.usuario;


            localStorage.setItem(
                'dmv_token',
                token
            );


            localStorage.setItem(
                'dmv_usuario',
                JSON.stringify(
                    usuarioActual
                )
            );


            iniciarSistema();


        } catch (error) {

            mostrarMensajeLogin(
                error.message,
                'error'
            );


        } finally {

            btnLogin.disabled =
                false;

        }

    }
);


btnMostrarPassword.addEventListener(
    'click',

    () => {

        const mostrar =
            inputPassword.type ===
            'password';


        inputPassword.type =
            mostrar
                ? 'text'
                : 'password';


        btnMostrarPassword.textContent =
            mostrar
                ? 'Ocultar'
                : 'Ver';

    }
);


/* =========================================================
   INICIO
   ========================================================= */

function iniciarSistema() {
    if (token && tokenVencidoLocal(token)) {
        cerrarSesion();
        mostrarMensajeLogin('Tu sesión terminó. Inicia sesión nuevamente.', 'error');
        return;
    }

    if (
        !token ||
        !usuarioActual
    ) {

        loginView.classList.remove(
            'hidden'
        );

        appView.classList.add(
            'hidden'
        );

        return;

    }


    loginView.classList.add(
        'hidden'
    );

    appView.classList.remove(
        'hidden'
    );


    cargarUsuario();

    mostrarSeccion(
        'dashboard'
    );

}


/* =========================================================
   USUARIO
   ========================================================= */

function cargarUsuario() {

    const nombre =
        `${usuarioActual.nombres || ''} ${usuarioActual.apellidos || ''}`
            .trim();


    $('sidebarNombre').textContent =
        nombre ||
        usuarioActual.usuario;


    $('sidebarRol').textContent =
        usuarioActual.rol;


    $('topNombre').textContent =
        nombre ||
        usuarioActual.usuario;


    $('topUsuario').textContent =
        usuarioActual.usuario;


    const inicial =
        String(
            usuarioActual.nombres ||
            usuarioActual.usuario ||
            'U'
        )
            .charAt(0)
            .toUpperCase();


    $('sidebarAvatar').textContent =
        inicial;


    $('topAvatar').textContent =
        inicial;


    /* =====================================================
       PERMISOS VISUALES
       ===================================================== */

    if (
        usuarioActual.rol !==
        'ADMINISTRADOR'
    ) {

        btnNuevoProducto
            ?.classList.add(
                'hidden'
            );

    }


    if (
        ![
            'ADMINISTRADOR',
            'VENTAS'
        ].includes(
            usuarioActual.rol
        )
    ) {

        btnNuevoServicio
            ?.classList.add(
                'hidden'
            );

    }


    navUsuarios
        ?.classList.toggle(
            'hidden',
            usuarioActual.rol !== 'ADMINISTRADOR'
        );

    navReportes
        ?.classList.toggle(
            'hidden',
            usuarioActual.rol !== 'ADMINISTRADOR'
        );

}


/* =========================================================
   DASHBOARD
   ========================================================= */

async function cargarDashboard() {
    window.dmvGerenciaCargar?.();

    const resultados =
        await Promise.allSettled([

            apiFetch('/clientes'),
            apiFetch('/productos'),
            apiFetch('/cotizaciones'),
            apiFetch('/ventas'),
            apiFetch('/servicios'),
            apiFetch('/proveedores'),
            apiFetch('/compras'),
            apiFetch('/caja/actual')

        ]);


    const clientes =
        resultadoSeguro(
            resultados[0]
        );

    const productos =
        resultadoSeguro(
            resultados[1]
        );

    const cotizaciones =
        resultadoSeguro(
            resultados[2]
        );

    const ventas =
        resultadoSeguro(
            resultados[3]
        );

    const servicios =
        resultadoSeguro(
            resultados[4]
        );

    const proveedores =
        resultadoSeguro(
            resultados[5]
        );

    const compras =
        resultadoSeguro(
            resultados[6]
        );

    const caja =
        resultadoSeguro(
            resultados[7]
        );


    $('statClientes').textContent =
        clientes?.cantidad ?? 0;

    $('statProductos').textContent =
        productos?.cantidad ?? 0;

    $('statCotizaciones').textContent =
        cotizaciones?.cantidad ?? 0;

    $('statVentas').textContent =
        ventas?.cantidad ?? 0;

    $('statServicios').textContent =
        servicios?.cantidad ?? 0;

    $('statProveedores').textContent =
        proveedores?.cantidad ?? 0;

    $('statCompras').textContent =
        compras?.cantidad ?? 0;


    let totalVendido =
        0;


    if (
        Array.isArray(
            ventas?.ventas
        )
    ) {

        ventas.ventas.forEach(
            venta => {

                totalVendido +=
                    Number(
                        venta.total || 0
                    );

            }
        );

    }


    $('totalVentas').textContent =
        moneda(
            totalVendido
        );


    if (
        caja?.caja_abierta &&
        caja?.caja
    ) {

        $('estadoCaja').textContent =
            'ABIERTA';


        $('saldoCaja').textContent =
            moneda(
                caja.caja.saldo_final
            );

    } else {

        $('estadoCaja').textContent =
            'CERRADA';


        $('saldoCaja').textContent =
            moneda(0);

    }


    await cargarDashboardAvanzado();

}


async function cargarDashboardAvanzado() {

    try {

        const respuesta =
            await apiFetch(
                '/dashboard/resumen'
            );

        const m =
            respuesta.metricas || {};

        const asignar = (id, valor) => {
            const elemento = $(id);
            if (elemento) {
                elemento.textContent = valor;
            }
        };

        asignar(
            'dashVentasMes',
            moneda(m.ventas_mes_total || 0)
        );

        asignar(
            'dashVentasMesCantidad',
            `${m.ventas_mes_cantidad || 0} operación(es)`
        );

        asignar(
            'dashComprasMes',
            moneda(m.compras_mes_total || 0)
        );

        asignar(
            'dashComprasMesCantidad',
            `${m.compras_mes_cantidad || 0} operación(es)`
        );

        asignar(
            'dashStockBajo',
            m.stock_bajo || 0
        );

        asignar(
            'dashSolicitudesAbiertas',
            m.solicitudes_abiertas || 0
        );

        asignar(
            'dashSolicitudesCriticas',
            `${m.solicitudes_criticas || 0} crítica(s)`
        );

        asignar(
            'dashServiciosPendientes',
            m.servicios_pendientes || 0
        );

        asignar(
            'dashCambiosPendientes',
            m.cambios_pendientes || 0
        );

        asignar(
            'dashSunatPendientes',
            m.sunat_pendientes || 0
        );

        asignar(
            'dashSunatRechazados',
            m.sunat_rechazados || 0
        );

        asignar(
            'dashSaldoCaja',
            moneda(m.saldo_caja || 0)
        );

        renderizarNotificacionesDashboard(
            respuesta.notificaciones || []
        );

    } catch (error) {

        console.error(
            'No se pudo cargar el dashboard avanzado:',
            error
        );

        const contenedor =
            $('dashboardNotificaciones');

        if (contenedor) {
            contenedor.innerHTML = `
                <div class="dashboard-notification dashboard-notification-warning">
                    <span class="dashboard-notification-icon">⚠️</span>
                    <div>
                        <strong>No se pudo cargar el resumen operativo</strong>
                        <p>${escaparHTML(error.message || 'Intente actualizar el Dashboard.')}</p>
                    </div>
                </div>
            `;
        }

    }

}


function renderizarNotificacionesDashboard(
    notificaciones
) {

    const contenedor =
        $('dashboardNotificaciones');

    if (!contenedor) {
        return;
    }

    const lista =
        Array.isArray(notificaciones)
            ? notificaciones
            : [];

    if (lista.length === 0) {
        contenedor.innerHTML = `
            <div class="dashboard-empty">
                No existen notificaciones pendientes.
            </div>
        `;
        return;
    }

    contenedor.innerHTML =
        lista.map(item => {

            const tipo =
                String(item.tipo || 'INFO')
                    .toLowerCase();

            return `
                <button
                    type="button"
                    class="dashboard-notification dashboard-notification-${escaparHTML(tipo)}"
                    data-dashboard-section="${escaparHTML(item.seccion || 'dashboard')}"
                >
                    <span class="dashboard-notification-icon">${escaparHTML(item.icono || 'ℹ️')}</span>
                    <span class="dashboard-notification-content">
                        <strong>${escaparHTML(item.titulo || 'Notificación')}</strong>
                        <small>${escaparHTML(item.mensaje || '')}</small>
                    </span>
                    <span class="dashboard-notification-arrow">›</span>
                </button>
            `;

        }).join('');

    contenedor
        .querySelectorAll(
            '[data-dashboard-section]'
        )
        .forEach(boton => {

            boton.addEventListener(
                'click',
                () => {
                    mostrarSeccion(
                        boton.dataset.dashboardSection
                    );
                }
            );

        });

}


function resultadoSeguro(
    resultado
) {

    return resultado.status ===
        'fulfilled'
        ? resultado.value
        : null;

}


/* =========================================================
   NAVEGACIÓN
   ========================================================= */

const navItems =
    document.querySelectorAll(
        '.nav-item'
    );


navItems.forEach(
    boton => {

        boton.addEventListener(
            'click',

            () => {

                mostrarSeccion(
                    boton.dataset.section
                );

            }
        );

    }
);


function ocultarSecciones() {
    window.dmvRespaldosLimpiar?.();
    window.dmvPortalProvLimpiar?.();
    window.dmvPortalLimpiar?.();
    window.dmvBiLimpiar?.();
    window.dmvCalidadLimpiar?.();
    window.dmvProveedorLimpiar?.();
    window.dmvCrmLimpiar?.();
    window.dmvDespachosLimpiar?.();
    window.dmvActivosLimpiar?.();
    window.dmvRrhhLimpiar?.();
    window.dmvDocumentosLimpiar?.();
    window.dmvFichasLimpiar?.();
    window.dmvTallerCentroLimpiar?.();
    window.dmvTallerCerrar?.();

    [
        document.getElementById('dmvProyectos'),
        document.getElementById('dmvFichas'),
        document.getElementById('dmvRespaldos'),
        document.getElementById('dmvPortalProvAdmin'),
        document.getElementById('dmvPortalAdmin'),
        document.getElementById('dmvBi'),
        document.getElementById('dmvCalidad'),
        document.getElementById('dmvProveedor'),
        document.getElementById('dmvCrm'),
        document.getElementById('dmvDespachos'),
        document.getElementById('dmvActivos'),
        document.getElementById('dmvRrhh'),
        document.getElementById('dmvDocumentos'),
        document.getElementById('dmvTallerCentro'),
        dashboardSection,
        usuariosSection,
        reportesSection,
        clientesSection,
        productosSection,
        cotizacionesSection,
        ventasSection,
        serviciosSection,
        whatsappSection,
        greSection,
        moduleSection

    ].forEach(
        seccion => {

            seccion?.classList.add(
                'hidden'
            );

        }
    );

}


function mostrarSeccion(
    seccion, fichaId
) {

    navItems.forEach(
        boton => {

            boton.classList.toggle(
                'active',

                boton.dataset.section ===
                seccion
            );

        }
    );


    ocultarSecciones();

    if (seccion === 'respaldos-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Respaldos y recuperación';
        document.getElementById('dmvRespaldos').classList.remove('hidden');
        window.dmvRespaldosCargar?.();
        return;
    }

    if (seccion === 'portal-proveedores-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Portal de proveedores';
        window.dmvPortalProvCargar?.();
        return;
    }

    if (seccion === 'portal-clientes-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Portal de clientes';
        window.dmvPortalCargar?.();
        return;
    }

    if (seccion === 'bi-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Inteligencia empresarial';
        document.getElementById('dmvBi').classList.remove('hidden');
        window.dmvBiCargar?.();
        return;
    }

    if (seccion === 'calidad-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Control de calidad';
        document.getElementById('dmvCalidad').classList.remove('hidden');
        window.dmvCalidadCargar?.();
        return;
    }

    if (seccion === 'evaluacion-proveedores-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Evaluación de proveedores';
        document.getElementById('dmvProveedor').classList.remove('hidden');
        window.dmvProveedorCargar?.();
        return;
    }

    if (seccion === 'crm-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'CRM empresarial';
        document.getElementById('dmvCrm').classList.remove('hidden');
        window.dmvCrmCargar?.();
        return;
    }

    if (seccion === 'despachos-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Despachos y distribución';
        document.getElementById('dmvDespachos').classList.remove('hidden');
        window.dmvDespachosCargar?.();
        return;
    }

    if (seccion === 'activos-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Gestión de activos';
        document.getElementById('dmvActivos').classList.remove('hidden');
        window.dmvActivosCargar?.();
        return;
    }

    if (seccion === 'rrhh-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Recursos Humanos';
        document.getElementById('dmvRrhh').classList.remove('hidden');
        window.dmvRrhhCargar?.();
        return;
    }

    if (seccion === 'documentos-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Gestión documental';
        document.getElementById('dmvDocumentos').classList.remove('hidden');
        window.dmvDocumentosCargar?.();
        return;
    }

    if (seccion === 'fichas-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Fichas técnicas';
        document.getElementById('dmvFichas').classList.remove('hidden');
        window.dmvFichasCargar?.(fichaId);
        return;
    }

    if (['taller-dmv','mantenimiento-dmv','garantias-dmv'].includes(seccion)) {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = {'taller-dmv':'Taller industrial','mantenimiento-dmv':'Mantenimiento preventivo','garantias-dmv':'Garantías y conformidades'}[seccion];
        document.getElementById('dmvTallerCentro').classList.remove('hidden');
        window.dmvTallerCentroCargar?.(seccion);
        return;
    }

    if (seccion === 'proyectos-dmv') {
        if (usuarioActual?.rol !== 'ADMINISTRADOR') { mostrarSeccion('dashboard'); return; }
        pageTitle.textContent = 'Proyectos de ingeniería';
        document.getElementById('dmvProyectos').classList.remove('hidden');
        window.dmvProyectosCargar?.();
        return;
    }

    if (
        seccion ===
        'dashboard'
    ) {

        pageTitle.textContent =
            'Dashboard';


        dashboardSection.classList.remove(
            'hidden'
        );


        cargarDashboard();

        return;

    }


    if (
        seccion ===
        'usuarios'
    ) {

        if (
            usuarioActual?.rol !==
            'ADMINISTRADOR'
        ) {

            mostrarSeccion(
                'dashboard'
            );

            return;

        }


        pageTitle.textContent =
            'Usuarios y Roles';


        usuariosSection.classList.remove(
            'hidden'
        );


        cargarUsuarios();

        return;

    }


    if (
        seccion ===
        'reportes'
    ) {

        if (
            usuarioActual?.rol !==
            'ADMINISTRADOR'
        ) {
            mostrarSeccion('dashboard');
            return;
        }

        pageTitle.textContent = 'Reportes';
        reportesSection.classList.remove('hidden');
        cargarReportes();
        return;
    }


    if (
        seccion ===
        'whatsapp'
    ) {

        if (
            ![
                'ADMINISTRADOR',
                'VENTAS',
                'CAJA'
            ].includes(
                usuarioActual?.rol
            )
        ) {

            mostrarSeccion(
                'dashboard'
            );

            return;

        }

        pageTitle.textContent =
            'WhatsApp Business';

        whatsappSection?.classList.remove(
            'hidden'
        );

        window.cargarWhatsApp?.();

        return;

    }


    if (
        seccion ===
        'clientes'
    ) {

        pageTitle.textContent =
            'Clientes';


        clientesSection.classList.remove(
            'hidden'
        );


        cargarClientes();

        return;

    }


    if (
        seccion ===
        'productos'
    ) {

        pageTitle.textContent =
            'Productos';


        productosSection.classList.remove(
            'hidden'
        );


        cargarProductos();

        return;

    }


    if (
        seccion ===
        'cotizaciones'
    ) {

        pageTitle.textContent =
            'Cotizaciones';


        cotizacionesSection.classList.remove(
            'hidden'
        );


        cargarCotizaciones();

        return;

    }


    if (
        seccion ===
        'ventas'
    ) {

        pageTitle.textContent =
            'Ventas';


        ventasSection.classList.remove(
            'hidden'
        );


        cargarVentas();

        return;

    }



    if (
        seccion ===
        'gre'
    ) {
        if (!['ADMINISTRADOR','VENTAS','CAJA'].includes(usuarioActual?.rol)) {
            mostrarSeccion('dashboard');
            return;
        }
        pageTitle.textContent = 'GRE SUNAT';
        greSection?.classList.remove('hidden');
        window.cargarGRE?.();
        return;
    }

    if (
        seccion ===
        'servicios'
    ) {

        pageTitle.textContent =
            'Servicios Técnicos';


        serviciosSection.classList.remove(
            'hidden'
        );


        cargarServicios();

        return;

    }


    const modulos = {

        proveedores: {
            titulo:
                'Proveedores',

            descripcion:
                'Administración de proveedores de DMV.'
        },

        compras: {
            titulo:
                'Compras',

            descripcion:
                'Registro de compras e ingreso automático al inventario.'
        },

        caja: {
            titulo:
                'Caja',

            descripcion:
                'Control de ingresos, egresos y saldo disponible.'
        }

    };


    const modulo =
        modulos[seccion];


    if (!modulo) {
        return;
    }


    pageTitle.textContent =
        modulo.titulo;


    moduleTitle.textContent =
        modulo.titulo;


    moduleDescription.textContent =
        modulo.descripcion;


    moduleSection.classList.remove(
        'hidden'
    );

}


/* =========================================================
   REPORTES
   ========================================================= */

function mensajeReportes(mensaje, tipo = 'error') {
    if (!reportesMessage) return;
    reportesMessage.textContent = mensaje;
    reportesMessage.className = `module-message message-${tipo}`;
}

function limpiarMensajeReportes() {
    reportesMessage?.classList.add('hidden');
}

function fechaReporte(valor) {
    if (!valor) return '-';
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime())
        ? String(valor)
        : fecha.toLocaleString('es-PE');
}

function filaVacia(columnas, texto = 'Sin información para el periodo seleccionado.') {
    return `<tr><td colspan="${columnas}" class="table-empty">${texto}</td></tr>`;
}

async function cargarReportes() {
    try {
        limpiarMensajeReportes();

        const params = new URLSearchParams();
        if (reporteDesde?.value) params.set('desde', reporteDesde.value);
        if (reporteHasta?.value) params.set('hasta', reporteHasta.value);

        const query = params.toString();
        const respuesta = await apiFetch(`/reportes/resumen${query ? `?${query}` : ''}`);
        const k = respuesta.kpis || {};

        $('repVentasTotal').textContent = moneda(k.ventas_total || 0);
        $('repVentasCantidad').textContent = `${k.ventas_cantidad || 0} operación(es)`;
        $('repComprasTotal').textContent = moneda(k.compras_total || 0);
        $('repComprasCantidad').textContent = `${k.compras_cantidad || 0} operación(es)`;
        $('repBalanceCaja').textContent = moneda(k.balance_caja || 0);
        $('repCajaDetalle').textContent = `Ingresos ${moneda(k.ingresos_caja || 0)} | Egresos ${moneda(k.egresos_caja || 0)}`;
        $('repStockBajo').textContent = k.productos_stock_bajo || 0;
        $('repStockTotal').textContent = `${k.unidades_stock || 0} unidades en inventario`;

        const top = respuesta.top_productos || [];
        repTopProductosBody.innerHTML = top.length
            ? top.map(x => `<tr><td>${escaparHTML(x.codigo || '-')}</td><td>${escaparHTML(x.nombre || '-')}</td><td>${Number(x.cantidad_vendida || 0)}</td><td>${moneda(x.importe || 0)}</td></tr>`).join('')
            : filaVacia(4);

        const bajo = respuesta.stock_bajo || [];
        repStockBajoBody.innerHTML = bajo.length
            ? bajo.map(x => `<tr><td>${escaparHTML(x.codigo || '-')}</td><td>${escaparHTML(x.nombre || '-')}</td><td><strong>${Number(x.stock || 0)}</strong></td><td>${moneda(x.precio || 0)}</td></tr>`).join('')
            : filaVacia(4, 'No hay productos con stock bajo.');

        const servicios = respuesta.servicios_estados || [];
        repServiciosBody.innerHTML = servicios.length
            ? servicios.map(x => `<tr><td>${escaparHTML(x.estado || '-')}</td><td>${Number(x.cantidad || 0)}</td></tr>`).join('')
            : filaVacia(2);

        const ventas = respuesta.ventas_recientes || [];
        repVentasBody.innerHTML = ventas.length
            ? ventas.map(x => `<tr><td>#${x.id_venta}</td><td>${fechaReporte(x.fecha)}</td><td>${escaparHTML(x.cliente || '-')}</td><td>${moneda(x.total || 0)}</td><td>${escaparHTML(x.estado || '-')}</td></tr>`).join('')
            : filaVacia(5);

        const compras = respuesta.compras_recientes || [];
        repComprasBody.innerHTML = compras.length
            ? compras.map(x => `<tr><td>#${x.id_compra}</td><td>${fechaReporte(x.fecha)}</td><td>${escaparHTML(x.proveedor || '-')}</td><td>${moneda(x.total || 0)}</td><td>${escaparHTML(x.estado || '-')}</td></tr>`).join('')
            : filaVacia(5);

    } catch (error) {
        mensajeReportes(error.message || 'No se pudieron cargar los reportes.');
    }
}

async function descargarReporte(formato) {
    try {
        limpiarMensajeReportes();

        const params = new URLSearchParams();
        if (reporteDesde?.value) params.set('desde', reporteDesde.value);
        if (reporteHasta?.value) params.set('hasta', reporteHasta.value);

        const query = params.toString();
        const endpoint = `/api/reportes/exportar/${formato}${query ? `?${query}` : ''}`;

        const response = await fetch(endpoint, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            let mensaje = 'No se pudo exportar el reporte.';
            try {
                const data = await response.json();
                mensaje = data.mensaje || mensaje;
            } catch {}
            throw new Error(mensaje);
        }

        const blob = await response.blob();
        const disposition = response.headers.get('content-disposition') || '';
        const match = disposition.match(/filename="?([^";]+)"?/i);
        const nombre = match?.[1] || `DMV_Reporte.${formato === 'excel' ? 'xls' : 'pdf'}`;

        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        URL.revokeObjectURL(url);

        mensajeReportes(
            formato === 'excel'
                ? 'Reporte Excel generado correctamente.'
                : 'Reporte PDF generado correctamente.',
            'success'
        );

    } catch (error) {
        mensajeReportes(error.message || 'No se pudo exportar el reporte.');
    }
}

btnExportarReporteExcel?.addEventListener('click', () => descargarReporte('excel'));
btnExportarReportePdf?.addEventListener('click', () => descargarReporte('pdf'));

btnFiltrarReportes?.addEventListener('click', cargarReportes);
btnActualizarReportes?.addEventListener('click', cargarReportes);
btnLimpiarReportes?.addEventListener('click', () => {
    if (reporteDesde) reporteDesde.value = '';
    if (reporteHasta) reporteHasta.value = '';
    cargarReportes();
});


/* =========================================================
   USUARIOS Y ROLES
   ========================================================= */

function mostrarMensajeUsuarios(
    mensaje,
    tipo
) {

    usuariosMessage.textContent =
        mensaje;

    usuariosMessage.className =
        `module-message ${tipo}`;

}


function limpiarMensajeUsuarios() {

    usuariosMessage.className =
        'module-message hidden';

}


function mostrarMensajeUsuarioForm(
    mensaje,
    tipo
) {

    usuarioFormMessage.textContent =
        mensaje;

    usuarioFormMessage.className =
        `module-message ${tipo}`;

}


function limpiarMensajeUsuarioForm() {

    usuarioFormMessage.className =
        'module-message hidden';

}


function mostrarMensajePasswordUsuario(
    mensaje,
    tipo
) {

    usuarioPasswordMessage.textContent =
        mensaje;

    usuarioPasswordMessage.className =
        `module-message ${tipo}`;

}


function limpiarMensajePasswordUsuario() {

    usuarioPasswordMessage.className =
        'module-message hidden';

}


async function cargarRolesUsuarios() {

    const respuesta =
        await apiFetch(
            '/usuarios/roles'
        );


    rolesUsuariosActuales =
        respuesta.roles || [];


    rolUsuario.innerHTML =
        `
        <option value="">
            Seleccione...
        </option>
        ` +
        rolesUsuariosActuales
            .map(
                rol =>
                    `
                    <option value="${rol.id_rol}">
                        ${escaparHTML(
                            rol.nombre_rol
                        )}
                    </option>
                    `
            )
            .join('');

}


async function cargarUsuarios(
    buscar = ''
) {

    try {

        limpiarMensajeUsuarios();


        const respuesta =
            await apiFetch(
                `/usuarios?buscar=${encodeURIComponent(buscar)}`
            );


        usuariosActuales =
            respuesta.usuarios || [];


        renderizarUsuarios();


    } catch (error) {

        mostrarMensajeUsuarios(
            error.message,
            'error'
        );

    }

}


function renderizarUsuarios() {

    totalUsuariosTabla.textContent =
        usuariosActuales.length;


    if (
        usuariosActuales.length === 0
    ) {

        usuariosTableBody.innerHTML =
            `
            <tr>
                <td
                    colspan="8"
                    class="table-empty"
                >
                    No se encontraron usuarios.
                </td>
            </tr>
            `;

        return;

    }


    usuariosTableBody.innerHTML =
        usuariosActuales
            .map(
                item => {

                    const activo =
                        Boolean(item.estado);


                    const nombre =
                        `${item.nombres || ''} ${item.apellidos || ''}`
                            .trim();


                    const esActual =
                        Number(
                            usuarioActual?.id_usuario
                        ) ===
                        Number(
                            item.id_usuario
                        );


                    return `
                        <tr>

                            <td>
                                ${item.id_usuario}
                            </td>

                            <td>
                                <strong>
                                    ${escaparHTML(
                                        item.usuario
                                    )}
                                </strong>
                                ${
                                    esActual
                                        ? '<br><small>Sesión actual</small>'
                                        : ''
                                }
                            </td>

                            <td>
                                ${escaparHTML(
                                    nombre
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    item.correo || '-'
                                )}
                            </td>

                            <td>
                                <span class="badge badge-active">
                                    ${escaparHTML(
                                        item.nombre_rol
                                    )}
                                </span>
                            </td>

                            <td>
                                ${
                                    activo
                                        ? '<span class="badge badge-active">ACTIVO</span>'
                                        : '<span class="badge badge-inactive">INACTIVO</span>'
                                }
                            </td>

                            <td>
                                ${formatearFecha(
                                    item.fecha_registro
                                )}
                            </td>

                            <td>

                                <div class="table-actions">

                                    <button
                                        class="btn-table"
                                        onclick="editarUsuario(${item.id_usuario})"
                                    >
                                        Editar
                                    </button>


                                    <button
                                        class="btn-table"
                                        onclick="abrirPasswordUsuario(${item.id_usuario})"
                                    >
                                        Contraseña
                                    </button>


                                    ${
                                        activo
                                            ? (
                                                esActual
                                                    ? ''
                                                    : `
                                                        <button
                                                            class="btn-danger"
                                                            onclick="cambiarEstadoUsuario(${item.id_usuario}, false)"
                                                        >
                                                            Desactivar
                                                        </button>
                                                      `
                                            )
                                            : `
                                                <button
                                                    class="btn-secondary"
                                                    onclick="cambiarEstadoUsuario(${item.id_usuario}, true)"
                                                >
                                                    Activar
                                                </button>
                                              `
                                    }

                                </div>

                            </td>

                        </tr>
                    `;

                }
            )
            .join('');

}


async function abrirNuevoUsuario() {

    try {

        limpiarMensajeUsuarioForm();


        if (
            rolesUsuariosActuales.length === 0
        ) {

            await cargarRolesUsuarios();

        }


        usuarioForm.reset();

        usuarioId.value =
            '';


        usuarioModalTitle.textContent =
            'Nuevo usuario';


        passwordUsuarioGrupo.classList.remove(
            'hidden'
        );


        passwordUsuario.required =
            true;


        usuarioModal.classList.remove(
            'hidden'
        );


    } catch (error) {

        mostrarMensajeUsuarios(
            error.message,
            'error'
        );

    }

}


async function editarUsuario(id) {

    try {

        limpiarMensajeUsuarioForm();


        if (
            rolesUsuariosActuales.length === 0
        ) {

            await cargarRolesUsuarios();

        }


        const item =
            usuariosActuales.find(
                usuario =>
                    Number(usuario.id_usuario) ===
                    Number(id)
            );


        if (!item) {

            throw new Error(
                'Usuario no encontrado'
            );

        }


        usuarioId.value =
            item.id_usuario;

        nombresUsuario.value =
            item.nombres || '';

        apellidosUsuario.value =
            item.apellidos || '';

        correoUsuario.value =
            item.correo || '';

        loginUsuario.value =
            item.usuario || '';

        rolUsuario.value =
            String(
                item.id_rol || ''
            );


        passwordUsuario.value =
            '';

        passwordUsuario.required =
            false;

        passwordUsuarioGrupo.classList.add(
            'hidden'
        );


        usuarioModalTitle.textContent =
            `Editar usuario #${item.id_usuario}`;


        usuarioModal.classList.remove(
            'hidden'
        );


    } catch (error) {

        mostrarMensajeUsuarios(
            error.message,
            'error'
        );

    }

}


function cerrarUsuarioModal() {

    usuarioModal.classList.add(
        'hidden'
    );


    usuarioForm.reset();

    limpiarMensajeUsuarioForm();

}


async function guardarUsuario(event) {

    event.preventDefault();

    limpiarMensajeUsuarioForm();


    try {

        const id =
            usuarioId.value.trim();


        const payload = {

            nombres:
                nombresUsuario.value.trim(),

            apellidos:
                apellidosUsuario.value.trim(),

            correo:
                correoUsuario.value.trim(),

            usuario:
                loginUsuario.value.trim(),

            id_rol:
                Number(
                    rolUsuario.value
                )

        };


        if (!id) {

            payload.password =
                passwordUsuario.value;

        }


        await apiFetch(
            id
                ? `/usuarios/${id}`
                : '/usuarios',
            {
                method:
                    id
                        ? 'PUT'
                        : 'POST',

                body:
                    JSON.stringify(
                        payload
                    )
            }
        );


        cerrarUsuarioModal();


        mostrarMensajeUsuarios(
            id
                ? 'Usuario actualizado correctamente'
                : 'Usuario registrado correctamente',
            'success'
        );


        await cargarUsuarios(
            buscarUsuario.value.trim()
        );


    } catch (error) {

        mostrarMensajeUsuarioForm(
            error.message,
            'error'
        );

    }

}


async function cambiarEstadoUsuario(
    id,
    estado
) {

    const accion =
        estado
            ? 'activar'
            : 'desactivar';


    if (
        !window.confirm(
            `¿Desea ${accion} este usuario?`
        )
    ) {
        return;
    }


    try {

        await apiFetch(
            `/usuarios/${id}/estado`,
            {
                method:
                    'PATCH',

                body:
                    JSON.stringify({
                        estado
                    })
            }
        );


        mostrarMensajeUsuarios(
            estado
                ? 'Usuario activado correctamente'
                : 'Usuario desactivado correctamente',
            'success'
        );


        await cargarUsuarios(
            buscarUsuario.value.trim()
        );


    } catch (error) {

        mostrarMensajeUsuarios(
            error.message,
            'error'
        );

    }

}


function abrirPasswordUsuario(id) {

    const item =
        usuariosActuales.find(
            usuario =>
                Number(usuario.id_usuario) ===
                Number(id)
        );


    if (!item) {

        mostrarMensajeUsuarios(
            'Usuario no encontrado',
            'error'
        );

        return;

    }


    usuarioPasswordForm.reset();

    limpiarMensajePasswordUsuario();


    usuarioPasswordId.value =
        item.id_usuario;


    usuarioPasswordNombre.textContent =
        `Usuario: ${item.usuario} · ${item.nombres || ''} ${item.apellidos || ''}`;


    usuarioPasswordModal.classList.remove(
        'hidden'
    );

}


function cerrarPasswordUsuario() {

    usuarioPasswordModal.classList.add(
        'hidden'
    );


    usuarioPasswordForm.reset();

    limpiarMensajePasswordUsuario();

}


async function guardarPasswordUsuario(event) {

    event.preventDefault();

    limpiarMensajePasswordUsuario();


    try {

        const id =
            usuarioPasswordId.value;


        const nueva =
            nuevaPasswordUsuario.value;

        const confirmar =
            confirmarPasswordUsuario.value;


        if (
            nueva !== confirmar
        ) {

            throw new Error(
                'Las contraseñas no coinciden'
            );

        }


        await apiFetch(
            `/usuarios/${id}/password`,
            {
                method:
                    'PATCH',

                body:
                    JSON.stringify({
                        password:
                            nueva
                    })
            }
        );


        cerrarPasswordUsuario();


        mostrarMensajeUsuarios(
            'Contraseña restablecida correctamente',
            'success'
        );


    } catch (error) {

        mostrarMensajePasswordUsuario(
            error.message,
            'error'
        );

    }

}


btnNuevoUsuario?.addEventListener(
    'click',
    abrirNuevoUsuario
);


btnBuscarUsuario?.addEventListener(
    'click',
    () =>
        cargarUsuarios(
            buscarUsuario.value.trim()
        )
);


buscarUsuario?.addEventListener(
    'keydown',
    event => {

        if (
            event.key ===
            'Enter'
        ) {

            cargarUsuarios(
                buscarUsuario.value.trim()
            );

        }

    }
);


btnRecargarUsuarios?.addEventListener(
    'click',
    () =>
        cargarUsuarios(
            buscarUsuario.value.trim()
        )
);


btnCerrarUsuarioModal?.addEventListener(
    'click',
    cerrarUsuarioModal
);


btnCancelarUsuario?.addEventListener(
    'click',
    cerrarUsuarioModal
);


usuarioForm?.addEventListener(
    'submit',
    guardarUsuario
);


btnCerrarPasswordUsuario?.addEventListener(
    'click',
    cerrarPasswordUsuario
);


btnCancelarPasswordUsuario?.addEventListener(
    'click',
    cerrarPasswordUsuario
);


usuarioPasswordForm?.addEventListener(
    'submit',
    guardarPasswordUsuario
);


/* =========================================================
   CLIENTES
   ========================================================= */

async function cargarClientes(
    buscar = ''
) {

    try {

        const respuesta =
            await apiFetch(
                `/clientes?buscar=${encodeURIComponent(buscar)}`
            );


        clientesActuales =
            respuesta.clientes || [];


        renderizarClientes();


    } catch (error) {

        mostrarMensajeClientes(
            error.message,
            'error'
        );

    }

}


function renderizarClientes() {

    totalClientesTabla.textContent =
        clientesActuales.length;


    if (
        clientesActuales.length === 0
    ) {

        clientesTableBody.innerHTML =
            `
            <tr>
                <td
                    colspan="7"
                    class="table-empty"
                >
                    No se encontraron clientes.
                </td>
            </tr>
            `;

        return;

    }


    clientesTableBody.innerHTML =
        clientesActuales
            .map(
                cliente => {

                    const estado =
                        cliente.estado
                            ? `
                                <span class="badge badge-active">
                                    ACTIVO
                                </span>
                              `
                            : `
                                <span class="badge badge-inactive">
                                    INACTIVO
                                </span>
                              `;


                    return `
                        <tr>

                            <td>
                                ${cliente.id_cliente}
                            </td>

                            <td>
                                ${escaparHTML(
                                    cliente.tipo_documento
                                )}
                                <br>
                                ${escaparHTML(
                                    cliente.numero_documento
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    cliente.nombres_razon_social
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    cliente.telefono || '-'
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    cliente.correo || '-'
                                )}
                            </td>

                            <td>
                                ${estado}
                            </td>

                            <td>

                                <div class="table-actions">

                                    <button
                                        class="btn-table"
                                        onclick="editarCliente(${cliente.id_cliente})"
                                    >
                                        Editar
                                    </button>

                                    <button
                                        class="btn-table"
                                        onclick="enviarWhatsAppCliente(${cliente.id_cliente})"
                                    >
                                        WhatsApp
                                    </button>

                                    <button
                                        class="btn-light"
                                        onclick="verHistorialCliente(${cliente.id_cliente})"
                                    >
                                        Historial 360°
                                    </button>


                                    ${
                                        cliente.estado &&
                                        usuarioActual.rol ===
                                        'ADMINISTRADOR'
                                            ? `
                                                <button
                                                    class="btn-danger"
                                                    onclick="desactivarCliente(${cliente.id_cliente})"
                                                >
                                                    Desactivar
                                                </button>
                                              `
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


btnBuscarCliente.addEventListener(
    'click',
    () =>
        cargarClientes(
            buscarCliente.value.trim()
        )
);


buscarCliente.addEventListener(
    'keydown',

    event => {

        if (
            event.key ===
            'Enter'
        ) {

            cargarClientes(
                buscarCliente.value.trim()
            );

        }

    }
);


btnRecargarClientes.addEventListener(
    'click',

    () => {

        buscarCliente.value =
            '';

        cargarClientes();

    }
);


btnNuevoCliente.addEventListener(
    'click',
    () =>
        abrirClienteModal()
);


function abrirClienteModal(
    cliente = null
) {

    clienteForm.reset();

    clienteId.value =
        '';


    tipoDocumentoCliente.value =
        'DNI';


    if (cliente) {

        clienteModalTitle.textContent =
            'Editar cliente';


        clienteId.value =
            cliente.id_cliente;


        tipoDocumentoCliente.value =
            cliente.tipo_documento ||
            'DNI';


        numeroDocumentoCliente.value =
            cliente.numero_documento ||
            '';


        nombreCliente.value =
            cliente.nombres_razon_social ||
            '';


        direccionCliente.value =
            cliente.direccion ||
            '';


        telefonoCliente.value =
            cliente.telefono ||
            '';


        correoCliente.value =
            cliente.correo ||
            '';

    } else {

        clienteModalTitle.textContent =
            'Nuevo cliente';

    }


    clienteModal.classList.remove(
        'hidden'
    );

}


window.editarCliente =
    async id => {

        try {

            const respuesta =
                await apiFetch(
                    `/clientes/${id}`
                );


            abrirClienteModal(
                respuesta.cliente
            );

        } catch (error) {

            mostrarMensajeClientes(
                error.message,
                'error'
            );

        }

    };


function cerrarClienteModal() {

    clienteModal.classList.add(
        'hidden'
    );

}


btnCerrarClienteModal.addEventListener(
    'click',
    cerrarClienteModal
);


btnCancelarCliente.addEventListener(
    'click',
    cerrarClienteModal
);


clienteForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();


        const id =
            Number(
                clienteId.value
            );


        const datos = {

            tipo_documento:
                tipoDocumentoCliente.value,

            numero_documento:
                numeroDocumentoCliente.value.trim(),

            nombres_razon_social:
                nombreCliente.value.trim(),

            direccion:
                direccionCliente.value.trim(),

            telefono:
                telefonoCliente.value.trim(),

            correo:
                correoCliente.value.trim()

        };


        try {

            btnGuardarCliente.disabled =
                true;


            await apiFetch(
                id
                    ? `/clientes/${id}`
                    : '/clientes',
                {
                    method:
                        id
                            ? 'PUT'
                            : 'POST',

                    body:
                        JSON.stringify(
                            datos
                        )
                }
            );


            cerrarClienteModal();

            await cargarClientes();


            mostrarMensajeClientes(
                id
                    ? 'Cliente actualizado correctamente.'
                    : 'Cliente registrado correctamente.',
                'success'
            );


            cargarDashboard();


        } catch (error) {

            clienteFormMessage.textContent =
                error.message;


            clienteFormMessage.className =
                'module-message error';


        } finally {

            btnGuardarCliente.disabled =
                false;

        }

    }
);


window.desactivarCliente =
    async id => {

        if (
            !confirm(
                '¿Deseas desactivar este cliente?'
            )
        ) {
            return;
        }


        try {

            await apiFetch(
                `/clientes/${id}`,
                {
                    method:
                        'DELETE'
                }
            );


            await cargarClientes();


            mostrarMensajeClientes(
                'Cliente desactivado correctamente.',
                'success'
            );


        } catch (error) {

            mostrarMensajeClientes(
                error.message,
                'error'
            );

        }

    };


function mostrarMensajeClientes(
    mensaje,
    tipo
) {

    clientesMessage.textContent =
        mensaje;


    clientesMessage.className =
        `module-message ${tipo}`;

}


/* =========================================================
   PRODUCTOS
   ========================================================= */

async function cargarCategoriasProducto() {

    const respuesta =
        await apiFetch(
            '/productos/categorias'
        );


    categoriasActuales =
        respuesta.categorias || [];


    categoriaProducto.innerHTML =
        `
        <option value="">
            Seleccione...
        </option>
        ` +
        categoriasActuales
            .map(
                categoria =>
                    `
                    <option
                        value="${categoria.id_categoria}"
                    >
                        ${escaparHTML(
                            categoria.nombre
                        )}
                    </option>
                    `
            )
            .join('');

}


async function cargarProductos(
    buscar = ''
) {

    try {

        const respuesta =
            await apiFetch(
                `/productos?buscar=${encodeURIComponent(buscar)}`
            );


        productosActuales =
            respuesta.productos || [];


        renderizarProductos();


    } catch (error) {

        mostrarMensajeProductos(
            error.message,
            'error'
        );

    }

}


function renderizarProductos() {

    totalProductosTabla.textContent =
        productosActuales.length;


    productosTableBody.innerHTML =
        productosActuales.length
            ? productosActuales
                .map(
                    producto =>
                        `
                        <tr>

                            <td>
                                ${producto.id_producto}
                            </td>

                            <td>
                                ${escaparHTML(
                                    producto.codigo
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    producto.nombre
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    producto.categoria || '-'
                                )}
                            </td>

                            <td>
                                ${moneda(
                                    producto.precio
                                )}
                            </td>

                            <td>
                                ${producto.stock}
                                ${
                                    Number(producto.stock_bajo) === 1
                                        ? '<br><span class="badge badge-inactive" style="margin-top:4px;">STOCK BAJO</span>'
                                        : ''
                                }
                            </td>

                            <td>
                                ${producto.stock_minimo ?? 5}
                            </td>

                            <td>

                                <span
                                    class="badge ${
                                        producto.estado
                                            ? 'badge-active'
                                            : 'badge-inactive'
                                    }"
                                >
                                    ${
                                        producto.estado
                                            ? 'ACTIVO'
                                            : 'INACTIVO'
                                    }
                                </span>

                            </td>

                            <td>

                                <div class="table-actions">

                                    <button
                                        class="btn-table"
                                        onclick="verKardexProducto(${producto.id_producto})"
                                    >
                                        Kardex
                                    </button>

                                    ${
                                        usuarioActual.rol ===
                                        'ADMINISTRADOR'
                                            ? `
                                                <button
                                                    class="btn-table"
                                                    onclick="editarProducto(${producto.id_producto})"
                                                >
                                                    Editar
                                                </button>
                                                <button class="btn-table" onclick="dmvFichasDesdeProducto(${producto.id_producto})">Ficha técnica</button>

                                                ${
                                                    producto.estado
                                                        ? `
                                                            <button
                                                                class="btn-danger"
                                                                onclick="desactivarProducto(${producto.id_producto})"
                                                            >
                                                                Desactivar
                                                            </button>
                                                          `
                                                        : ''
                                                }
                                              `
                                            : ''
                                    }

                                </div>

                            </td>

                        </tr>
                        `
                )
                .join('')
            : `
                <tr>
                    <td
                        colspan="10"
                        class="table-empty"
                    >
                        No se encontraron productos.
                    </td>
                </tr>
              `;


    if (
        typeof window.cargarAlertasInventario ===
        'function'
    ) {

        window.cargarAlertasInventario();

    }

}


btnBuscarProducto.addEventListener(
    'click',
    () =>
        cargarProductos(
            buscarProducto.value.trim()
        )
);


btnRecargarProductos.addEventListener(
    'click',

    () => {

        buscarProducto.value =
            '';

        cargarProductos();

    }
);


btnNuevoProducto.addEventListener(
    'click',
    () =>
        abrirProductoModal()
);


async function abrirProductoModal(
    producto = null
) {

    productoForm.reset();

    productoId.value =
        '';


    await cargarCategoriasProducto();


    if (producto) {

        productoModalTitle.textContent =
            'Editar producto';

        productoId.value =
            producto.id_producto;

        categoriaProducto.value =
            producto.id_categoria;

        codigoProducto.value =
            producto.codigo || '';

        nombreProducto.value =
            producto.nombre || '';

        descripcionProducto.value =
            producto.descripcion || '';

        precioProducto.value =
            producto.precio || 0;

        stockProducto.value =
            producto.stock || 0;

        stockProducto.disabled = true;
        stockProducto.title = 'El stock se modifica únicamente desde Almacén → Ajustes de inventario';

        stockMinimoProducto.value =
            producto.stock_minimo ?? 5;

    } else {

        productoModalTitle.textContent =
            'Nuevo producto';

        stockProducto.value =
            0;

        stockProducto.disabled = false;
        stockProducto.title = '';

        stockMinimoProducto.value =
            5;

    }


    productoModal.classList.remove(
        'hidden'
    );

}


window.editarProducto =
    async id => {

        try {

            const respuesta =
                await apiFetch(
                    `/productos/${id}`
                );


            abrirProductoModal(
                respuesta.producto
            );

        } catch (error) {

            mostrarMensajeProductos(
                error.message,
                'error'
            );

        }

    };


function cerrarProductoModal() {

    productoModal.classList.add(
        'hidden'
    );

}


btnCerrarProductoModal.addEventListener(
    'click',
    cerrarProductoModal
);


btnCancelarProducto.addEventListener(
    'click',
    cerrarProductoModal
);


productoForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();


        const id =
            Number(
                productoId.value
            );


        const datos = {

            id_categoria:
                Number(
                    categoriaProducto.value
                ),

            codigo:
                codigoProducto.value.trim(),

            nombre:
                nombreProducto.value.trim(),

            descripcion:
                descripcionProducto.value.trim(),

            precio:
                Number(
                    precioProducto.value
                ),

            stock:
                Number(
                    stockProducto.value
                ),

            stock_minimo:
                Number(
                    stockMinimoProducto.value
                )

        };


        try {

            await apiFetch(
                id
                    ? `/productos/${id}`
                    : '/productos',
                {
                    method:
                        id
                            ? 'PUT'
                            : 'POST',

                    body:
                        JSON.stringify(
                            datos
                        )
                }
            );


            cerrarProductoModal();

            await cargarProductos();


            mostrarMensajeProductos(
                'Producto guardado correctamente.',
                'success'
            );


            cargarDashboard();


        } catch (error) {

            productoFormMessage.textContent =
                error.message;


            productoFormMessage.className =
                'module-message error';

        }

    }
);


window.actualizarStockProducto = async () => {
    alert('Los cambios de stock se registran en Almacén → Ajustes de inventario.');
};


window.desactivarProducto =
    async id => {

        if (
            !confirm(
                '¿Deseas desactivar este producto?'
            )
        ) {
            return;
        }


        await apiFetch(
            `/productos/${id}`,
            {
                method:
                    'DELETE'
            }
        );


        await cargarProductos();

};


function mostrarMensajeProductos(
    mensaje,
    tipo
) {

    productosMessage.textContent =
        mensaje;


    productosMessage.className =
        `module-message ${tipo}`;

}


/* =========================================================
   COTIZACIONES
   ========================================================= */

async function cargarCotizaciones(
    buscar = ''
) {

    try {

        const respuesta =
            await apiFetch(
                `/cotizaciones?buscar=${encodeURIComponent(buscar)}`
            );


        cotizacionesActuales =
            respuesta.cotizaciones || [];


        renderizarCotizaciones();


    } catch (error) {

        mostrarMensajeCotizaciones(
            error.message,
            'error'
        );

    }

}


function renderizarCotizaciones() {

    totalCotizacionesTabla.textContent =
        cotizacionesActuales.length;


    cotizacionesTableBody.innerHTML =
        cotizacionesActuales.length
            ? cotizacionesActuales
                .map(
                    cotizacion => {

                        const estado =
                            String(
                                cotizacion.estado ||
                                ''
                            ).toUpperCase();


                        return `
                            <tr>

                                <td>
                                    #${cotizacion.id_cotizacion}
                                </td>

                                <td>

                                    ${escaparHTML(
                                        cotizacion.cliente ||
                                        ''
                                    )}

                                    <br>

                                    <small>
                                        ${escaparHTML(
                                            cotizacion.numero_documento ||
                                            ''
                                        )}
                                    </small>

                                </td>

                                <td>
                                    ${formatearFecha(
                                        cotizacion.fecha
                                    )}
                                </td>

                                <td>
                                    ${moneda(
                                        cotizacion.subtotal
                                    )}
                                </td>

                                <td>
                                    ${moneda(
                                        cotizacion.igv
                                    )}
                                </td>

                                <td>

                                    <strong>
                                        ${moneda(
                                            cotizacion.total
                                        )}
                                    </strong>

                                </td>

                                <td>
                                    <strong>${cotizacion.fecha_vencimiento ? formatearFecha(cotizacion.fecha_vencimiento).split(',')[0] : '-'}</strong>
                                    <br>
                                    <small>${Number(cotizacion.validez_dias || 15)} día(s)</small>
                                </td>

                                <td>

                                    <span class="badge ${
                                        [
                                            'RECHAZADA',
                                            'ANULADA',
                                            'VENCIDA'
                                        ].includes(
                                            estado
                                        )
                                            ? 'badge-inactive'
                                            : 'badge-active'
                                    }">

                                        ${escaparHTML(
                                            estado
                                        )}

                                    </span>

                                </td>

                                <td>

                                    <div class="table-actions">

                                        <button
                                            class="btn-table"
                                            onclick="verCotizacion(${cotizacion.id_cotizacion})"
                                        >
                                            Ver
                                        </button>

                                        <button
                                            class="btn-table"
                                            onclick="descargarPdfCotizacion(${cotizacion.id_cotizacion})"
                                        >
                                            PDF
                                        </button>

                                        <button
                                            class="btn-table"
                                            onclick="enviarWhatsAppCotizacion(${cotizacion.id_cotizacion})"
                                        >
                                            WhatsApp
                                        </button>


                                        ${
                                            estado ===
                                            'PENDIENTE'
                                                ? `
                                                    <button
                                                        class="btn-table"
                                                        onclick="cambiarEstadoCotizacion(${cotizacion.id_cotizacion}, 'APROBADA')"
                                                    >
                                                        Aprobar
                                                    </button>

                                                    <button
                                                        class="btn-danger"
                                                        onclick="cambiarEstadoCotizacion(${cotizacion.id_cotizacion}, 'RECHAZADA')"
                                                    >
                                                        Rechazar
                                                    </button>
                                                  `
                                                : ''
                                        }


                                        ${
                                            estado ===
                                            'APROBADA'
                                                ? `
                                                    <button
                                                        class="btn-primary"
                                                        style="
                                                            min-height: 34px;
                                                            padding: 0 10px;
                                                        "
                                                        onclick="convertirCotizacionVenta(${cotizacion.id_cotizacion})"
                                                    >
                                                        Vender
                                                    </button>
                                                  `
                                                : ''
                                        }

                                    </div>

                                </td>

                            </tr>
                        `;

                    }
                )
                .join('')
            : `
                <tr>
                    <td
                        colspan="9"
                        class="table-empty"
                    >
                        No se encontraron cotizaciones.
                    </td>
                </tr>
              `;

}


btnBuscarCotizacion.addEventListener(
    'click',
    () =>
        cargarCotizaciones(
            buscarCotizacion.value.trim()
        )
);


btnRecargarCotizaciones.addEventListener(
    'click',

    () => {

        buscarCotizacion.value =
            '';

        cargarCotizaciones();

    }
);


btnNuevaCotizacion.addEventListener(
    'click',
    abrirCotizacionModal
);


async function abrirCotizacionModal() {

    cotizacionForm.reset();

    if (validezCotizacion) validezCotizacion.value = '15';
    if (observacionesCotizacion) observacionesCotizacion.value = '';
    if (condicionesCotizacion) condicionesCotizacion.value = '';

    itemsCotizacion =
        [];


    const [
        clientes,
        productos
    ] =
        await Promise.all([

            apiFetch('/clientes'),
            apiFetch('/productos')

        ]);


    clientesActuales =
        clientes.clientes || [];


    productosActuales =
        productos.productos || [];


    clienteCotizacion.innerHTML =
        `
        <option value="">
            Seleccione un cliente...
        </option>
        ` +
        clientesActuales
            .filter(
                c => c.estado
            )
            .map(
                c =>
                    `
                    <option value="${c.id_cliente}">
                        ${escaparHTML(
                            c.numero_documento
                        )}
                        -
                        ${escaparHTML(
                            c.nombres_razon_social
                        )}
                    </option>
                    `
            )
            .join('');


    productoCotizacion.innerHTML =
        `
        <option value="">
            Seleccione...
        </option>
        ` +
        productosActuales
            .filter(
                p => p.estado
            )
            .map(
                p =>
                    `
                    <option value="${p.id_producto}">
                        ${escaparHTML(
                            p.codigo
                        )}
                        -
                        ${escaparHTML(
                            p.nombre
                        )}
                        |
                        ${moneda(
                            p.precio
                        )}
                        |
                        Stock ${p.stock}
                    </option>
                    `
            )
            .join('');


    renderizarDetalleCotizacion();


    cotizacionModal.classList.remove(
        'hidden'
    );

}


btnAgregarProductoCotizacion.addEventListener(
    'click',

    () => {

        const id =
            Number(
                productoCotizacion.value
            );


        const cantidad =
            Number(
                cantidadCotizacion.value
            );


        const producto =
            productosActuales.find(
                p =>
                    Number(
                        p.id_producto
                    ) ===
                    id
            );


        if (
            !producto ||
            !Number.isInteger(cantidad) ||
            cantidad <= 0
        ) {

            return;

        }


        if (
            itemsCotizacion.some(
                i =>
                    Number(
                        i.id_producto
                    ) ===
                    id
            )
        ) {

            alert(
                'Producto ya agregado.'
            );

            return;

        }


        if (
            cantidad >
            producto.stock
        ) {

            alert(
                `Stock disponible: ${producto.stock}`
            );

            return;

        }


        itemsCotizacion.push({

            id_producto:
                producto.id_producto,

            codigo:
                producto.codigo,

            nombre:
                producto.nombre,

            precio:
                Number(
                    producto.precio
                ),

            cantidad

        });


        renderizarDetalleCotizacion();

    }
);


function renderizarDetalleCotizacion() {

    detalleCotizacionBody.innerHTML =
        itemsCotizacion.length
            ? itemsCotizacion
                .map(
                    item =>
                        `
                        <tr>

                            <td>
                                ${escaparHTML(
                                    item.codigo
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    item.nombre
                                )}
                            </td>

                            <td>
                                ${moneda(
                                    item.precio
                                )}
                            </td>

                            <td>
                                ${item.cantidad}
                            </td>

                            <td>
                                ${moneda(
                                    item.precio *
                                    item.cantidad
                                )}
                            </td>

                            <td>

                                <button
                                    type="button"
                                    class="btn-danger"
                                    onclick="quitarProductoCotizacion(${item.id_producto})"
                                >
                                    Quitar
                                </button>

                            </td>

                        </tr>
                        `
                )
                .join('')
            : `
                <tr>
                    <td
                        colspan="6"
                        class="table-empty"
                    >
                        Agregue productos.
                    </td>
                </tr>
              `;


    let subtotal =
        0;


    itemsCotizacion.forEach(
        i => {

            subtotal +=
                i.precio *
                i.cantidad;

        }
    );


    subtotalCotizacion.textContent =
        moneda(
            subtotal
        );


    igvCotizacion.textContent =
        moneda(
            subtotal *
            0.18
        );


    totalCotizacion.textContent =
        moneda(
            subtotal *
            1.18
        );

}


window.quitarProductoCotizacion =
    id => {

        itemsCotizacion =
            itemsCotizacion.filter(
                i =>
                    Number(
                        i.id_producto
                    ) !==
                    Number(id)
            );


        renderizarDetalleCotizacion();

    };


cotizacionForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();


        const idCliente =
            Number(
                clienteCotizacion.value
            );


        if (
            !idCliente ||
            itemsCotizacion.length === 0
        ) {

            cotizacionFormMessage.textContent =
                'Seleccione un cliente y agregue productos.';


            cotizacionFormMessage.className =
                'module-message error';


            return;

        }


        try {

            const respuesta =
                await apiFetch(
                    '/cotizaciones',
                    {
                        method:
                            'POST',

                        body:
                            JSON.stringify({

                                id_cliente:
                                    idCliente,

                                productos:
                                    itemsCotizacion.map(
                                        i => ({

                                            id_producto:
                                                i.id_producto,

                                            cantidad:
                                                i.cantidad

                                        })
                                    ),

                                validez_dias:
                                    Number(validezCotizacion?.value || 15),

                                observaciones:
                                    observacionesCotizacion?.value || '',

                                condiciones_comerciales:
                                    condicionesCotizacion?.value || ''

                            })
                    }
                );


            cerrarCotizacionModal();


            await cargarCotizaciones();


            mostrarMensajeCotizaciones(
                `Cotización #${respuesta.id_cotizacion} registrada.`,
                'success'
            );


        } catch (error) {

            cotizacionFormMessage.textContent =
                error.message;


            cotizacionFormMessage.className =
                'module-message error';

        }

    }
);


function cerrarCotizacionModal() {

    cotizacionModal.classList.add(
        'hidden'
    );

}


btnCerrarCotizacionModal.addEventListener(
    'click',
    cerrarCotizacionModal
);


btnCancelarCotizacion.addEventListener(
    'click',
    cerrarCotizacionModal
);


window.verCotizacion =
    async id => {

        try {

            const respuesta =
                await apiFetch(
                    `/cotizaciones/${id}`
                );


            const c =
                respuesta.cotizacion;


            detalleCotizacionTitulo.textContent =
                `Cotización #${c.id_cotizacion}`;


            detalleCotizacionContenido.innerHTML =
                crearDetalleDocumento(
                    c,
                    c.detalle || [],
                    'cotizacion'
                );


            cotizacionDetalleModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensajeCotizaciones(
                error.message,
                'error'
            );

        }

    };


btnCerrarDetalleCotizacion.addEventListener(
    'click',
    () =>
        cotizacionDetalleModal.classList.add(
            'hidden'
        )
);


btnCerrarDetalleCotizacionAbajo.addEventListener(
    'click',
    () =>
        cotizacionDetalleModal.classList.add(
            'hidden'
        )
);


window.descargarPdfCotizacion = async id => {
    try {
        const response = await fetch(`${API}/cotizaciones/${id}/pdf`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        if (response.status === 401) {
            cerrarSesion();
            throw new Error('La sesión ha expirado');
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.mensaje || 'No se pudo descargar el PDF');
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Cotizacion-DMV-${String(id).padStart(6,'0')}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    } catch (error) {
        mostrarMensajeCotizaciones(error.message, 'error');
    }
};


window.cambiarEstadoCotizacion =
    async (
        id,
        estado
    ) => {

        if (
            !confirm(
                `¿Cambiar a ${estado}?`
            )
        ) {
            return;
        }


        await apiFetch(
            `/cotizaciones/${id}/estado`,
            {
                method:
                    'PATCH',

                body:
                    JSON.stringify({
                        estado
                    })
            }
        );


        await cargarCotizaciones();

};


window.convertirCotizacionVenta =
    async id => {

        if (
            !confirm(
                '¿Registrar esta cotización como venta?'
            )
        ) {
            return;
        }


        const respuesta =
            await apiFetch(
                `/ventas/desde-cotizacion/${id}`,
                {
                    method:
                        'POST'
                }
            );


        await cargarCotizaciones();


        mostrarMensajeCotizaciones(
            `Venta #${respuesta.venta.id_venta} registrada.`,
            'success'
        );

};


function mostrarMensajeCotizaciones(
    mensaje,
    tipo
) {

    cotizacionesMessage.textContent =
        mensaje;


    cotizacionesMessage.className =
        `module-message ${tipo}`;

}


/* =========================================================
   VENTAS
   ========================================================= */

async function cargarVentas(
    buscar = ''
) {

    try {

        const respuesta =
            await apiFetch(
                `/ventas?buscar=${encodeURIComponent(buscar)}`
            );


        ventasActuales =
            respuesta.ventas || [];


        renderizarVentas();


    } catch (error) {

        mostrarMensajeVentas(
            error.message,
            'error'
        );

    }

}


function renderizarVentas() {

    totalVentasTabla.textContent =
        ventasActuales.length;


    const total =
        ventasActuales.reduce(
            (
                acumulado,
                venta
            ) =>
                acumulado +
                Number(
                    venta.total || 0
                ),
            0
        );


    importeVentasTabla.textContent =
        moneda(total);


    ventasTableBody.innerHTML =
        ventasActuales.length
            ? ventasActuales
                .map(
                    venta =>
                        `
                        <tr>

                            <td>
                                #${venta.id_venta}
                            </td>

                            <td>
                                ${escaparHTML(venta.origen || (venta.id_servicio ? 'SERVICIO' : 'COTIZACION'))}
                            </td>

                            <td>
                                ${
                                    venta.id_servicio
                                        ? `Servicio #${venta.id_servicio}`
                                        : venta.id_cotizacion
                                            ? `Cotización #${venta.id_cotizacion}`
                                            : '-'
                                }
                            </td>

                            <td>
                                ${escaparHTML(
                                    venta.cliente || ''
                                )}
                                <br>
                                <small>
                                    ${escaparHTML(
                                        venta.numero_documento || ''
                                    )}
                                </small>
                            </td>

                            <td>
                                ${formatearFecha(
                                    venta.fecha
                                )}
                            </td>

                            <td>
                                ${escaparHTML(
                                    venta.usuario_registro || ''
                                )}
                            </td>

                            <td>
                                <strong>
                                    ${moneda(
                                        venta.total
                                    )}
                                </strong>
                            </td>

                            <td>
                                ${escaparHTML(
                                    venta.metodo_pago || 'EFECTIVO'
                                )}
                            </td>

                            <td>
                                <span class="badge badge-active">
                                    ${escaparHTML(
                                        venta.estado || ''
                                    )}
                                </span>
                            </td>

                            <td>
                                <button
                                    class="btn-table"
                                    onclick="verVenta(${venta.id_venta})"
                                >
                                    Ver detalle
                                </button>


                                <button
                                    class="btn-table"
                                    onclick="enviarWhatsAppVenta(${venta.id_venta})"
                                >
                                    WhatsApp
                                </button>
                            </td>

                        </tr>
                        `
                )
                .join('')
            : `
                <tr>
                    <td
                        colspan="9"
                        class="table-empty"
                    >
                        No se encontraron ventas.
                    </td>
                </tr>
              `;

}


btnBuscarVenta.addEventListener(
    'click',
    () =>
        cargarVentas(
            buscarVenta.value.trim()
        )
);


btnRecargarVentas.addEventListener(
    'click',

    () => {

        buscarVenta.value =
            '';

        cargarVentas();

    }
);


btnIrCotizaciones.addEventListener(
    'click',
    () =>
        mostrarSeccion(
            'cotizaciones'
        )
);


window.verVenta =
    async id => {

        try {

            const respuesta =
                await apiFetch(
                    `/ventas/${id}`
                );


            ventaSeleccionada =
                respuesta.venta;


            ventaDetalleTitulo.textContent =
                `Venta #${ventaSeleccionada.id_venta}`;


            ventaDetalleContenido.innerHTML =
                crearDetalleDocumento(
                    ventaSeleccionada,
                    ventaSeleccionada.detalle ||
                    [],
                    'venta'
                );


            ventaDetalleModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensajeVentas(
                error.message,
                'error'
            );

        }

    };


function cerrarVentaDetalle() {

    ventaDetalleModal.classList.add(
        'hidden'
    );

}


btnCerrarVentaDetalle.addEventListener(
    'click',
    cerrarVentaDetalle
);


btnCerrarVentaDetalleAbajo.addEventListener(
    'click',
    cerrarVentaDetalle
);


btnImprimirVenta.addEventListener(
    'click',

    () => {

        if (
            !ventaSeleccionada
        ) {
            return;
        }


        const ventana =
            window.open(
                '',
                '_blank'
            );


        ventana.document.write(
            `
            <!DOCTYPE html>
            <html>

            <head>

                <meta charset="UTF-8">

                <title>
                    Venta ${ventaSeleccionada.id_venta}
                </title>

                <style>

                    body {
                        font-family: Arial;
                        padding: 35px;
                        color: #172033;
                    }

                    h1 {
                        color: #0b2545;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 20px;
                    }

                    th,
                    td {
                        border-bottom: 1px solid #ddd;
                        padding: 10px;
                        text-align: left;
                    }

                    th {
                        background: #0b2545;
                        color: white;
                    }

                </style>

            </head>

            <body>

                <h1>
                    DMV Suministros e Ingeniería
                </h1>

                <h2>
                    Comprobante de Venta
                    #${ventaSeleccionada.id_venta}
                </h2>

                ${
                    crearDetalleDocumento(
                        ventaSeleccionada,
                        ventaSeleccionada.detalle ||
                        [],
                        'venta'
                    )
                }

                <script>
                    window.onload = () => window.print();
                <\/script>

            </body>

            </html>
            `
        );


        ventana.document.close();

    }
);


function mostrarMensajeVentas(
    mensaje,
    tipo
) {

    ventasMessage.textContent =
        mensaje;


    ventasMessage.className =
        `module-message ${tipo}`;

}


/* =========================================================
   SERVICIOS TÉCNICOS
   ========================================================= */

async function cargarServicios(
    buscar = ''
) {

    try {

        serviciosTableBody.innerHTML =
            `
            <tr>

                <td
                    colspan="7"
                    class="table-empty"
                >
                    Cargando servicios...
                </td>

            </tr>
            `;


        limpiarMensajeServicios();


        const respuesta =
            await apiFetch(
                `/servicios?buscar=${encodeURIComponent(buscar)}`
            );


        serviciosActuales =
            respuesta.servicios || [];


        renderizarServicios();


    } catch (error) {

        serviciosTableBody.innerHTML =
            `
            <tr>

                <td
                    colspan="7"
                    class="table-empty"
                >
                    No se pudieron cargar los servicios.
                </td>

            </tr>
            `;


        mostrarMensajeServicios(
            error.message,
            'error'
        );

    }

}


/* =========================================================
   RENDER SERVICIOS
   ========================================================= */

function renderizarServicios() {

    totalServiciosTabla.textContent =
        serviciosActuales.length;


    servicioStatTotal.textContent =
        serviciosActuales.length;


    servicioStatPendientes.textContent =
        serviciosActuales.filter(
            s =>
                [
                    'PENDIENTE',
                    'ASIGNADO',
                    'EN PROCESO'
                ].includes(
                    String(
                        s.estado || ''
                    ).toUpperCase()
                )
        ).length;


    servicioStatFinalizados.textContent =
        serviciosActuales.filter(
            s =>
                String(
                    s.estado || ''
                ).toUpperCase() ===
                'FINALIZADO'
        ).length;


    if (
        serviciosActuales.length === 0
    ) {

        serviciosTableBody.innerHTML =
            `
            <tr>

                <td
                    colspan="7"
                    class="table-empty"
                >
                    No se encontraron servicios.
                </td>

            </tr>
            `;


        return;

    }


    serviciosTableBody.innerHTML =
        serviciosActuales
            .map(
                servicio => {

                    const estado =
                        String(
                            servicio.estado || ''
                        ).toUpperCase();


                    let badge =
                        'badge-active';


                    if (
                        estado ===
                        'CANCELADO'
                    ) {

                        badge =
                            'badge-inactive';

                    }


                    let acciones =
                        `
                        <button
                            class="btn-table"
                            onclick="verServicio(${servicio.id_servicio})"
                        >
                            Ver
                        </button>

                        <button
                            class="btn-table"
                            onclick="enviarWhatsAppServicio(${servicio.id_servicio})"
                        >
                            WhatsApp
                        </button>
                        `;


                    if (usuarioActual.rol === 'ADMINISTRADOR') {
                        acciones += `<button class="btn-table" onclick="window.dmvTallerAbrir(${Number(servicio.id_servicio)})">Taller</button>`;
                    }

                    if (
                        usuarioActual.rol ===
                        'ADMINISTRADOR' &&
                        [
                            'PENDIENTE',
                            'ASIGNADO'
                        ].includes(
                            estado
                        )
                    ) {

                        acciones +=
                            `
                            <button
                                class="btn-table"
                                onclick="abrirAsignacionTecnico(${servicio.id_servicio})"
                            >
                                ${
                                    servicio.id_tecnico
                                        ? 'Reasignar'
                                        : 'Asignar'
                                }
                            </button>
                            `;

                    }


                    if (
                        [
                            'ADMINISTRADOR',
                            'TECNICO'
                        ].includes(
                            usuarioActual.rol
                        ) &&
                        estado !==
                        'FINALIZADO' &&
                        estado !==
                        'CANCELADO'
                    ) {

                        acciones +=
                            `
                            <button
                                class="btn-primary"
                                style="
                                    min-height: 34px;
                                    padding: 0 11px;
                                "
                                onclick="abrirEstadoServicio(${servicio.id_servicio})"
                            >
                                Estado
                            </button>
                            `;

                    }


                    if (
                        [
                            'ADMINISTRADOR',
                            'VENTAS'
                        ].includes(usuarioActual.rol) &&
                        estado === 'FINALIZADO'
                    ) {

                        if (servicio.id_venta) {
                            acciones += `
                                <button
                                    class="btn-table"
                                    onclick="verVenta(${servicio.id_venta})"
                                >
                                    Venta #${servicio.id_venta}
                                </button>
                            `;
                        } else {
                            acciones += `
                                <button
                                    class="btn-primary"
                                    style="min-height:34px;padding:0 11px;"
                                    onclick="abrirCobroServicio(${servicio.id_servicio})"
                                >
                                    Cobrar
                                </button>
                            `;
                        }

                    }


                    return `
                        <tr>

                            <td>
                                #${servicio.id_servicio}
                            </td>

                            <td>

                                <strong>
                                    ${escaparHTML(
                                        servicio.cliente || ''
                                    )}
                                </strong>

                                <br>

                                <small>
                                    ${escaparHTML(
                                        servicio.numero_documento || ''
                                    )}
                                </small>

                            </td>

                            <td>
                                ${escaparHTML(
                                    servicio.descripcion || ''
                                )}
                            </td>

                            <td>

                                ${
                                    servicio.id_tecnico
                                        ? escaparHTML(
                                            servicio.tecnico || ''
                                        )
                                        : `
                                            <span
                                                style="
                                                    color: #d97706;
                                                    font-weight: 700;
                                                "
                                            >
                                                SIN ASIGNAR
                                            </span>
                                          `
                                }

                            </td>

                            <td>
                                ${formatearFecha(
                                    servicio.fecha_registro
                                )}
                            </td>

                            <td>

                                <span
                                    class="badge ${badge}"
                                >
                                    ${escaparHTML(
                                        estado
                                    )}
                                </span>

                                ${
                                    estado === 'FINALIZADO'
                                        ? `
                                            <br>
                                            <small style="display:inline-block;margin-top:5px;font-weight:700;">
                                                ${escaparHTML(servicio.estado_cobro || 'PENDIENTE COBRO')}
                                            </small>
                                          `
                                        : ''
                                }

                            </td>

                            <td>

                                <div class="table-actions">
                                    ${acciones}
                                </div>

                            </td>

                        </tr>
                    `;

                }
            )
            .join('');

}


/* =========================================================
   BUSCAR SERVICIOS
   ========================================================= */

btnBuscarServicio.addEventListener(
    'click',

    () => {

        cargarServicios(
            buscarServicio.value.trim()
        );

    }
);


buscarServicio.addEventListener(
    'keydown',

    event => {

        if (
            event.key ===
            'Enter'
        ) {

            cargarServicios(
                buscarServicio.value.trim()
            );

        }

    }
);


btnRecargarServicios.addEventListener(
    'click',

    () => {

        buscarServicio.value =
            '';


        cargarServicios();

    }
);


/* =========================================================
   NUEVO SERVICIO
   ========================================================= */

btnNuevoServicio.addEventListener(
    'click',

    async () => {

        try {

            servicioForm.reset();


            servicioFormMessage.className =
                'module-message hidden';


            const respuesta =
                await apiFetch(
                    '/clientes'
                );


            clientesActuales =
                respuesta.clientes || [];


            clienteServicio.innerHTML =
                `
                <option value="">
                    Seleccione un cliente...
                </option>
                ` +
                clientesActuales
                    .filter(
                        cliente =>
                            Boolean(
                                cliente.estado
                            )
                    )
                    .map(
                        cliente =>
                            `
                            <option
                                value="${cliente.id_cliente}"
                            >
                                ${escaparHTML(
                                    cliente.numero_documento
                                )}
                                -
                                ${escaparHTML(
                                    cliente.nombres_razon_social
                                )}
                            </option>
                            `
                    )
                    .join('');


            servicioModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensajeServicios(
                error.message,
                'error'
            );

        }

    }
);


/* =========================================================
   GUARDAR SERVICIO
   ========================================================= */

servicioForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();


        const idCliente =
            Number(
                clienteServicio.value
            );


        const descripcion =
            descripcionServicio.value.trim();


        const observaciones =
            observacionesServicio.value.trim();


        if (
            !idCliente ||
            !descripcion
        ) {

            servicioFormMessage.textContent =
                'Seleccione un cliente e ingrese la descripción.';


            servicioFormMessage.className =
                'module-message error';


            return;

        }


        try {

            btnGuardarServicio.disabled =
                true;


            btnGuardarServicio.textContent =
                'Registrando...';


            const respuesta =
                await apiFetch(
                    '/servicios',
                    {
                        method:
                            'POST',

                        body:
                            JSON.stringify({

                                id_cliente:
                                    idCliente,

                                descripcion,

                                observaciones

                            })
                    }
                );


            cerrarServicioModal();


            await cargarServicios();


            mostrarMensajeServicios(
                `Servicio #${respuesta.id_servicio} registrado correctamente.`,
                'success'
            );


            cargarDashboard();


        } catch (error) {

            servicioFormMessage.textContent =
                error.message;


            servicioFormMessage.className =
                'module-message error';


        } finally {

            btnGuardarServicio.disabled =
                false;


            btnGuardarServicio.textContent =
                'Registrar servicio';

        }

    }
);


/* =========================================================
   CERRAR NUEVO SERVICIO
   ========================================================= */

function cerrarServicioModal() {

    servicioModal.classList.add(
        'hidden'
    );

}


btnCerrarServicioModal.addEventListener(
    'click',
    cerrarServicioModal
);


btnCancelarServicio.addEventListener(
    'click',
    cerrarServicioModal
);


/* =========================================================
   ASIGNAR TÉCNICO
   ========================================================= */

window.abrirAsignacionTecnico =
    async function (
        idServicio
    ) {

        try {

            asignarTecnicoForm.reset();


            asignarTecnicoMessage.className =
                'module-message hidden';


            servicioAsignarId.value =
                idServicio;


            const respuesta =
                await apiFetch(
                    '/servicios/tecnicos'
                );


            tecnicosActuales =
                respuesta.tecnicos || [];


            tecnicoServicio.innerHTML =
                `
                <option value="">
                    Seleccione un técnico...
                </option>
                ` +
                tecnicosActuales
                    .map(
                        tecnico =>
                            `
                            <option
                                value="${tecnico.id_usuario}"
                            >
                                ${escaparHTML(
                                    tecnico.nombres
                                )}
                                ${escaparHTML(
                                    tecnico.apellidos
                                )}
                                -
                                ${escaparHTML(
                                    tecnico.usuario
                                )}
                            </option>
                            `
                    )
                    .join('');


            asignarTecnicoModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensajeServicios(
                error.message,
                'error'
            );

        }

    };


asignarTecnicoForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();


        const idServicio =
            Number(
                servicioAsignarId.value
            );


        const idTecnico =
            Number(
                tecnicoServicio.value
            );


        if (
            !idServicio ||
            !idTecnico
        ) {

            asignarTecnicoMessage.textContent =
                'Seleccione un técnico.';


            asignarTecnicoMessage.className =
                'module-message error';


            return;

        }


        try {

            btnGuardarAsignacion.disabled =
                true;


            await apiFetch(
                `/servicios/${idServicio}/asignar`,
                {
                    method:
                        'PATCH',

                    body:
                        JSON.stringify({

                            id_tecnico:
                                idTecnico

                        })
                }
            );


            cerrarAsignacionTecnico();


            await cargarServicios();


            mostrarMensajeServicios(
                'Técnico asignado correctamente.',
                'success'
            );


        } catch (error) {

            asignarTecnicoMessage.textContent =
                error.message;


            asignarTecnicoMessage.className =
                'module-message error';


        } finally {

            btnGuardarAsignacion.disabled =
                false;

        }

    }
);


function cerrarAsignacionTecnico() {

    asignarTecnicoModal.classList.add(
        'hidden'
    );

}


btnCerrarAsignarTecnico.addEventListener(
    'click',
    cerrarAsignacionTecnico
);


btnCancelarAsignarTecnico.addEventListener(
    'click',
    cerrarAsignacionTecnico
);


/* =========================================================
   CAMBIAR ESTADO
   ========================================================= */

window.abrirEstadoServicio =
    async function (
        idServicio
    ) {

        try {

            const respuesta =
                await apiFetch(
                    `/servicios/${idServicio}`
                );


            const servicio =
                respuesta.servicio;


            estadoServicioForm.reset();


            estadoServicioId.value =
                idServicio;


            observacionEstadoServicio.value =
                servicio.observaciones ||
                '';


            const estadoActual =
                String(
                    servicio.estado || ''
                ).toUpperCase();


            nuevoEstadoServicio.innerHTML =
                `
                <option value="">
                    Seleccione...
                </option>
                `;


            if (
                estadoActual ===
                'ASIGNADO'
            ) {

                nuevoEstadoServicio.insertAdjacentHTML(
                    'beforeend',
                    `
                    <option value="EN PROCESO">
                        EN PROCESO
                    </option>
                    `
                );

            }


            if (
                estadoActual ===
                'EN PROCESO'
            ) {

                nuevoEstadoServicio.insertAdjacentHTML(
                    'beforeend',
                    `
                    <option value="FINALIZADO">
                        FINALIZADO
                    </option>
                    `
                );

            }


            if (
                usuarioActual.rol ===
                'ADMINISTRADOR'
            ) {

                nuevoEstadoServicio.insertAdjacentHTML(
                    'beforeend',
                    `
                    <option value="CANCELADO">
                        CANCELADO
                    </option>
                    `
                );

            }


            estadoServicioModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensajeServicios(
                error.message,
                'error'
            );

        }

    };


estadoServicioForm.addEventListener(
    'submit',

    async event => {

        event.preventDefault();


        const idServicio =
            Number(
                estadoServicioId.value
            );


        const estado =
            nuevoEstadoServicio.value;


        const observaciones =
            observacionEstadoServicio.value.trim();


        if (
            !estado
        ) {

            estadoServicioMessage.textContent =
                'Seleccione un nuevo estado.';


            estadoServicioMessage.className =
                'module-message error';


            return;

        }


        try {

            btnGuardarEstadoServicio.disabled =
                true;


            await apiFetch(
                `/servicios/${idServicio}/estado`,
                {
                    method:
                        'PATCH',

                    body:
                        JSON.stringify({

                            estado,

                            observaciones

                        })
                }
            );


            cerrarEstadoServicio();


            await cargarServicios();


            mostrarMensajeServicios(
                `Servicio actualizado a ${estado}.`,
                'success'
            );


            cargarDashboard();


        } catch (error) {

            estadoServicioMessage.textContent =
                error.message;


            estadoServicioMessage.className =
                'module-message error';


        } finally {

            btnGuardarEstadoServicio.disabled =
                false;

        }

    }
);


function cerrarEstadoServicio() {

    estadoServicioModal.classList.add(
        'hidden'
    );

}


btnCerrarEstadoServicio.addEventListener(
    'click',
    cerrarEstadoServicio
);


btnCancelarEstadoServicio.addEventListener(
    'click',
    cerrarEstadoServicio
);


/* =========================================================
   VER DETALLE DEL SERVICIO
   ========================================================= */

window.verServicio =
    async function (
        idServicio
    ) {

        try {

            const respuesta =
                await apiFetch(
                    `/servicios/${idServicio}`
                );


            const servicio =
                respuesta.servicio;


            servicioDetalleTitulo.textContent =
                `Servicio #${servicio.id_servicio}`;


            servicioDetalleContenido.innerHTML =
                `
                <div
                    style="
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 18px;
                        margin-bottom: 22px;
                    "
                >

                    <div>
                        <small>Cliente</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                servicio.cliente || ''
                            )}
                        </strong>
                    </div>


                    <div>
                        <small>Documento</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                servicio.numero_documento || ''
                            )}
                        </strong>
                    </div>


                    <div>
                        <small>Teléfono</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                servicio.telefono || '-'
                            )}
                        </strong>
                    </div>


                    <div>
                        <small>Correo</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                servicio.correo || '-'
                            )}
                        </strong>
                    </div>


                    <div>
                        <small>Técnico asignado</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                servicio.tecnico ||
                                'SIN ASIGNAR'
                            )}
                        </strong>
                    </div>


                    <div>
                        <small>Estado</small>
                        <br>

                        <span
                            class="badge ${
                                servicio.estado ===
                                'CANCELADO'
                                    ? 'badge-inactive'
                                    : 'badge-active'
                            }"
                        >
                            ${escaparHTML(
                                servicio.estado || ''
                            )}
                        </span>

                    </div>


                    <div>
                        <small>Estado de cobro</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                servicio.estado_cobro || 'NO COBRABLE'
                            )}
                        </strong>
                    </div>

                    <div>
                        <small>Venta asociada</small>
                        <br>
                        <strong>
                            ${
                                servicio.id_venta
                                    ? `#${servicio.id_venta} · ${moneda(servicio.venta_total || 0)} · ${escaparHTML(servicio.venta_metodo_pago || '-')}`
                                    : '-'
                            }
                        </strong>
                    </div>

                    <div>
                        <small>Fecha de registro</small>
                        <br>
                        <strong>
                            ${formatearFecha(
                                servicio.fecha_registro
                            )}
                        </strong>
                    </div>


                    <div>
                        <small>Fecha de atención</small>
                        <br>
                        <strong>
                            ${formatearFecha(
                                servicio.fecha_atencion
                            )}
                        </strong>
                    </div>

                </div>


                <div
                    style="
                        padding: 18px;
                        border: 1px solid #e2e8f0;
                        border-radius: 10px;
                        margin-bottom: 15px;
                        background: #f8fafc;
                    "
                >

                    <small>
                        Descripción del servicio
                    </small>

                    <p
                        style="
                            margin-top: 8px;
                            line-height: 1.6;
                        "
                    >
                        ${escaparHTML(
                            servicio.descripcion || ''
                        )}
                    </p>

                </div>


                <div
                    style="
                        padding: 18px;
                        border: 1px solid #e2e8f0;
                        border-radius: 10px;
                        background: #f8fafc;
                    "
                >

                    <small>
                        Observaciones
                    </small>

                    <p
                        style="
                            margin-top: 8px;
                            line-height: 1.6;
                        "
                    >
                        ${escaparHTML(
                            servicio.observaciones ||
                            'Sin observaciones'
                        )}
                    </p>

                </div>
                `;


            servicioDetalleModal.classList.remove(
                'hidden'
            );


        } catch (error) {

            mostrarMensajeServicios(
                error.message,
                'error'
            );

        }

    };


function cerrarServicioDetalle() {

    servicioDetalleModal.classList.add(
        'hidden'
    );

}


btnCerrarServicioDetalle.addEventListener(
    'click',
    cerrarServicioDetalle
);


btnCerrarServicioDetalleAbajo.addEventListener(
    'click',
    cerrarServicioDetalle
);


/* =========================================================
   COBRO DE SERVICIO -> VENTA -> CAJA -> SUNAT
   ========================================================= */

function cerrarCobroServicio() {
    cobrarServicioModal?.classList.add('hidden');
    itemsCobroServicio = [];
    if (cobrarServicioMessage) {
        cobrarServicioMessage.className = 'module-message hidden';
        cobrarServicioMessage.textContent = '';
    }
}

function actualizarTotalesCobroServicio() {
    if (!cobrarServicioTotales) return;

    const valorServicio = Number(cobrarServicioPrecio?.value || 0);

    const valorProductos = itemsCobroServicio.reduce(
        (total, item) => {
            const producto = productosCobroServicio.find(
                p => Number(p.id_producto) === Number(item.id_producto)
            );
            const cantidad = Number(item.cantidad || 0);
            return total + (
                producto
                    ? Number(producto.precio || 0) * cantidad
                    : 0
            );
        },
        0
    );

    const subtotal = Math.max(0, valorServicio) + valorProductos;
    const igv = Math.round(subtotal * 0.18 * 100) / 100;
    const total = Math.round((subtotal + igv) * 100) / 100;

    cobrarServicioTotales.innerHTML = `
        Subtotal: <strong>${moneda(subtotal)}</strong>
        &nbsp; | &nbsp;
        IGV 18%: <strong>${moneda(igv)}</strong>
        &nbsp; | &nbsp;
        Total: <strong>${moneda(total)}</strong>
    `;
}

function renderProductosCobroServicio() {
    if (!cobrarServicioProductosBody) return;

    if (!itemsCobroServicio.length) {
        cobrarServicioProductosBody.innerHTML = `
            <tr>
                <td colspan="4" class="table-empty">
                    Sin productos adicionales.
                </td>
            </tr>
        `;
        actualizarTotalesCobroServicio();
        return;
    }

    cobrarServicioProductosBody.innerHTML =
        itemsCobroServicio.map(item => {
            const seleccionado = productosCobroServicio.find(
                p => Number(p.id_producto) === Number(item.id_producto)
            );

            const opciones = productosCobroServicio
                .filter(p => Boolean(p.estado))
                .map(p => `
                    <option
                        value="${p.id_producto}"
                        ${Number(p.id_producto) === Number(item.id_producto) ? 'selected' : ''}
                    >
                        ${escaparHTML(p.codigo || '')} - ${escaparHTML(p.nombre || '')} · ${moneda(p.precio)}
                    </option>
                `)
                .join('');

            return `
                <tr>
                    <td style="min-width:320px;">
                        <select
                            style="width:100%;"
                            onchange="actualizarProductoCobroServicio(${item.uid}, this.value)"
                        >
                            <option value="">Seleccione...</option>
                            ${opciones}
                        </select>
                    </td>
                    <td>
                        ${seleccionado ? Number(seleccionado.stock || 0) : '-'}
                    </td>
                    <td style="width:130px;">
                        <input
                            type="number"
                            min="1"
                            step="1"
                            value="${Number(item.cantidad || 1)}"
                            style="width:100%;"
                            onchange="actualizarCantidadProductoCobroServicio(${item.uid}, this.value)"
                        >
                    </td>
                    <td>
                        <button
                            type="button"
                            class="btn-danger"
                            onclick="quitarProductoCobroServicio(${item.uid})"
                        >Quitar</button>
                    </td>
                </tr>
            `;
        }).join('');

    actualizarTotalesCobroServicio();
}

window.actualizarProductoCobroServicio = function(uid, valor) {
    const item = itemsCobroServicio.find(x => x.uid === Number(uid));
    if (!item) return;
    item.id_producto = valor ? Number(valor) : null;
    renderProductosCobroServicio();
};

window.actualizarCantidadProductoCobroServicio = function(uid, valor) {
    const item = itemsCobroServicio.find(x => x.uid === Number(uid));
    if (!item) return;
    const cantidad = Number(valor);
    item.cantidad = Number.isInteger(cantidad) && cantidad > 0
        ? cantidad
        : 1;
    renderProductosCobroServicio();
};

window.quitarProductoCobroServicio = function(uid) {
    itemsCobroServicio = itemsCobroServicio.filter(
        x => x.uid !== Number(uid)
    );
    renderProductosCobroServicio();
};

btnAgregarProductoServicio?.addEventListener(
    'click',
    () => {
        contadorItemCobroServicio += 1;
        itemsCobroServicio.push({
            uid: contadorItemCobroServicio,
            id_producto: null,
            cantidad: 1
        });
        renderProductosCobroServicio();
    }
);

cobrarServicioPrecio?.addEventListener(
    'input',
    actualizarTotalesCobroServicio
);

window.abrirCobroServicio = async function(idServicio) {
    try {
        if (!['ADMINISTRADOR', 'VENTAS'].includes(usuarioActual?.rol)) {
            throw new Error('No tiene permisos para cobrar servicios');
        }

        const [respuestaServicio, respuestaProductos] = await Promise.all([
            apiFetch(`/servicios/${idServicio}`),
            apiFetch('/productos')
        ]);

        const servicio = respuestaServicio.servicio;

        if (String(servicio.estado || '').toUpperCase() !== 'FINALIZADO') {
            throw new Error('Solo puede cobrarse un servicio FINALIZADO');
        }

        if (servicio.id_venta) {
            mostrarMensajeServicios(
                `El servicio ya fue cobrado en la venta #${servicio.id_venta}.`,
                'success'
            );
            return;
        }

        productosCobroServicio = (respuestaProductos.productos || [])
            .filter(producto => Boolean(producto.estado));

        itemsCobroServicio = [];

        cobrarServicioForm?.reset();
        cobrarServicioId.value = String(servicio.id_servicio);
        cobrarServicioMetodo.value = 'EFECTIVO';
        cobrarServicioDescripcion.value = servicio.descripcion || '';
        cobrarServicioIrSunat.checked = true;

        cobrarServicioResumen.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
                <div><small>Servicio</small><br><strong>#${servicio.id_servicio}</strong></div>
                <div><small>Cliente</small><br><strong>${escaparHTML(servicio.cliente || '')}</strong></div>
                <div><small>Técnico</small><br><strong>${escaparHTML(servicio.tecnico || 'SIN ASIGNAR')}</strong></div>
                <div><small>Estado</small><br><strong>${escaparHTML(servicio.estado || '')}</strong></div>
            </div>
        `;

        cobrarServicioMessage.className = 'module-message hidden';
        cobrarServicioMessage.textContent = '';

        renderProductosCobroServicio();
        cobrarServicioModal.classList.remove('hidden');
        cobrarServicioPrecio.focus();

    } catch (error) {
        mostrarMensajeServicios(
            error.message,
            'error'
        );
    }
};

btnCerrarCobrarServicio?.addEventListener(
    'click',
    cerrarCobroServicio
);

btnCancelarCobrarServicio?.addEventListener(
    'click',
    cerrarCobroServicio
);

cobrarServicioForm?.addEventListener(
    'submit',
    async event => {
        event.preventDefault();

        const idServicio = Number(cobrarServicioId.value);
        const precioServicio = Number(cobrarServicioPrecio.value);
        const metodoPago = cobrarServicioMetodo.value;
        const descripcion = cobrarServicioDescripcion.value.trim();

        if (!Number.isFinite(precioServicio) || precioServicio <= 0) {
            cobrarServicioMessage.textContent = 'Ingrese un valor de servicio válido mayor a 0.';
            cobrarServicioMessage.className = 'module-message error';
            return;
        }

        const productos = itemsCobroServicio
            .filter(item => Number(item.id_producto) > 0)
            .map(item => ({
                id_producto: Number(item.id_producto),
                cantidad: Number(item.cantidad)
            }));

        const ids = productos.map(x => x.id_producto);
        if (new Set(ids).size !== ids.length) {
            cobrarServicioMessage.textContent = 'No puede repetir el mismo producto.';
            cobrarServicioMessage.className = 'module-message error';
            return;
        }

        const stockInsuficiente = productos.find(item => {
            const producto = productosCobroServicio.find(
                p => Number(p.id_producto) === item.id_producto
            );
            return !producto || item.cantidad > Number(producto.stock || 0);
        });

        if (stockInsuficiente) {
            cobrarServicioMessage.textContent = 'Uno de los productos no tiene stock suficiente.';
            cobrarServicioMessage.className = 'module-message error';
            return;
        }

        const confirmar = window.confirm(
            '¿Confirmar el cobro del servicio?\n\nEsta operación creará la venta, actualizará Caja y descontará los repuestos seleccionados del inventario.'
        );

        if (!confirmar) return;

        try {
            btnConfirmarCobrarServicio.disabled = true;
            btnConfirmarCobrarServicio.textContent = 'Procesando...';

            const respuesta = await apiFetch(
                `/ventas/desde-servicio/${idServicio}`,
                {
                    method: 'POST',
                    body: JSON.stringify({
                        precio_servicio: precioServicio,
                        metodo_pago: metodoPago,
                        descripcion_facturable: descripcion,
                        productos
                    })
                }
            );

            const idVenta = Number(respuesta.venta?.id_venta);
            const irSunat = Boolean(cobrarServicioIrSunat.checked);

            cerrarCobroServicio();

            await Promise.all([
                cargarServicios(),
                cargarVentas(),
                cargarDashboard()
            ]);

            mostrarMensajeServicios(
                `${respuesta.mensaje}. Venta #${idVenta}.`,
                'success'
            );

            if (irSunat) {
                if (typeof window.abrirEmitirComprobanteVenta === 'function') {
                    await window.abrirEmitirComprobanteVenta(idVenta);
                } else {
                    const navComprobantes = document.querySelector(
                        '.nav-item[data-section="comprobantes"]'
                    );

                    if (navComprobantes) {
                        navComprobantes.click();
                    }
                }
            }

        } catch (error) {
            cobrarServicioMessage.textContent = error.message;
            cobrarServicioMessage.className = 'module-message error';
        } finally {
            btnConfirmarCobrarServicio.disabled = false;
            btnConfirmarCobrarServicio.textContent = 'Registrar cobro y venta';
        }
    }
);


/* =========================================================
   MENSAJES SERVICIOS
   ========================================================= */

function mostrarMensajeServicios(
    mensaje,
    tipo
) {

    serviciosMessage.textContent =
        mensaje;


    serviciosMessage.className =
        `module-message ${tipo}`;

}


function limpiarMensajeServicios() {

    serviciosMessage.className =
        'module-message hidden';

}


/* =========================================================
   DETALLE DOCUMENTOS
   ========================================================= */

function crearDetalleDocumento(
    documento,
    detalle,
    tipo
) {

    return `
        <div
            style="
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 15px;
                margin-bottom: 20px;
            "
        >

            <div>
                <small>Cliente</small>
                <br>
                <strong>
                    ${escaparHTML(
                        documento.cliente || ''
                    )}
                </strong>
            </div>


            <div>
                <small>Documento</small>
                <br>
                <strong>
                    ${escaparHTML(
                        documento.numero_documento || ''
                    )}
                </strong>
            </div>


            <div>
                <small>Fecha</small>
                <br>
                <strong>
                    ${formatearFecha(
                        documento.fecha
                    )}
                </strong>
            </div>


            <div>
                <small>Estado</small>
                <br>
                <strong>
                    ${escaparHTML(
                        documento.estado || ''
                    )}
                </strong>
            </div>


            ${
                documento.metodo_pago
                    ? `
                    <div>
                        <small>Método de pago</small>
                        <br>
                        <strong>
                            ${escaparHTML(
                                documento.metodo_pago
                            )}
                        </strong>
                    </div>
                    `
                    : ''
            }

            ${tipo === 'cotizacion' && documento.fecha_vencimiento ? `
                <div>
                    <small>Válida hasta</small><br>
                    <strong>${formatearFecha(documento.fecha_vencimiento)}</strong>
                </div>
                <div>
                    <small>Vigencia</small><br>
                    <strong>${Number(documento.validez_dias || 15)} día(s)</strong>
                </div>
            ` : ''}

        </div>

        ${tipo === 'cotizacion' && (documento.observaciones || documento.condiciones_comerciales) ? `
            <div style="margin:0 0 18px;padding:15px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                ${documento.observaciones ? `<p style="margin:0 0 8px;"><strong>Observaciones:</strong> ${escaparHTML(documento.observaciones)}</p>` : ''}
                ${documento.condiciones_comerciales ? `<p style="margin:0;"><strong>Condiciones comerciales:</strong> ${escaparHTML(documento.condiciones_comerciales)}</p>` : ''}
            </div>
        ` : ''}


        <div class="table-container">

            <table>

                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Precio</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>


                <tbody>

                    ${
                        detalle.length
                            ? detalle
                                .map(
                                    item =>
                                        `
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
                                                ${item.cantidad}
                                            </td>

                                            <td>
                                                ${moneda(
                                                    item.precio_unitario
                                                )}
                                            </td>

                                            <td>
                                                ${moneda(
                                                    item.subtotal
                                                )}
                                            </td>

                                        </tr>
                                        `
                                )
                                .join('')
                            : `
                                <tr>
                                    <td
                                        colspan="5"
                                        class="table-empty"
                                    >
                                        Sin detalle.
                                    </td>
                                </tr>
                              `
                    }

                </tbody>

            </table>

        </div>


        <div
            style="
                margin-left: auto;
                margin-top: 20px;
                width: 310px;
                padding: 15px;
                background: #f8fafc;
                border-radius: 10px;
            "
        >

            <div class="summary-item">
                <span>Subtotal</span>
                <strong>
                    ${moneda(
                        documento.subtotal
                    )}
                </strong>
            </div>


            <div class="summary-item">
                <span>IGV</span>
                <strong>
                    ${moneda(
                        documento.igv
                    )}
                </strong>
            </div>


            <div class="summary-item">
                <span>Total</span>
                <strong>
                    ${moneda(
                        documento.total
                    )}
                </strong>
            </div>

        </div>
    `;

}


/* =========================================================
   UTILIDADES
   ========================================================= */

function moneda(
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


function formatearFecha(
    fecha
) {

    if (!fecha) {
        return '-';
    }


    const valor =
        new Date(fecha);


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


function escaparHTML(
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


/* =========================================================
   CERRAR SESIÓN
   ========================================================= */

function cerrarSesion() {
    window.dmvRespaldosLimpiar?.();
    window.dmvPortalProvLimpiar?.();
    window.dmvPortalLimpiar?.();
    window.dmvBiLimpiar?.();
    window.dmvCalidadLimpiar?.();
    window.dmvProveedorLimpiar?.();
    window.dmvCrmLimpiar?.();
    window.dmvDespachosLimpiar?.();
    window.dmvActivosLimpiar?.();
    window.dmvRrhhLimpiar?.();
    window.dmvDocumentosLimpiar?.();
    window.dmvFichasLimpiar?.();
    window.dmvTallerCentroLimpiar?.();
    window.dmvTallerCerrar?.();
    window.dmvGerenciaLimpiar?.();
    window.dmvProyectosLimpiar?.();

    localStorage.removeItem(
        'dmv_token'
    );


    localStorage.removeItem(
        'dmv_usuario'
    );


    token =
        null;


    usuarioActual =
        null;


    appView.classList.add(
        'hidden'
    );


    loginView.classList.remove(
        'hidden'
    );


    inputPassword.value =
        '';

}


btnLogout.addEventListener(
    'click',
    cerrarSesion
);


/* =========================================================
   ARRANQUE
   ========================================================= */

document.addEventListener(
    'DOMContentLoaded',

    () => {

        iniciarSistema();

    }
);
/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   MÓDULO FRONTEND - PROVEEDORES
   ========================================================= */

(() => {

    let proveedoresActuales = [];


    /* =====================================================
       CREAR INTERFAZ
       ===================================================== */

    function crearInterfazProveedores() {

        if (
            document.getElementById(
                'proveedoresSection'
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
                id="proveedoresSection"
                class="page-section hidden"
            >

                <div class="module-header">

                    <div>

                        <span class="section-label">
                            ABASTECIMIENTO
                        </span>

                        <h1>
                            Proveedores
                        </h1>

                        <p>
                            Registro y administración de
                            proveedores de DMV.
                        </p>

                    </div>


                    <button
                        id="btnNuevoProveedor"
                        class="btn-primary"
                    >
                        + Nuevo proveedor
                    </button>

                </div>


                <div class="module-card">

                    <div class="table-toolbar">

                        <div class="search-wrapper">

                            <input
                                type="text"
                                id="buscarProveedor"
                                placeholder="Buscar por RUC, razón social, teléfono o correo..."
                            >

                            <button
                                id="btnBuscarProveedor"
                                class="btn-secondary"
                            >
                                Buscar
                            </button>

                        </div>


                        <button
                            id="btnRecargarProveedores"
                            class="btn-light"
                        >
                            Actualizar
                        </button>

                    </div>


                    <div
                        id="proveedoresMessage"
                        class="module-message hidden"
                    ></div>


                    <div class="table-container">

                        <table>

                            <thead>

                                <tr>
                                    <th>ID</th>
                                    <th>RUC / Documento</th>
                                    <th>Razón social</th>
                                    <th>Teléfono</th>
                                    <th>Correo</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>

                            </thead>


                            <tbody id="proveedoresTableBody">

                                <tr>

                                    <td
                                        colspan="7"
                                        class="table-empty"
                                    >
                                        Cargando proveedores...
                                    </td>

                                </tr>

                            </tbody>

                        </table>

                    </div>


                    <div class="table-footer">

                        Total:

                        <strong id="totalProveedoresTabla">
                            0
                        </strong>

                        proveedor(es)

                    </div>

                </div>

            </section>
            `
        );


        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="proveedorModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 700px;"
                >

                    <div class="modal-header">

                        <div>

                            <span class="section-label">
                                PROVEEDORES
                            </span>

                            <h2 id="proveedorModalTitle">
                                Nuevo proveedor
                            </h2>

                        </div>


                        <button
                            type="button"
                            id="btnCerrarProveedorModal"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <form id="proveedorForm">

                        <input
                            type="hidden"
                            id="proveedorId"
                        >


                        <div class="form-grid">

                            <div class="form-group">

                                <label for="rucProveedor">
                                    RUC / Documento
                                </label>

                                <input
                                    type="text"
                                    id="rucProveedor"
                                    maxlength="20"
                                    required
                                >

                            </div>


                            <div class="form-group">

                                <label for="telefonoProveedor">
                                    Teléfono
                                </label>

                                <input
                                    type="text"
                                    id="telefonoProveedor"
                                    maxlength="30"
                                >

                            </div>


                            <div class="form-group full-column">

                                <label for="razonSocialProveedor">
                                    Razón social
                                </label>

                                <input
                                    type="text"
                                    id="razonSocialProveedor"
                                    maxlength="150"
                                    required
                                >

                            </div>


                            <div class="form-group full-column">

                                <label for="direccionProveedor">
                                    Dirección
                                </label>

                                <input
                                    type="text"
                                    id="direccionProveedor"
                                    maxlength="200"
                                >

                            </div>


                            <div class="form-group full-column">

                                <label for="correoProveedor">
                                    Correo electrónico
                                </label>

                                <input
                                    type="email"
                                    id="correoProveedor"
                                    maxlength="120"
                                >

                            </div>

                        </div>


                        <div
                            id="proveedorFormMessage"
                            class="module-message hidden"
                        ></div>


                        <div class="modal-actions">

                            <button
                                type="button"
                                id="btnCancelarProveedor"
                                class="btn-light"
                            >
                                Cancelar
                            </button>


                            <button
                                type="submit"
                                id="btnGuardarProveedor"
                                class="btn-primary"
                            >
                                Guardar proveedor
                            </button>

                        </div>

                    </form>

                </div>

            </div>
            `
        );

    }


    crearInterfazProveedores();


    /* =====================================================
       ELEMENTOS
       ===================================================== */

    const proveedoresSection =
        document.getElementById(
            'proveedoresSection'
        );


    const moduleSection =
        document.getElementById(
            'moduleSection'
        );


    const btnNuevoProveedor =
        document.getElementById(
            'btnNuevoProveedor'
        );


    const buscarProveedor =
        document.getElementById(
            'buscarProveedor'
        );


    const btnBuscarProveedor =
        document.getElementById(
            'btnBuscarProveedor'
        );


    const btnRecargarProveedores =
        document.getElementById(
            'btnRecargarProveedores'
        );


    const proveedoresTableBody =
        document.getElementById(
            'proveedoresTableBody'
        );


    const totalProveedoresTabla =
        document.getElementById(
            'totalProveedoresTabla'
        );


    const proveedoresMessage =
        document.getElementById(
            'proveedoresMessage'
        );


    const proveedorModal =
        document.getElementById(
            'proveedorModal'
        );


    const proveedorModalTitle =
        document.getElementById(
            'proveedorModalTitle'
        );


    const proveedorForm =
        document.getElementById(
            'proveedorForm'
        );


    const proveedorId =
        document.getElementById(
            'proveedorId'
        );


    const rucProveedor =
        document.getElementById(
            'rucProveedor'
        );


    const razonSocialProveedor =
        document.getElementById(
            'razonSocialProveedor'
        );


    const direccionProveedor =
        document.getElementById(
            'direccionProveedor'
        );


    const telefonoProveedor =
        document.getElementById(
            'telefonoProveedor'
        );


    const correoProveedor =
        document.getElementById(
            'correoProveedor'
        );


    const proveedorFormMessage =
        document.getElementById(
            'proveedorFormMessage'
        );


    const btnGuardarProveedor =
        document.getElementById(
            'btnGuardarProveedor'
        );


    const btnCerrarProveedorModal =
        document.getElementById(
            'btnCerrarProveedorModal'
        );


    const btnCancelarProveedor =
        document.getElementById(
            'btnCancelarProveedor'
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

                        proveedoresSection.classList.add(
                            'hidden'
                        );


                        if (
                            boton.dataset.section !==
                            'proveedores'
                        ) {

                            return;

                        }


                        moduleSection.classList.add(
                            'hidden'
                        );


                        proveedoresSection.classList.remove(
                            'hidden'
                        );


                        comprobarPermisos();


                        cargarProveedores();

                    }
                );

            }
        );


    /* =====================================================
       PERMISOS
       ===================================================== */

    function comprobarPermisos() {

        const rol =
            usuarioActual?.rol || '';


        if (
            rol ===
            'ADMINISTRADOR'
        ) {

            btnNuevoProveedor.classList.remove(
                'hidden'
            );

            return;

        }


        btnNuevoProveedor.classList.add(
            'hidden'
        );

    }


    /* =====================================================
       LISTAR
       ===================================================== */

    async function cargarProveedores(
        buscar = ''
    ) {

        try {

            limpiarMensaje();


            proveedoresTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="7"
                        class="table-empty"
                    >
                        Cargando proveedores...
                    </td>

                </tr>
                `;


            const respuesta =
                await apiFetch(
                    `/proveedores?buscar=${encodeURIComponent(buscar)}`
                );


            proveedoresActuales =
                respuesta.proveedores || [];


            renderizarProveedores();


        } catch (error) {

            proveedoresTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="7"
                        class="table-empty"
                    >
                        No se pudieron cargar los proveedores.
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
       TABLA
       ===================================================== */

    function renderizarProveedores() {

        totalProveedoresTabla.textContent =
            proveedoresActuales.length;


        if (
            proveedoresActuales.length ===
            0
        ) {

            proveedoresTableBody.innerHTML =
                `
                <tr>

                    <td
                        colspan="7"
                        class="table-empty"
                    >
                        No se encontraron proveedores.
                    </td>

                </tr>
                `;

            return;

        }


        proveedoresTableBody.innerHTML =
            proveedoresActuales
                .map(
                    proveedor => {

                        const activo =
                            Boolean(
                                proveedor.estado
                            );


                        const estado =
                            activo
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


                        let acciones =
                            `
                            <button
                                type="button"
                                class="btn-light"
                                data-evaluar-proveedor="${proveedor.id_proveedor}"
                            >
                                Desempeño
                            </button>
                            `;


                        if (
                            usuarioActual?.rol ===
                            'ADMINISTRADOR'
                        ) {

                            acciones +=
                                `
                                <button
                                    type="button"
                                    class="btn-table"
                                    data-editar-proveedor="${proveedor.id_proveedor}"
                                >
                                    Editar
                                </button>
                                `;


                            if (
                                activo
                            ) {

                                acciones +=
                                    `
                                    <button
                                        type="button"
                                        class="btn-danger"
                                        data-desactivar-proveedor="${proveedor.id_proveedor}"
                                    >
                                        Desactivar
                                    </button>
                                    `;

                            }

                        }


                        return `
                            <tr>

                                <td>
                                    ${proveedor.id_proveedor}
                                </td>


                                <td>

                                    <strong>
                                        ${escaparHTML(
                                            proveedor.ruc_documento || ''
                                        )}
                                    </strong>

                                </td>


                                <td>

                                    <strong>
                                        ${escaparHTML(
                                            proveedor.razon_social || ''
                                        )}
                                    </strong>

                                    <br>

                                    <small>
                                        ${escaparHTML(
                                            proveedor.direccion || '-'
                                        )}
                                    </small>

                                </td>


                                <td>
                                    ${escaparHTML(
                                        proveedor.telefono || '-'
                                    )}
                                </td>


                                <td>
                                    ${escaparHTML(
                                        proveedor.correo || '-'
                                    )}
                                </td>


                                <td>
                                    ${estado}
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


    /* =====================================================
       ACCIONES DE TABLA
       ===================================================== */

    proveedoresTableBody.addEventListener(
        'click',

        event => {

            const evaluar =
                event.target.closest(
                    '[data-evaluar-proveedor]'
                );

            if (evaluar) {
                window.abrirEvaluacionProveedor?.(
                    Number(evaluar.dataset.evaluarProveedor)
                );
                return;
            }


            const editar =
                event.target.closest(
                    '[data-editar-proveedor]'
                );


            if (
                editar
            ) {

                editarProveedor(
                    Number(
                        editar.dataset.editarProveedor
                    )
                );

                return;

            }


            const desactivar =
                event.target.closest(
                    '[data-desactivar-proveedor]'
                );


            if (
                desactivar
            ) {

                desactivarProveedor(
                    Number(
                        desactivar.dataset.desactivarProveedor
                    )
                );

            }

        }
    );


    /* =====================================================
       BUSCAR
       ===================================================== */

    btnBuscarProveedor.addEventListener(
        'click',

        () => {

            cargarProveedores(
                buscarProveedor.value.trim()
            );

        }
    );


    buscarProveedor.addEventListener(
        'keydown',

        event => {

            if (
                event.key ===
                'Enter'
            ) {

                cargarProveedores(
                    buscarProveedor.value.trim()
                );

            }

        }
    );


    btnRecargarProveedores.addEventListener(
        'click',

        () => {

            buscarProveedor.value =
                '';


            cargarProveedores();

        }
    );


    /* =====================================================
       NUEVO
       ===================================================== */

    btnNuevoProveedor.addEventListener(
        'click',

        () => {

            abrirModal();

        }
    );


    function abrirModal(
        proveedor = null
    ) {

        proveedorForm.reset();


        proveedorId.value =
            '';


        limpiarMensajeFormulario();


        if (
            proveedor
        ) {

            proveedorModalTitle.textContent =
                'Editar proveedor';


            proveedorId.value =
                proveedor.id_proveedor;


            rucProveedor.value =
                proveedor.ruc_documento ||
                '';


            razonSocialProveedor.value =
                proveedor.razon_social ||
                '';


            direccionProveedor.value =
                proveedor.direccion ||
                '';


            telefonoProveedor.value =
                proveedor.telefono ||
                '';


            correoProveedor.value =
                proveedor.correo ||
                '';

        } else {

            proveedorModalTitle.textContent =
                'Nuevo proveedor';

        }


        proveedorModal.classList.remove(
            'hidden'
        );


        rucProveedor.focus();

    }


    /* =====================================================
       EDITAR
       ===================================================== */

    async function editarProveedor(
        id
    ) {

        try {

            const respuesta =
                await apiFetch(
                    `/proveedores/${id}`
                );


            abrirModal(
                respuesta.proveedor
            );


        } catch (error) {

            mostrarMensaje(
                error.message,
                'error'
            );

        }

    }


    /* =====================================================
       GUARDAR
       ===================================================== */

    proveedorForm.addEventListener(
        'submit',

        async event => {

            event.preventDefault();


            limpiarMensajeFormulario();


            const id =
                Number(
                    proveedorId.value
                );


            const datos = {

                ruc_documento:
                    rucProveedor.value.trim(),

                razon_social:
                    razonSocialProveedor.value.trim(),

                direccion:
                    direccionProveedor.value.trim(),

                telefono:
                    telefonoProveedor.value.trim(),

                correo:
                    correoProveedor.value.trim()

            };


            if (
                !datos.ruc_documento ||
                !datos.razon_social
            ) {

                mostrarMensajeFormulario(
                    'El RUC/documento y la razón social son obligatorios.',
                    'error'
                );

                return;

            }


            try {

                btnGuardarProveedor.disabled =
                    true;


                btnGuardarProveedor.textContent =
                    id
                        ? 'Actualizando...'
                        : 'Guardando...';


                await apiFetch(
                    id
                        ? `/proveedores/${id}`
                        : '/proveedores',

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


                cerrarModal();


                await cargarProveedores(
                    buscarProveedor.value.trim()
                );


                mostrarMensaje(
                    id
                        ? 'Proveedor actualizado correctamente.'
                        : 'Proveedor registrado correctamente.',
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

                btnGuardarProveedor.disabled =
                    false;


                btnGuardarProveedor.textContent =
                    'Guardar proveedor';

            }

        }
    );


    /* =====================================================
       DESACTIVAR
       ===================================================== */

    async function desactivarProveedor(
        id
    ) {

        const proveedor =
            proveedoresActuales.find(
                item =>
                    Number(
                        item.id_proveedor
                    ) ===
                    Number(id)
            );


        if (
            !proveedor
        ) {

            return;

        }


        const confirmar =
            window.confirm(
                `¿Deseas desactivar al proveedor "${proveedor.razon_social}"?`
            );


        if (
            !confirmar
        ) {

            return;

        }


        try {

            await apiFetch(
                `/proveedores/${id}`,
                {
                    method:
                        'DELETE'
                }
            );


            await cargarProveedores(
                buscarProveedor.value.trim()
            );


            mostrarMensaje(
                'Proveedor desactivado correctamente.',
                'success'
            );


            if (
                typeof cargarDashboard ===
                'function'
            ) {

                cargarDashboard();

            }


        } catch (error) {

            mostrarMensaje(
                error.message,
                'error'
            );

        }

    }


    /* =====================================================
       CERRAR MODAL
       ===================================================== */

    function cerrarModal() {

        proveedorModal.classList.add(
            'hidden'
        );


        proveedorForm.reset();


        proveedorId.value =
            '';


        limpiarMensajeFormulario();

    }


    btnCerrarProveedorModal.addEventListener(
        'click',
        cerrarModal
    );


    btnCancelarProveedor.addEventListener(
        'click',
        cerrarModal
    );


    proveedorModal.addEventListener(
        'click',

        event => {

            if (
                event.target ===
                proveedorModal
            ) {

                cerrarModal();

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

        proveedoresMessage.textContent =
            mensaje;


        proveedoresMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensaje() {

        proveedoresMessage.textContent =
            '';


        proveedoresMessage.className =
            'module-message hidden';

    }


    function mostrarMensajeFormulario(
        mensaje,
        tipo
    ) {

        proveedorFormMessage.textContent =
            mensaje;


        proveedorFormMessage.className =
            `module-message ${tipo}`;

    }


    function limpiarMensajeFormulario() {

        proveedorFormMessage.textContent =
            '';


        proveedorFormMessage.className =
            'module-message hidden';

    }

})();
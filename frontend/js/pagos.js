/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - MÉTODOS DE PAGO
   ========================================================= */

(() => {

    const METODOS = [
        'EFECTIVO',
        'YAPE',
        'PLIN',
        'TRANSFERENCIA',
        'TARJETA',
        'CREDITO'
    ];


    function crearModalPagoVenta() {

        if (
            document.getElementById(
                'pagoVentaModal'
            )
        ) {
            return;
        }


        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="pagoVentaModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 520px;"
                >

                    <div class="modal-header">

                        <div>
                            <span class="section-label">
                                REGISTRAR VENTA
                            </span>

                            <h2>
                                Método de pago
                            </h2>
                        </div>

                        <button
                            type="button"
                            id="btnCerrarPagoVenta"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <form id="pagoVentaForm">

                        <input
                            type="hidden"
                            id="pagoVentaCotizacionId"
                        >


                        <div class="form-group">

                            <label for="metodoPagoVenta">
                                Método de pago
                            </label>

                            <select
                                id="metodoPagoVenta"
                                required
                            >
                                ${METODOS.map(
                                    metodo =>
                                        `<option value="${metodo}">${metodo}</option>`
                                ).join('')}
                            </select>

                        </div>


                        <div
                            id="pagoVentaInfo"
                            class="module-message success"
                            style="margin-top: 14px;"
                        >
                            La venta pagada generará automáticamente un ingreso en Caja.
                        </div>


                        <div
                            id="pagoVentaMessage"
                            class="module-message hidden"
                        ></div>


                        <div class="modal-actions">

                            <button
                                type="button"
                                id="btnCancelarPagoVenta"
                                class="btn-light"
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                id="btnConfirmarPagoVenta"
                                class="btn-primary"
                            >
                                Registrar venta
                            </button>

                        </div>

                    </form>

                </div>

            </div>
            `
        );


        const modal =
            document.getElementById(
                'pagoVentaModal'
            );

        const form =
            document.getElementById(
                'pagoVentaForm'
            );

        const cotizacionId =
            document.getElementById(
                'pagoVentaCotizacionId'
            );

        const metodo =
            document.getElementById(
                'metodoPagoVenta'
            );

        const info =
            document.getElementById(
                'pagoVentaInfo'
            );

        const mensaje =
            document.getElementById(
                'pagoVentaMessage'
            );

        const confirmar =
            document.getElementById(
                'btnConfirmarPagoVenta'
            );


        function cerrar() {
            modal.classList.add(
                'hidden'
            );
            mensaje.className =
                'module-message hidden';
            mensaje.textContent = '';
        }


        function actualizarInfo() {

            if (
                metodo.value === 'CREDITO'
            ) {

                info.textContent =
                    'La venta quedará registrada a crédito y no generará un ingreso inmediato en Caja.';

            } else {

                info.textContent =
                    'La venta pagada generará automáticamente un ingreso en la caja abierta.';

            }

        }


        metodo.addEventListener(
            'change',
            actualizarInfo
        );


        document.getElementById(
            'btnCerrarPagoVenta'
        ).addEventListener(
            'click',
            cerrar
        );


        document.getElementById(
            'btnCancelarPagoVenta'
        ).addEventListener(
            'click',
            cerrar
        );


        form.addEventListener(
            'submit',
            async event => {

                event.preventDefault();


                const id =
                    Number(
                        cotizacionId.value
                    );


                if (
                    !Number.isInteger(id) ||
                    id <= 0
                ) {
                    return;
                }


                try {

                    confirmar.disabled = true;
                    confirmar.textContent =
                        'Registrando...';


                    const respuesta =
                        await apiFetch(
                            `/ventas/desde-cotizacion/${id}`,
                            {
                                method: 'POST',
                                body: JSON.stringify({
                                    metodo_pago:
                                        metodo.value
                                })
                            }
                        );


                    cerrar();


                    if (
                        typeof cargarCotizaciones ===
                        'function'
                    ) {
                        await cargarCotizaciones();
                    }


                    if (
                        typeof cargarVentas ===
                        'function'
                    ) {
                        await cargarVentas();
                    }


                    if (
                        typeof cargarDashboard ===
                        'function'
                    ) {
                        cargarDashboard();
                    }


                    const sufijo =
                        respuesta.venta
                            ?.registrado_en_caja
                            ? ' Ingreso registrado automáticamente en Caja.'
                            : ' Venta registrada a crédito.';


                    mostrarMensajeCotizaciones(
                        `Venta #${respuesta.venta.id_venta} registrada con ${respuesta.venta.metodo_pago}.${sufijo}`,
                        'success'
                    );


                } catch (error) {

                    mensaje.textContent =
                        error.message;

                    mensaje.className =
                        'module-message error';


                } finally {

                    confirmar.disabled = false;
                    confirmar.textContent =
                        'Registrar venta';

                }

            }
        );


        window.__abrirPagoVenta =
            id => {

                cotizacionId.value =
                    String(id);

                metodo.value =
                    'EFECTIVO';

                actualizarInfo();

                mensaje.className =
                    'module-message hidden';

                modal.classList.remove(
                    'hidden'
                );

            };

    }


    crearModalPagoVenta();


    window.convertirCotizacionVenta =
        id => {

            window.__abrirPagoVenta(
                id
            );

        };

})();

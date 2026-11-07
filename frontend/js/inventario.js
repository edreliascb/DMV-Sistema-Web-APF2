/* =========================================================
   DMV SUMINISTROS E INGENIERÍA - APF3
   KARDEX Y ALERTAS DE INVENTARIO
   ========================================================= */

(() => {

    function asegurarModalKardex() {

        if (
            document.getElementById(
                'kardexProductoModal'
            )
        ) {
            return;
        }


        document.body.insertAdjacentHTML(
            'beforeend',
            `
            <div
                id="kardexProductoModal"
                class="modal-overlay hidden"
            >

                <div
                    class="modal-card"
                    style="max-width: 1000px;"
                >

                    <div class="modal-header">

                        <div>
                            <span class="section-label">
                                INVENTARIO
                            </span>

                            <h2 id="kardexProductoTitulo">
                                Kardex de producto
                            </h2>

                            <p
                                id="kardexProductoResumen"
                                style="margin-top:6px;color:#64748b;"
                            ></p>
                        </div>


                        <button
                            id="btnCerrarKardexProducto"
                            type="button"
                            class="modal-close"
                        >
                            ×
                        </button>

                    </div>


                    <div class="table-container">

                        <table>

                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Movimiento</th>
                                    <th>Entrada</th>
                                    <th>Salida</th>
                                    <th>Stock anterior</th>
                                    <th>Stock nuevo</th>
                                    <th>Referencia</th>
                                    <th>Usuario</th>
                                </tr>
                            </thead>

                            <tbody id="kardexProductoBody">
                                <tr>
                                    <td
                                        colspan="8"
                                        class="table-empty"
                                    >
                                        Cargando Kardex...
                                    </td>
                                </tr>
                            </tbody>

                        </table>

                    </div>


                    <div class="modal-actions">

                        <button
                            id="btnCerrarKardexProductoAbajo"
                            type="button"
                            class="btn-light"
                        >
                            Cerrar
                        </button>

                    </div>

                </div>

            </div>
            `
        );


        const modal =
            document.getElementById(
                'kardexProductoModal'
            );


        const cerrar = () =>
            modal.classList.add(
                'hidden'
            );


        document.getElementById(
            'btnCerrarKardexProducto'
        )?.addEventListener(
            'click',
            cerrar
        );


        document.getElementById(
            'btnCerrarKardexProductoAbajo'
        )?.addEventListener(
            'click',
            cerrar
        );


        modal.addEventListener(
            'click',
            event => {

                if (
                    event.target === modal
                ) {
                    cerrar();
                }

            }
        );

    }


    function fechaHora(valor) {

        if (!valor) {
            return '-';
        }


        const fecha =
            new Date(valor);


        if (
            Number.isNaN(
                fecha.getTime()
            )
        ) {
            return String(valor);
        }


        return fecha.toLocaleString(
            'es-PE'
        );

    }


    function etiquetaMovimiento(tipo) {

        const etiquetas = {
            SALDO_INICIAL:
                'Saldo inicial',
            ENTRADA_COMPRA:
                'Entrada por compra',
            SALIDA_VENTA:
                'Salida por venta',
            AJUSTE:
                'Ajuste manual'
        };


        return etiquetas[tipo] ||
            String(tipo || '-');

    }


    window.cargarAlertasInventario =
        async function cargarAlertasInventario() {

            const contenedor =
                document.getElementById(
                    'stockAlertasResumen'
                );


            if (!contenedor) {
                return;
            }


            try {

                const respuesta =
                    await apiFetch(
                        '/productos/alertas/stock-bajo'
                    );


                const cantidad =
                    Number(
                        respuesta.cantidad || 0
                    );


                if (cantidad === 0) {

                    contenedor.className =
                        'module-message success';

                    contenedor.innerHTML =
                        '✅ Inventario sin alertas de stock bajo.';

                    return;

                }


                const muestra =
                    (respuesta.productos || [])
                        .slice(0, 5)
                        .map(
                            producto =>
                                `${escaparHTML(producto.codigo)} - ${escaparHTML(producto.nombre)} (${producto.stock}/${producto.stock_minimo})`
                        )
                        .join(' · ');


                contenedor.className =
                    'module-message error';

                contenedor.innerHTML =
                    `⚠ ${cantidad} producto(s) con stock bajo. ${muestra}`;


            } catch (error) {

                contenedor.className =
                    'module-message error';

                contenedor.textContent =
                    error.message;

            }

        };


    window.verKardexProducto =
        async function verKardexProducto(id) {

            asegurarModalKardex();


            const modal =
                document.getElementById(
                    'kardexProductoModal'
                );

            const titulo =
                document.getElementById(
                    'kardexProductoTitulo'
                );

            const resumen =
                document.getElementById(
                    'kardexProductoResumen'
                );

            const body =
                document.getElementById(
                    'kardexProductoBody'
                );


            modal.classList.remove(
                'hidden'
            );


            body.innerHTML =
                `
                <tr>
                    <td
                        colspan="8"
                        class="table-empty"
                    >
                        Cargando Kardex...
                    </td>
                </tr>
                `;


            try {

                const respuesta =
                    await apiFetch(
                        `/productos/${id}/kardex`
                    );


                const producto =
                    respuesta.producto;


                titulo.textContent =
                    `Kardex - ${producto.codigo} · ${producto.nombre}`;


                resumen.textContent =
                    `Stock actual: ${producto.stock} | Stock mínimo: ${producto.stock_minimo}`;


                const movimientos =
                    respuesta.movimientos || [];


                body.innerHTML =
                    movimientos.length
                        ? movimientos
                            .map(
                                movimiento =>
                                    `
                                    <tr>
                                        <td>
                                            ${fechaHora(movimiento.fecha)}
                                        </td>

                                        <td>
                                            ${escaparHTML(etiquetaMovimiento(movimiento.tipo_movimiento))}
                                        </td>

                                        <td>
                                            ${Number(movimiento.entrada || 0) || '-'}
                                        </td>

                                        <td>
                                            ${Number(movimiento.salida || 0) || '-'}
                                        </td>

                                        <td>
                                            ${movimiento.stock_anterior}
                                        </td>

                                        <td>
                                            <strong>
                                                ${movimiento.stock_nuevo}
                                            </strong>
                                        </td>

                                        <td>
                                            ${
                                                movimiento.referencia_tipo
                                                    ? `${escaparHTML(movimiento.referencia_tipo)}${movimiento.referencia_id ? ` #${movimiento.referencia_id}` : ''}`
                                                    : '-'
                                            }
                                        </td>

                                        <td>
                                            ${escaparHTML(movimiento.usuario || 'Sistema')}
                                        </td>
                                    </tr>
                                    `
                            )
                            .join('')
                        : `
                            <tr>
                                <td
                                    colspan="8"
                                    class="table-empty"
                                >
                                    No existen movimientos registrados.
                                </td>
                            </tr>
                          `;


            } catch (error) {

                body.innerHTML =
                    `
                    <tr>
                        <td
                            colspan="8"
                            class="table-empty"
                        >
                            ${escaparHTML(error.message)}
                        </td>
                    </tr>
                    `;

            }

        };


    document.addEventListener(
        'DOMContentLoaded',
        asegurarModalKardex
    );

})();

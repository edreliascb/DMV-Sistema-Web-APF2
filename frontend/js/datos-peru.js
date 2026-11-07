/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   CONSULTA AUTOMÁTICA RUC / DNI - APF3
   ========================================================= */

(() => {

    function soloDigitos(valor) {
        return String(valor || '')
            .replace(/\D/g, '');
    }


    function crearBotonConsulta({
        id,
        texto,
        contenedor,
        onClick
    }) {

        if (
            !contenedor ||
            document.getElementById(id)
        ) {
            return null;
        }


        const boton =
            document.createElement('button');

        boton.type = 'button';
        boton.id = id;
        boton.className = 'btn-light';
        boton.textContent = texto;
        boton.style.marginTop = '8px';
        boton.style.width = '100%';


        const estado =
            document.createElement('small');

        estado.id = `${id}Estado`;
        estado.style.display = 'block';
        estado.style.marginTop = '6px';
        estado.style.lineHeight = '1.35';
        estado.style.color = '#64748b';


        boton.addEventListener(
            'click',
            onClick
        );


        contenedor.appendChild(boton);
        contenedor.appendChild(estado);

        return {
            boton,
            estado
        };
    }


    function mostrarEstado(
        elemento,
        mensaje,
        tipo = 'info'
    ) {

        if (!elemento) {
            return;
        }

        const colores = {
            info: '#475569',
            success: '#166534',
            warning: '#92400e',
            error: '#b91c1c'
        };

        elemento.textContent = mensaje;
        elemento.style.color =
            colores[tipo] || colores.info;
    }


    /* =====================================================
       CLIENTES - DNI / RUC
       ===================================================== */

    const tipoDocumentoCliente =
        document.getElementById(
            'tipoDocumentoCliente'
        );

    const numeroDocumentoCliente =
        document.getElementById(
            'numeroDocumentoCliente'
        );

    const nombreCliente =
        document.getElementById(
            'nombreCliente'
        );

    const direccionCliente =
        document.getElementById(
            'direccionCliente'
        );


    if (
        tipoDocumentoCliente &&
        numeroDocumentoCliente &&
        nombreCliente
    ) {

        const controlesCliente =
            crearBotonConsulta({
                id: 'btnConsultarDocumentoCliente',
                texto: 'Consultar documento',
                contenedor:
                    numeroDocumentoCliente.parentElement,
                onClick:
                    async () => {

                        const tipo =
                            String(
                                tipoDocumentoCliente.value || ''
                            ).toUpperCase();

                        const numero =
                            soloDigitos(
                                numeroDocumentoCliente.value
                            );


                        if (
                            tipo !== 'DNI' &&
                            tipo !== 'RUC'
                        ) {

                            mostrarEstado(
                                controlesCliente.estado,
                                'La consulta automática está disponible para DNI y RUC.',
                                'warning'
                            );

                            return;
                        }


                        const longitud =
                            tipo === 'DNI'
                                ? 8
                                : 11;


                        if (
                            numero.length !== longitud
                        ) {

                            mostrarEstado(
                                controlesCliente.estado,
                                `${tipo} debe contener ${longitud} dígitos.`,
                                'error'
                            );

                            return;
                        }


                        try {

                            controlesCliente.boton.disabled = true;
                            controlesCliente.boton.textContent =
                                'Consultando...';

                            mostrarEstado(
                                controlesCliente.estado,
                                'Consultando datos...',
                                'info'
                            );


                            const respuesta =
                                await apiFetch(
                                    `/datos-peru/${tipo.toLowerCase()}/${numero}`
                                );

                            const datos =
                                respuesta.datos || {};


                            numeroDocumentoCliente.value =
                                datos.documento || numero;

                            nombreCliente.value =
                                datos.nombre_completo ||
                                datos.razon_social ||
                                nombreCliente.value;


                            if (
                                tipo === 'RUC' &&
                                direccionCliente
                            ) {

                                direccionCliente.value =
                                    datos.direccion ||
                                    direccionCliente.value;
                            }


                            const detalleFiscal =
                                [
                                    datos.estado
                                        ? `Estado: ${datos.estado}`
                                        : '',
                                    datos.condicion
                                        ? `Condición: ${datos.condicion}`
                                        : ''
                                ]
                                    .filter(Boolean)
                                    .join(' · ');


                            if (
                                datos.modo === 'SIMULACION'
                            ) {

                                mostrarEstado(
                                    controlesCliente.estado,
                                    `SIMULACIÓN: datos de demostración${detalleFiscal ? ` · ${detalleFiscal}` : ''}. Configure DECOLECTA_TOKEN para consulta real.`,
                                    'warning'
                                );

                            } else {

                                mostrarEstado(
                                    controlesCliente.estado,
                                    `Datos obtenidos correctamente${detalleFiscal ? ` · ${detalleFiscal}` : ''}.`,
                                    'success'
                                );
                            }


                        } catch (error) {

                            mostrarEstado(
                                controlesCliente.estado,
                                error.message ||
                                'No se pudo consultar el documento.',
                                'error'
                            );

                        } finally {

                            controlesCliente.boton.disabled = false;
                            controlesCliente.boton.textContent =
                                tipo === 'DNI'
                                    ? 'Consultar DNI'
                                    : 'Consultar RUC';
                        }
                    }
            });


        function actualizarConsultaCliente() {

            if (!controlesCliente) {
                return;
            }

            const tipo =
                String(
                    tipoDocumentoCliente.value || ''
                ).toUpperCase();


            if (
                tipo === 'DNI' ||
                tipo === 'RUC'
            ) {

                controlesCliente.boton.classList.remove(
                    'hidden'
                );

                controlesCliente.estado.classList.remove(
                    'hidden'
                );

                controlesCliente.boton.textContent =
                    tipo === 'DNI'
                        ? 'Consultar DNI'
                        : 'Consultar RUC';

                numeroDocumentoCliente.maxLength =
                    tipo === 'DNI'
                        ? 8
                        : 11;

            } else {

                controlesCliente.boton.classList.add(
                    'hidden'
                );

                controlesCliente.estado.classList.add(
                    'hidden'
                );

                numeroDocumentoCliente.maxLength = 20;
            }
        }


        tipoDocumentoCliente.addEventListener(
            'change',
            actualizarConsultaCliente
        );

        actualizarConsultaCliente();
    }


    /* =====================================================
       PROVEEDORES - RUC
       ===================================================== */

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


    if (
        rucProveedor &&
        razonSocialProveedor
    ) {

        const controlesProveedor =
            crearBotonConsulta({
                id: 'btnConsultarRucProveedor',
                texto: 'Consultar RUC',
                contenedor:
                    rucProveedor.parentElement,
                onClick:
                    async () => {

                        const ruc =
                            soloDigitos(
                                rucProveedor.value
                            );


                        if (ruc.length !== 11) {

                            mostrarEstado(
                                controlesProveedor.estado,
                                'El RUC debe contener exactamente 11 dígitos.',
                                'error'
                            );

                            return;
                        }


                        try {

                            controlesProveedor.boton.disabled = true;
                            controlesProveedor.boton.textContent =
                                'Consultando...';

                            mostrarEstado(
                                controlesProveedor.estado,
                                'Consultando SUNAT...',
                                'info'
                            );


                            const respuesta =
                                await apiFetch(
                                    `/datos-peru/ruc/${ruc}`
                                );

                            const datos =
                                respuesta.datos || {};


                            rucProveedor.value =
                                datos.documento || ruc;

                            razonSocialProveedor.value =
                                datos.razon_social ||
                                datos.nombre_completo ||
                                razonSocialProveedor.value;


                            if (direccionProveedor) {

                                direccionProveedor.value =
                                    datos.direccion ||
                                    direccionProveedor.value;
                            }


                            const detalle =
                                [
                                    datos.estado
                                        ? `Estado: ${datos.estado}`
                                        : '',
                                    datos.condicion
                                        ? `Condición: ${datos.condicion}`
                                        : ''
                                ]
                                    .filter(Boolean)
                                    .join(' · ');


                            if (
                                datos.modo === 'SIMULACION'
                            ) {

                                mostrarEstado(
                                    controlesProveedor.estado,
                                    `SIMULACIÓN: datos de demostración${detalle ? ` · ${detalle}` : ''}. Configure DECOLECTA_TOKEN para consulta real.`,
                                    'warning'
                                );

                            } else {

                                mostrarEstado(
                                    controlesProveedor.estado,
                                    `RUC consultado correctamente${detalle ? ` · ${detalle}` : ''}.`,
                                    'success'
                                );
                            }


                        } catch (error) {

                            mostrarEstado(
                                controlesProveedor.estado,
                                error.message ||
                                'No se pudo consultar el RUC.',
                                'error'
                            );

                        } finally {

                            controlesProveedor.boton.disabled = false;
                            controlesProveedor.boton.textContent =
                                'Consultar RUC';
                        }
                    }
            });


        rucProveedor.maxLength = 11;
    }

})();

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


    /* DMV Paso 10: un SOLO botón, con verificación FD opcional y explícita
       cuando el cliente existente todavía tiene un nombre de demostración. */
    if (tipoDocumentoCliente && numeroDocumentoCliente && nombreCliente) {
        const clienteIdCampo = document.getElementById('clienteId');
        const modalCliente = document.getElementById('clienteModal');
        const esEdicion = () => Boolean(String(clienteIdCampo?.value || '').trim());
        // Estos son marcadores de PRUEBA, no nombres reales verificados.
        function nombreDePrueba(valor) {
            const n = String(valor || '').normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ').trim().toUpperCase();
            return !n || [
                /^CLIENTE PRUEBA(?:\b|$)/,
                /^CLIENTE WEB(?:\b|$)/,
                /^CLIENTE (?:DE )?DEMO(?:\b|$)/,
                /^DEMO(?:\b|$)/,
                /^USUARIO (?:DE )?PRUEBA(?:\b|$)/,
                /^USUARIO DEMO(?:\b|$)/,
                /^NOMBRE (?:EJEMPLO|DE PRUEBA)(?:\b|$)/,
                /^PERSONA (?:DE )?PRUEBA(?:\b|$)/
            ].some(r => r.test(n));
        }
        const etiquetaConsulta = (tipo) => {
            if (tipo === 'RUC') return 'Consultar RUC';
            if (esEdicion()) {
                return nombreDePrueba(nombreCliente.value)
                    ? 'Consultar DNI real (5 créditos FD)'
                    : 'Consultar DNI (0 créditos FD)';
            }
            return 'Consultar DNI (5 créditos FD)';
        };
        let consultaSecuencia = 0;
        let resultadoFDPendienteGuardar = false;

        const controlesCliente = crearBotonConsulta({
            id: 'btnConsultarDocumentoCliente',
            texto: 'Consultar documento',
            contenedor: numeroDocumentoCliente.parentElement,
            onClick: async () => {
                const tipo = String(tipoDocumentoCliente.value || '').toUpperCase();
                const numero = soloDigitos(numeroDocumentoCliente.value);
                const idAlIniciar = String(clienteIdCampo?.value || '');
                const nombreAlIniciar = nombreCliente.value;
                const secuencia = ++consultaSecuencia;
                if (!['DNI', 'RUC'].includes(tipo)) {
                    mostrarEstado(controlesCliente.estado,
                        'La consulta automática está disponible para DNI y RUC.', 'warning');
                    return;
                }
                const longitud = tipo === 'DNI' ? 8 : 11;
                if (numero.length !== longitud) {
                    mostrarEstado(controlesCliente.estado,
                        `${tipo} debe contener ${longitud} dígitos.`, 'error');
                    return;
                }
                const sigueMismoFormulario = () =>
                    secuencia === consultaSecuencia &&
                    String(clienteIdCampo?.value || '') === idAlIniciar &&
                    String(tipoDocumentoCliente.value || '').toUpperCase() === tipo &&
                    soloDigitos(numeroDocumentoCliente.value) === numero &&
                    (!modalCliente || !modalCliente.classList.contains('hidden'));

                try {
                    controlesCliente.boton.disabled = true;
                    controlesCliente.boton.textContent = 'Consultando...';
                    mostrarEstado(controlesCliente.estado, 'Consultando datos...', 'info');
                    const verificarNombre = tipo === 'DNI' && esEdicion() &&
                        nombreDePrueba(nombreAlIniciar);
                    const url = `/datos-peru/${tipo.toLowerCase()}/${numero}` +
                        (verificarNombre
                            ? `?verificar_nombre=1&cliente_id=${encodeURIComponent(idAlIniciar)}`
                            : '');
                    const respuesta = await apiFetch(url);
                    if (!sigueMismoFormulario()) return; // No modificar otro cliente abierto.
                    const datos = respuesta?.datos || {};
                    // Importante: un cliente EXISTENTE también puede haber sido
                    // verificado ahora mediante Codart. Esa respuesta no es local.
                    const origenLocal = respuesta?.api_consultada === false && (
                        respuesta?.origen === 'AZURE_SQL' ||
                        datos.modo === 'BASE_LOCAL' || datos.fuente === 'AZURE_SQL'
                    );

                    if (origenLocal) {
                        // Un registro ya existe: no reemplazar correcciones manuales en edición.
                        // NUNCA afirmar que Codart validó el nombre guardado en Azure SQL.
                        if (esEdicion()) {
                            mostrarEstado(controlesCliente.estado,
                                datos.nombre_de_prueba
                                    ? 'Nombre de prueba guardado en DMV. Consulta con Codart para corregirlo.'
                                    : 'Datos cargados desde Azure SQL · 0 créditos FD.',
                                datos.nombre_de_prueba ? 'warning' : 'info');
                        } else {
                            nombreCliente.value = datos.nombre_completo || datos.razon_social || nombreCliente.value;
                            if (tipo === 'RUC' && direccionCliente) {
                                direccionCliente.value = datos.direccion || direccionCliente.value;
                            }
                            mostrarEstado(controlesCliente.estado,
                                'Este cliente ya está registrado en DMV · 0 créditos FD. Selecciona Editar para corregirlo.',
                                'warning');
                        }
                        return;
                    }

                    const nombreVerificado = String(datos.nombre_completo || datos.razon_social || '').trim();
                    if (!nombreVerificado) {
                        throw new Error('La consulta no devolvió un nombre o razón social. No se modificaron los datos.');
                    }
                    if (datos.documento && String(datos.documento) !== numero) {
                        throw new Error('El documento devuelto no coincide con el solicitado.');
                    }

                    nombreCliente.value = nombreVerificado;
                    if (tipo === 'RUC' && direccionCliente) {
                        direccionCliente.value = datos.direccion || direccionCliente.value;
                    }
                    const detalleFiscal = [
                        datos.estado ? `Estado: ${datos.estado}` : '',
                        datos.condicion ? `Condición: ${datos.condicion}` : ''
                    ].filter(Boolean).join(' · ');

                    if (datos.modo === 'SIMULACION') {
                        mostrarEstado(controlesCliente.estado,
                            'SIMULACIÓN: datos ficticios; no es una consulta real.', 'warning');
                    } else if (datos.modo === 'REAL' && respuesta?.api_consultada !== false) {
                        const consumo = datos.tipo_saldo === 'FD_CREDITS' &&
                            datos.creditos_fd_descontados != null &&
                            Number.isFinite(Number(datos.creditos_fd_descontados))
                            ? ` · Créditos FD reportados: ${datos.creditos_fd_descontados}` : '';
                        mostrarEstado(controlesCliente.estado,
                            `Nombre obtenido de Codart${consumo}. Revisa y pulsa Guardar cliente.`,
                            'success');
                        // Un clic, una consulta: evitar otra consulta FD innecesaria
                        // mientras el formulario contiene el resultado pendiente de guardar.
                        resultadoFDPendienteGuardar = true;
                    } else {
                        mostrarEstado(controlesCliente.estado,
                            'Se completaron datos, pero no se confirmó consulta real a Codart.', 'warning');
                    }
                } catch (error) {
                    if (sigueMismoFormulario()) {
                        mostrarEstado(controlesCliente.estado,
                            error?.message || 'No se pudo consultar el documento.', 'error');
                    }
                } finally {
                    controlesCliente.boton.disabled = resultadoFDPendienteGuardar;
                    if (sigueMismoFormulario()) {
                        controlesCliente.boton.textContent = resultadoFDPendienteGuardar
                            ? 'Nombre cargado · Guarda el cliente'
                            : etiquetaConsulta(tipo);
                    } else {
                        actualizarConsultaCliente();
                    }
                }
            }
        });

        function actualizarConsultaCliente() {
            if (!controlesCliente) return;
            const tipo = String(tipoDocumentoCliente.value || '').toUpperCase();
            if (tipo === 'DNI' || tipo === 'RUC') {
                controlesCliente.boton.classList.remove('hidden');
                controlesCliente.estado.classList.remove('hidden');
                if (!controlesCliente.boton.disabled) {
                    controlesCliente.boton.textContent = etiquetaConsulta(tipo);
                }
                numeroDocumentoCliente.maxLength = tipo === 'DNI' ? 8 : 11;
            } else {
                controlesCliente.boton.classList.add('hidden');
                controlesCliente.estado.classList.add('hidden');
                numeroDocumentoCliente.maxLength = 20;
            }
        }

        function limpiarConsultaAnterior() {
            ++consultaSecuencia;  // Invalida resultado de una consulta pendiente.
            resultadoFDPendienteGuardar = false;
            mostrarEstado(controlesCliente.estado, '', 'info');
            controlesCliente.boton.disabled = false;
            actualizarConsultaCliente();
        }
        tipoDocumentoCliente.addEventListener('change', limpiarConsultaAnterior);
        numeroDocumentoCliente.addEventListener('input', limpiarConsultaAnterior);
        nombreCliente.addEventListener('input', () => {
            // Se prioriza siempre lo que escribe la persona. Evita que una
            // respuesta tardía sobreescriba su corrección manual.
            ++consultaSecuencia;
            mostrarEstado(controlesCliente.estado, '', 'info');
            if (!resultadoFDPendienteGuardar) actualizarConsultaCliente();
        });
        // app.js abre el mismo modal tanto para nuevo como editar.
        // Borrar un éxito anterior al cambiar entre clientes.
        if (modalCliente && typeof MutationObserver === 'function') {
            new MutationObserver(() => limpiarConsultaAnterior()).observe(modalCliente, {
                attributes: true, attributeFilter: ['class']
            });
        }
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
                                'Consultando RUC...',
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
                                    `SIMULACIÓN: datos de demostración${detalle ? ` · ${detalle}` : ''}. Pide al administrador activar Codart para la consulta real.`,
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

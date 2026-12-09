'use strict';
/*
 * DMV Paso 6 - Orquestación de clientes en Cotizaciones.
 * 1. Busca SIEMPRE en Clientes/Azure SQL (0 FD).
 * 2. Si existe, selecciona el id_cliente; NUNCA llama a Codart.
 * 3. Solo para DNI inexistente y con confirmación expresa permite FD (5 créditos).
 * 4. La ruta del backend REVALIDA Azure SQL antes de consultar Codart.
 * 5. No registra automáticamente clientes ni documentos tributarios.
 */
(() => {
    const selector = document.getElementById('clienteCotizacion');
    if (!selector || document.getElementById('dmvOrquestadorClienteCotizacion')) return;
    const grupoOriginal = selector.closest('.form-group');
    if (!grupoOriginal) return;

    // El motor original sigue usando selector.value para crear Cotizaciones.
    // Ocultamos el selector duplicado para que el usuario elija UN cliente.
    grupoOriginal.hidden = true;
    grupoOriginal.style.display = 'none';
    selector.required = false; // app.js valida id_cliente antes de enviar.

    const panel = document.createElement('section');
    panel.id = 'dmvOrquestadorClienteCotizacion';
    panel.style.cssText = 'margin:0 0 20px;';
    panel.innerHTML = `
        <label for="dmvBuscarClienteCotizacion" style="display:block;font-weight:600;margin:0 0 8px">Cliente (DNI, RUC o nombre)</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input type="search" id="dmvBuscarClienteCotizacion" autocomplete="off" maxlength="100" placeholder="Escribe DNI, RUC o nombre" style="flex:1;min-width:210px" />
            <button type="button" id="dmvBtnBuscarClienteCotizacion" class="btn-light">Buscar cliente</button>
        </div>
        <select id="dmvResultadosClienteCotizacion" aria-label="Coincidencias de clientes" style="display:none;width:100%;margin-top:10px"></select>
        <div id="dmvClienteSeleccionado" style="display:none;padding:11px 12px;margin-top:10px;background:#ecfdf5;color:#166534;border-radius:8px"></div>
        <small id="dmvMensajeClienteCotizacion" role="status" style="display:block;margin:9px 0;color:#475569;line-height:1.5">Buscaremos primero en los clientes registrados (0 créditos FD).</small>
        <div id="dmvPanelNuevoClienteCotizacion" style="display:none;padding:12px;border:1px solid #cbd5e1;border-radius:9px;margin-top:12px">
            <p id="dmvTextoNuevoClienteCotizacion" style="margin:0 0 10px"></p>
            <button type="button" id="dmvBtnConsultarDniFD" class="btn-light" style="display:none">Consultar DNI Full (5 créditos FD)</button>
            <div id="dmvVistaPreviaCodart" style="display:none;margin-top:10px"></div>
            <button type="button" id="dmvBtnRegistrarYSeleccionar" class="btn-primary" style="display:none;margin-top:10px">Registrar cliente y seleccionarlo</button>
        </div>`;
    grupoOriginal.insertAdjacentElement('afterend', panel);

    const el = id => document.getElementById(id);
    const campo = el('dmvBuscarClienteCotizacion');
    const boton = el('dmvBtnBuscarClienteCotizacion');
    const lista = el('dmvResultadosClienteCotizacion');
    const estado = el('dmvMensajeClienteCotizacion');
    const seleccionado = el('dmvClienteSeleccionado');
    const panelNuevo = el('dmvPanelNuevoClienteCotizacion');
    const avisoNuevo = el('dmvTextoNuevoClienteCotizacion');
    const botonFD = el('dmvBtnConsultarDniFD');
    const vistaPrevia = el('dmvVistaPreviaCodart');
    const botonRegistrar = el('dmvBtnRegistrarYSeleccionar');

    let resultados = [];
    let resultadoFD = null;
    let documentoActual = '';
    let revision = 0;
    let reinicioPendiente = false;
    let enProceso = false;

    function mensaje(texto, error = false) {
        estado.textContent = texto;
        estado.style.color = error ? '#b91c1c' : '#475569';
    }
    function nombre(c) { return `${c.numero_documento || ''} - ${c.nombres_razon_social || ''}`; }
    function esActivo(c) { return c.estado === true || c.estado === 1 || c.estado === '1'; }
    function limpiarResultado() {
        selector.value = '';
        seleccionado.textContent = '';
        seleccionado.style.display = 'none';
        lista.replaceChildren();
        lista.style.display = 'none';
        panelNuevo.style.display = 'none';
        botonFD.style.display = 'none';
        vistaPrevia.style.display = 'none';
        vistaPrevia.textContent = '';
        botonRegistrar.style.display = 'none';
        resultadoFD = null;
        resultados = [];
    }
    function seleccionar(c) {
        const id = String(c.id_cliente);
        let option = Array.from(selector.options).find(o => o.value === id);
        if (!option) {
            // Cliente recién creado, cuyo selector fue cargado antes de crearlo.
            option = new Option(nombre(c), id);
            selector.add(option);
        }
        reinicioPendiente = false;
        selector.value = id;
        selector.dispatchEvent(new Event('change', {bubbles: true}));
        seleccionado.textContent = `Cliente seleccionado: ${nombre(c)} — 0 créditos FD usados en búsqueda local`;
        seleccionado.style.display = 'block';
        mensaje('Cliente existente seleccionado desde Azure SQL. No se consultó Codart.');
        panelNuevo.style.display = 'none';
        lista.style.display = 'none';
    }
    async function consultarLocal(documento) {
        const respuesta = await apiFetch(`/clientes?buscar=${encodeURIComponent(documento)}`);
        return (Array.isArray(respuesta.clientes) ? respuesta.clientes : []).filter(c => {
            if (!esActivo(c)) return false;
            return /^\d+$/.test(documento)
                ? String(c.numero_documento || '') === documento
                : String(c.nombres_razon_social || '').toLocaleLowerCase('es-PE').includes(documento.toLocaleLowerCase('es-PE'));
        }).slice(0, 25);
    }

    async function buscar() {
        if (enProceso) return;
        const termino = campo.value.trim();
        const numerico = /^\d+$/.test(termino);
        if ((numerico && ![8,11].includes(termino.length)) || (!numerico && termino.length < 3)) {
            mensaje('Ingresa DNI de 8 dígitos, RUC de 11 dígitos o al menos 3 letras del nombre.', true);
            return;
        }
        const actual = ++revision;
        limpiarResultado();
        documentoActual = termino;
        enProceso = true;
        boton.disabled = true;
        boton.textContent = 'Buscando...';
        mensaje('Paso 1/2: verificando cliente existente en Azure SQL (sin gastar FD)...');
        try {
            resultados = await consultarLocal(termino);
            if (actual !== revision) return;
            if (resultados.length === 1) { seleccionar(resultados[0]); return; }
            if (resultados.length > 1) {
                lista.replaceChildren();
                lista.add(new Option(`Selecciona uno de ${resultados.length} clientes`, ''));
                for (const c of resultados) lista.add(new Option(nombre(c), String(c.id_cliente)));
                lista.style.display = 'block';
                mensaje('Encontramos varios clientes. Selecciona el correcto (0 FD).');
                return;
            }
            panelNuevo.style.display = 'block';
            if (numerico && termino.length === 8) {
                avisoNuevo.textContent = 'No hay un cliente activo con este DNI. Puedes consultarlo con Codart FD solo si cuentas con autorización de la persona y aceptas consumir 5 créditos FD.';
                botonFD.style.display = 'inline-block';
            } else if (numerico && termino.length === 11) {
                avisoNuevo.textContent = 'RUC no registrado en Clientes. Regístralo desde el módulo Clientes; la consulta RUC externa utiliza peticiones, no FD.';
            } else {
                avisoNuevo.textContent = 'No hay coincidencias por nombre. Registra al cliente desde Clientes o intenta otro criterio.';
            }
            mensaje('No aparece registrado en DMV. No se consultó Codart ni se gastaron créditos FD.');
        } catch (error) {
            mensaje(`No se pudo verificar Azure SQL: ${error.message}. Por seguridad NO se habilita la consulta de pago.`, true);
            panelNuevo.style.display = 'none';
        } finally {
            enProceso = false;
            boton.disabled = false;
            boton.textContent = 'Buscar cliente';
        }
    }

    async function consultarFD() {
        if (enProceso || !/^\d{8}$/.test(documentoActual) || campo.value.trim() !== documentoActual) return;
        const dni = documentoActual;
        // Confirmación expresa antes de CADA solicitud con costo. Sin reintentos automáticos.
        if (!window.confirm('¿La persona autorizó esta consulta de identidad? Solo si no está registrada, Codart puede cobrar 5 créditos FD. ¿Continuar?')) return;
        const actual = ++revision;
        enProceso = true;
        botonFD.disabled = true;
        boton.disabled = true;
        mensaje('Verificando nuevamente en Azure SQL antes de cualquier consumo FD...');
        try {
            const locales = await consultarLocal(dni);
            if (actual !== revision) return;
            if (locales.length) { seleccionar(locales[0]); return; }
            // La ruta /api/datos-peru/dni/:dni revalida SQL del lado del SERVIDOR;
            // esta consulta externa solo ocurre cuando el cliente sigue sin existir.
            mensaje('Cliente inexistente en Azure SQL. Solicitando consulta FD autorizada (una sola vez)...');
            const respuesta = await apiFetch(`/datos-peru/dni/${encodeURIComponent(dni)}`);
            if (actual !== revision) return;
            if (respuesta.cliente_ya_registrado && respuesta.datos?.id_cliente) {
                const clientes = await consultarLocal(dni);
                if (clientes[0]) seleccionar(clientes[0]);
                else mensaje('La base indica cliente registrado. Actualiza el listado.', true);
                return;
            }
            const d = respuesta.datos || {};
            if (d.modo !== 'REAL' || !String(d.nombre_completo || '').trim()) {
                mensaje('Codart no devolvió un nombre real verificable. No se registró ningún cliente.', true);
                return;
            }
            resultadoFD = {dni, nombre: String(d.nombre_completo).trim()};
            vistaPrevia.textContent = `Codart devolvió: ${resultadoFD.nombre}. Verifica los datos antes de registrar.`;
            vistaPrevia.style.display = 'block';
            botonRegistrar.style.display = 'inline-block';
            mensaje('Consulta FD recibida. Confirma el registro; todavía no guardamos al cliente.');
        } catch(error) {
            mensaje(`${error.message}. Si hubo tiempo de espera, revisa el saldo FD en Codart antes de repetir.`, true);
        } finally {
            enProceso = false;
            boton.disabled = false;
            botonFD.disabled = false;
        }
    }

    async function registrar() {
        if (enProceso || !resultadoFD || campo.value.trim() !== resultadoFD.dni) return;
        const {dni, nombre: nombreReal} = resultadoFD;
        if (!window.confirm(`¿Registrar y seleccionar el cliente consultado?\n${nombreReal}\nDNI: ${dni}`)) return;
        enProceso = true;
        botonRegistrar.disabled = true;
        try {
            // Segunda comprobación local para reducir duplicados y no gastar FD.
            let locales = await consultarLocal(dni);
            if (locales.length) { seleccionar(locales[0]); return; }
            try {
                await apiFetch('/clientes', {method:'POST', body: JSON.stringify({
                    tipo_documento: 'DNI', numero_documento: dni,
                    nombres_razon_social: nombreReal, direccion: '', telefono: '', correo: ''
                })});
            } catch (error) {
                // Si otro usuario registró al cliente entretanto, reutilizarlo.
                if (!/ya existe|duplicad/i.test(String(error.message || ''))) throw error;
            }
            locales = await consultarLocal(dni);
            if (!locales.length) throw new Error('No se pudo recuperar el cliente recién registrado. Revisa el módulo Clientes.');
            seleccionar(locales[0]);
        } catch(error) {
            mensaje(`No se pudo registrar el cliente: ${error.message}`, true);
        } finally {
            enProceso = false;
            botonRegistrar.disabled = false;
        }
    }

    boton.addEventListener('click', buscar);
    campo.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); buscar(); }
    });
    campo.addEventListener('input', () => {
        revision++;
        limpiarResultado();
        mensaje('Confirma la búsqueda para seleccionar un cliente. No se gastan créditos FD.');
    });
    lista.addEventListener('change', () => {
        const c = resultados.find(item => String(item.id_cliente) === lista.value);
        if (c) seleccionar(c);
    });
    botonFD.addEventListener('click', consultarFD);
    botonRegistrar.addEventListener('click', registrar);

    // Cuando app.js carga de nuevo la lista de clientes, la primera opción
    // DEBE quedar vacía; evita el cliente preseleccionado mostrado en pantalla.
    const observador = new MutationObserver(() => {
        if (reinicioPendiente) selector.value = '';
    });
    observador.observe(selector, {childList:true, subtree:false});
    el('btnNuevaCotizacion')?.addEventListener('click', () => {
        revision++;
        reinicioPendiente = true;
        campo.value = '';
        limpiarResultado();
        documentoActual = '';
        mensaje('Escribe DNI, RUC o nombre: siempre buscaremos primero en Azure SQL (0 créditos FD).');
        boton.disabled = false;
        boton.textContent = 'Buscar cliente';
        enProceso = false;
    });
})();

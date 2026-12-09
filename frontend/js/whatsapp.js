/* =========================================================
   DMV - WHATSAPP BUSINESS CLOUD API
   Integración real con Meta; nunca contiene tokens en frontend.
   ========================================================= */

(() => {
    const $w = id => document.getElementById(id);

    function escapar(valor) {
        return String(valor ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function fecha(valor) {
        if (!valor) return '-';
        const d = new Date(valor);
        return Number.isNaN(d.getTime()) ? '-' : d.toLocaleString('es-PE');
    }

    function mostrar(mensaje, tipo = 'success') {
        const el = $w('whatsappMessage');
        if (!el) {
            alert(mensaje);
            return;
        }
        el.textContent = mensaje;
        el.className = `module-message message-${tipo}`;
    }

    function limpiar() {
        const el = $w('whatsappMessage');
        if (!el) return;
        el.className = 'module-message hidden';
        el.textContent = '';
    }

    function estadoConfig(ok) {
        return ok
            ? '<span class="badge badge-active">CONFIGURADO</span>'
            : '<span class="badge badge-inactive">PENDIENTE</span>';
    }

    async function cargarConfiguracion() {
        window.dmvPanelWhatsApp?.();
        const respuesta = await apiFetch('/whatsapp/configuracion');
        const c = respuesta.configuracion || {};
        const box = $w('whatsappConfig');
        if (box) {
            box.innerHTML = `
                <div class="stats" style="margin-top:0;">
                    <article class="stat-card"><span>Cloud API</span><strong>${estadoConfig(c.listo_envio)}</strong><small>${escapar(c.graph_version || '-')}</small></article>
                    <article class="stat-card"><span>Webhook</span><strong>${estadoConfig(c.listo_webhook)}</strong><small>Firma ${c.firma_webhook_requerida ? 'requerida' : 'opcional'}</small></article>
                    <article class="stat-card"><span>Phone Number ID</span><strong>${estadoConfig(c.phone_number_id_configurado)}</strong><small>Credencial protegida en backend</small></article>
                    <article class="stat-card"><span>Access Token</span><strong>${estadoConfig(c.access_token_configurado)}</strong><small>No se expone al navegador</small></article>
                </div>
                <div class="module-card" style="margin-top:16px;">
                    <h3>Plantillas aprobadas de Meta</h3>
                    <p><strong>Cotización:</strong> ${escapar(c.templates?.cotizacion || 'No configurada')}</p>
                    <p><strong>Venta:</strong> ${escapar(c.templates?.venta || 'No configurada')}</p>
                    <p><strong>Servicio:</strong> ${escapar(c.templates?.servicio || 'No configurada')}</p>
                    <p><strong>Comprobante:</strong> ${escapar(c.templates?.comprobante || 'No configurada')}</p>
                    <p><strong>Mensajes libres:</strong> ${c.mensajes_libres_permitidos ? 'Habilitados (usar solo en ventana de atención)' : 'Deshabilitados'}</p>
                    <p><strong>Webhook:</strong> <code>/api/whatsapp/webhook</code></p>
                </div>
            `;
        }
        return c;
    }

    async function cargarHistorial() {
        const buscar = encodeURIComponent($w('buscarWhatsApp')?.value?.trim() || '');
        const estado = encodeURIComponent($w('filtroEstadoWhatsApp')?.value || '');
        const origen = encodeURIComponent($w('filtroOrigenWhatsApp')?.value || '');
        const respuesta = await apiFetch(`/whatsapp/historial?buscar=${buscar}&estado=${estado}&origen=${origen}`);
        const mensajes = respuesta.mensajes || [];
        const tbody = $w('whatsappTableBody');
        if (!tbody) return;
        $w('totalWhatsAppTabla').textContent = mensajes.length;
        tbody.innerHTML = mensajes.length
            ? mensajes.map(m => `
                <tr>
                    <td>#${m.id_whatsapp}</td>
                    <td>${escapar(fecha(m.fecha_creacion))}</td>
                    <td>${escapar(m.direccion)}</td>
                    <td>${escapar(m.cliente || '-')}<br><small>${escapar(m.telefono)}</small></td>
                    <td>${escapar(m.origen_tipo || '-')} ${m.origen_id ? `#${m.origen_id}` : ''}</td>
                    <td>${escapar(m.tipo_mensaje || '-')}</td>
                    <td><span class="badge ${m.estado === 'FALLIDO' ? 'badge-inactive' : 'badge-active'}">${escapar(m.estado)}</span></td>
                    <td>${escapar(m.contenido_resumen || '-')} ${m.error_mensaje ? `<br><small>${escapar(m.error_mensaje)}</small>` : ''}</td>
                </tr>
            `).join('')
            : '<tr><td colspan="8" class="table-empty">No hay mensajes registrados.</td></tr>';
    }

    window.cargarWhatsApp = async function () {
        try {
            limpiar();
            await Promise.all([cargarConfiguracion(), cargarHistorial()]);
        } catch (error) {
            mostrar(error.message || 'No se pudo cargar WhatsApp', 'error');
        }
    };

    async function enviar(url, confirmacion) {
        if (confirmacion && !confirm(confirmacion)) return;
        try {
            mostrar('Enviando a Meta WhatsApp Cloud API...', 'success');
            const r = await apiFetch(url, { method: 'POST', body: JSON.stringify({}) });
            mostrar(`${r.mensaje || 'Envío registrado'}${r.wamid ? ` WAMID: ${r.wamid}` : ''}`, 'success');
            await cargarHistorial();
        } catch (error) {
            mostrar(error.message || 'No se pudo enviar por WhatsApp', 'error');
            alert(error.message || 'No se pudo enviar por WhatsApp');
        }
    }

    window.enviarWhatsAppCotizacion = id => enviar(`/whatsapp/cotizaciones/${id}/enviar`, `¿Enviar la cotización #${id} por WhatsApp al cliente?`);
    window.enviarWhatsAppVenta = id => enviar(`/whatsapp/ventas/${id}/enviar`, `¿Enviar la confirmación de la venta #${id} por WhatsApp?`);
    window.enviarWhatsAppServicio = id => enviar(`/whatsapp/servicios/${id}/enviar`, `¿Notificar por WhatsApp el estado del servicio #${id}?`);
    window.enviarWhatsAppComprobante = id => enviar(`/whatsapp/comprobantes/${id}/enviar`, `¿Enviar el PDF del comprobante por WhatsApp al cliente?`);

    window.enviarWhatsAppCliente = async id => {
        const mensaje = prompt('Escribe el mensaje para el cliente. Esta opción solo funciona dentro de la ventana de atención permitida por WhatsApp:');
        if (!mensaje?.trim()) return;
        try {
            const r = await apiFetch(`/whatsapp/clientes/${id}/enviar`, {
                method: 'POST',
                body: JSON.stringify({ mensaje: mensaje.trim() })
            });
            alert(r.mensaje || 'Mensaje enviado');
            if ($w('whatsappTableBody')) await cargarHistorial();
        } catch (error) {
            alert(error.message || 'No se pudo enviar el mensaje');
        }
    };

    document.addEventListener('click', event => {
        const btnComp = event.target.closest('[data-whatsapp-comprobante]');
        if (btnComp) window.enviarWhatsAppComprobante(Number(btnComp.dataset.whatsappComprobante));
    });

    document.addEventListener('DOMContentLoaded', () => {
        $w('btnRecargarWhatsApp')?.addEventListener('click', window.cargarWhatsApp);
        $w('btnBuscarWhatsApp')?.addEventListener('click', cargarHistorial);
        $w('buscarWhatsApp')?.addEventListener('keydown', e => {
            if (e.key === 'Enter') cargarHistorial();
        });
        $w('filtroEstadoWhatsApp')?.addEventListener('change', cargarHistorial);
        $w('filtroOrigenWhatsApp')?.addEventListener('change', cargarHistorial);
    });
})();

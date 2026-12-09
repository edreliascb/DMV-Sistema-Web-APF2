/* DMV Paso 8: boton Activar para clientes inactivos. No modifica app.js ni Paso 7. */
(() => {
    'use strict';
    const tbody = document.getElementById('clientesTableBody');
    if (!tbody) return;

    function esAdmin() {
        try {
            return typeof usuarioActual !== 'undefined' && usuarioActual?.rol === 'ADMINISTRADOR';
        } catch (_) {
            return false;
        }
    }

    function renderizarBotonesActivar() {
        if (!esAdmin()) return;

        tbody.querySelectorAll('tr').forEach(fila => {
            const botonEditar = fila.querySelector('button[onclick^="editarCliente("]');
            const zonaAcciones = fila.querySelector('.table-actions');
            const estado = fila.querySelectorAll('td')[5];
            if (!botonEditar || !zonaAcciones || !estado) return;
            if (!estado.querySelector('.badge-inactive')) return;
            if (zonaAcciones.querySelector('.dmv-btn-reactivar')) return;

            const coincidente = botonEditar.getAttribute('onclick')?.match(/^editarCliente\(([1-9]\d*)\)$/);
            if (!coincidente) return;
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'btn-table dmv-btn-reactivar';
            boton.textContent = 'Activar';
            boton.dataset.clienteId = coincidente[1];
            boton.title = 'Volver a activar este cliente sin perder su historial';
            zonaAcciones.appendChild(boton);
        });
    }

    new MutationObserver(renderizarBotonesActivar).observe(tbody, { childList: true });
    renderizarBotonesActivar();

    tbody.addEventListener('click', async evento => {
        const boton = evento.target.closest('button.dmv-btn-reactivar');
        if (!boton || !esAdmin() || boton.disabled) return;
        const id = Number(boton.dataset.clienteId);
        if (!Number.isSafeInteger(id) || id < 1) return;

        const nombre = boton.closest('tr')?.querySelectorAll('td')[2]?.textContent?.trim() || `#${id}`;
        if (!window.confirm(`¿Deseas ACTIVAR nuevamente al cliente ${nombre}?\n\nSe conservarán sus datos y su historial.`)) return;

        boton.disabled = true;
        try {
            await apiFetch(`/clientes/${id}/activar`, { method: 'PATCH' });
            const busqueda = document.getElementById('buscarCliente')?.value?.trim() || '';
            await cargarClientes(busqueda);
            mostrarMensajeClientes('Cliente activado correctamente.', 'success');
        } catch (error) {
            mostrarMensajeClientes(error?.message || 'No se pudo activar el cliente.', 'error');
        } finally {
            boton.disabled = false;
        }
    });
})();

/* DMV · Paso 7 · Botón Eliminar cliente — solo administradores. */
(() => {
    'use strict';
    const cuerpo = document.getElementById('clientesTableBody');
    if (!cuerpo) return;

    function esAdmin() {
        try { return typeof usuarioActual !== 'undefined' && usuarioActual?.rol === 'ADMINISTRADOR'; }
        catch (_) { return false; }
    }

    function agregarBotones() {
        if (!esAdmin()) return;
        for (const fila of cuerpo.querySelectorAll('tr')) {
            const editar = fila.querySelector('button[onclick^="editarCliente("]');
            const acciones = fila.querySelector('.table-actions');
            if (!editar || !acciones || acciones.querySelector('.dmv-btn-eliminar-permanente')) continue;
            const match = editar.getAttribute('onclick')?.match(/^editarCliente\((\d+)\)$/);
            if (!match) continue;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-danger dmv-btn-eliminar-permanente';
            btn.dataset.clienteId = match[1];
            btn.textContent = 'Eliminar';
            btn.title = 'Eliminar definitivamente solo si no tiene registros vinculados';
            acciones.appendChild(btn);
        }
    }

    // Observa cuando app.js vuelve a dibujar la tabla después de buscar/editar/desactivar.
    new MutationObserver(agregarBotones).observe(cuerpo, { childList: true });
    agregarBotones();

    cuerpo.addEventListener('click', async evento => {
        const btn = evento.target.closest('button.dmv-btn-eliminar-permanente');
        if (!btn || !esAdmin() || btn.disabled) return;
        const id = Number(btn.dataset.clienteId);
        if (!Number.isSafeInteger(id) || id <= 0) return;
        const nombre = btn.closest('tr')?.querySelectorAll('td')[2]?.textContent?.trim() || `#${id}`;
        if (!window.confirm(`¿Eliminar DEFINITIVAMENTE a ${nombre}?\n\nSolo será posible si no tiene ventas, cotizaciones, servicios ni otros registros vinculados.\n\nEsta operación no se puede deshacer.`)) return;
        const confirmacion = window.prompt('Para confirmar la eliminación permanente, escribe ELIMINAR:');
        if (confirmacion !== 'ELIMINAR') return;
        btn.disabled = true;
        try {
            await apiFetch(`/clientes/${id}/permanente`, { method: 'DELETE' });
            await cargarClientes(document.getElementById('buscarCliente')?.value?.trim() || '');
            mostrarMensajeClientes('Cliente eliminado definitivamente.', 'success');
            if (typeof cargarDashboard === 'function') cargarDashboard();
        } catch (error) {
            mostrarMensajeClientes(error?.message || 'No se pudo eliminar el cliente.', 'error');
        } finally {
            btn.disabled = false;
        }
    });
})();

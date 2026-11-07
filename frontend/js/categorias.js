(() => {
    let categorias = [];
    let categoriaEditando = null;

    function esc(v) {
        return String(v ?? '')
            .replaceAll('&','&amp;')
            .replaceAll('<','&lt;')
            .replaceAll('>','&gt;')
            .replaceAll('"','&quot;')
            .replaceAll("'",'&#039;');
    }

    async function request(endpoint, options = {}) {
        const t = localStorage.getItem('dmv_token');
        const headers = { ...(options.headers || {}) };
        if (options.body) headers['Content-Type'] = 'application/json';
        if (t) headers.Authorization = `Bearer ${t}`;
        const r = await fetch(`/api${endpoint}`, { ...options, headers });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.mensaje || 'Error en la operación');
        return data;
    }

    function crearUI() {
        const productoHeader = document.querySelector('#productosSection .module-header');
        if (!productoHeader || document.getElementById('btnGestionarCategorias')) return;

        const acciones = productoHeader.querySelector('button')?.parentElement === productoHeader
            ? productoHeader
            : productoHeader;

        const btn = document.createElement('button');
        btn.id = 'btnGestionarCategorias';
        btn.className = 'btn-secondary';
        btn.type = 'button';
        btn.textContent = 'Categorías';
        btn.style.marginRight = '8px';
        const btnNuevo = document.getElementById('btnNuevoProducto');
        if (btnNuevo) btnNuevo.before(btn); else acciones.appendChild(btn);

        document.body.insertAdjacentHTML('beforeend', `
            <div id="categoriasModal" class="modal-overlay hidden">
                <div class="modal-card" style="max-width:900px;">
                    <div class="modal-header">
                        <div><span class="section-label">INVENTARIO</span><h2>Administración de categorías</h2></div>
                        <button type="button" id="btnCerrarCategorias" class="modal-close">×</button>
                    </div>
                    <div class="form-grid" style="margin-bottom:18px;">
                        <div class="form-group"><label>Nombre</label><input id="categoriaNombre" maxlength="100"></div>
                        <div class="form-group"><label>Descripción</label><input id="categoriaDescripcion" maxlength="250"></div>
                    </div>
                    <div class="modal-actions" style="justify-content:flex-start; margin-bottom:18px;">
                        <button type="button" id="btnGuardarCategoria" class="btn-primary">Guardar categoría</button>
                        <button type="button" id="btnCancelarEdicionCategoria" class="btn-light hidden">Cancelar edición</button>
                    </div>
                    <div id="categoriasMensaje" class="module-message hidden"></div>
                    <div class="table-container">
                        <table>
                            <thead><tr><th>ID</th><th>Categoría</th><th>Descripción</th><th>Productos</th><th>Estado</th><th>Acciones</th></tr></thead>
                            <tbody id="categoriasBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        `);

        btn.addEventListener('click', abrir);
        document.getElementById('btnCerrarCategorias').addEventListener('click', cerrar);
        document.getElementById('btnGuardarCategoria').addEventListener('click', guardar);
        document.getElementById('btnCancelarEdicionCategoria').addEventListener('click', limpiarEdicion);

        const usuario = JSON.parse(localStorage.getItem('dmv_usuario') || 'null');
        if (usuario?.rol !== 'ADMINISTRADOR') btn.classList.add('hidden');
    }

    async function abrir() {
        document.getElementById('categoriasModal').classList.remove('hidden');
        await cargar();
    }
    function cerrar() {
        document.getElementById('categoriasModal').classList.add('hidden');
        limpiarEdicion();
    }
    function mensaje(texto, tipo='success') {
        const el = document.getElementById('categoriasMensaje');
        el.textContent = texto;
        el.className = `module-message ${tipo}`;
    }
    function limpiarEdicion() {
        categoriaEditando = null;
        document.getElementById('categoriaNombre').value = '';
        document.getElementById('categoriaDescripcion').value = '';
        document.getElementById('btnGuardarCategoria').textContent = 'Guardar categoría';
        document.getElementById('btnCancelarEdicionCategoria').classList.add('hidden');
    }

    async function cargar() {
        try {
            const r = await request('/categorias');
            categorias = r.categorias || [];
            document.getElementById('categoriasBody').innerHTML = categorias.length ? categorias.map(c => `
                <tr>
                    <td>${c.id_categoria}</td>
                    <td><strong>${esc(c.nombre)}</strong></td>
                    <td>${esc(c.descripcion || '-')}</td>
                    <td>${Number(c.productos_asociados || 0)}</td>
                    <td><span class="status-badge ${c.estado ? 'active' : 'inactive'}">${c.estado ? 'ACTIVA' : 'INACTIVA'}</span></td>
                    <td>
                        <button class="btn-light" onclick="window.editarCategoriaDMV(${c.id_categoria})">Editar</button>
                        <button class="${c.estado ? 'btn-danger' : 'btn-secondary'}" onclick="window.estadoCategoriaDMV(${c.id_categoria}, ${c.estado ? 'false':'true'})">${c.estado ? 'Desactivar':'Activar'}</button>
                    </td>
                </tr>`).join('') : '<tr><td colspan="6" class="table-empty">No hay categorías registradas.</td></tr>';
        } catch (e) { mensaje(e.message, 'error'); }
    }

    async function guardar() {
        const nombre = document.getElementById('categoriaNombre').value.trim();
        const descripcion = document.getElementById('categoriaDescripcion').value.trim();
        if (nombre.length < 2) return mensaje('Ingresa un nombre válido para la categoría.', 'error');
        try {
            if (categoriaEditando) {
                const actual = categorias.find(c => Number(c.id_categoria) === Number(categoriaEditando));
                await request(`/categorias/${categoriaEditando}`, {
                    method:'PUT',
                    body: JSON.stringify({ nombre, descripcion, estado: Boolean(actual?.estado) })
                });
                mensaje('Categoría actualizada correctamente.');
            } else {
                await request('/categorias', { method:'POST', body:JSON.stringify({ nombre, descripcion }) });
                mensaje('Categoría registrada correctamente.');
            }
            limpiarEdicion();
            await cargar();
            if (typeof cargarCategorias === 'function') await cargarCategorias();
        } catch (e) { mensaje(e.message, 'error'); }
    }

    window.editarCategoriaDMV = id => {
        const c = categorias.find(x => Number(x.id_categoria) === Number(id));
        if (!c) return;
        categoriaEditando = id;
        document.getElementById('categoriaNombre').value = c.nombre || '';
        document.getElementById('categoriaDescripcion').value = c.descripcion || '';
        document.getElementById('btnGuardarCategoria').textContent = 'Actualizar categoría';
        document.getElementById('btnCancelarEdicionCategoria').classList.remove('hidden');
    };

    window.estadoCategoriaDMV = async (id, activar) => {
        if (!confirm(`¿${activar ? 'Activar' : 'Desactivar'} esta categoría?`)) return;
        try {
            await request(`/categorias/${id}/estado`, { method:'PATCH', body:JSON.stringify({ activar }) });
            await cargar();
            if (typeof cargarCategorias === 'function') await cargarCategorias();
        } catch (e) { mensaje(e.message, 'error'); }
    };

    crearUI();
})();

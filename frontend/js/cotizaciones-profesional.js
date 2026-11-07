(() => {
    async function resumen() {
        const tokenLocal = localStorage.getItem('dmv_token');
        if (!tokenLocal) return;
        try {
            const r = await fetch('/api/cotizaciones', {
                headers: { Authorization: `Bearer ${tokenLocal}` }
            });
            if (!r.ok) return;
            const data = await r.json();
            const filas = data.cotizaciones || [];
            const hoy = new Date();
            hoy.setHours(0,0,0,0);
            let porVencer = 0;
            const estados = { PENDIENTE:0, APROBADA:0, VENCIDA:0, VENDIDA:0 };
            for (const c of filas) {
                const e = String(c.estado || '').toUpperCase();
                if (Object.prototype.hasOwnProperty.call(estados, e)) estados[e]++;
                if (c.fecha_vencimiento && ['PENDIENTE','APROBADA'].includes(e)) {
                    const f = new Date(c.fecha_vencimiento);
                    f.setHours(0,0,0,0);
                    const dias = Math.ceil((f - hoy) / 86400000);
                    if (dias >= 0 && dias <= 3) porVencer++;
                }
            }
            const panel = document.getElementById('cotizacionesResumenProfesional');
            if (!panel) return;
            panel.innerHTML = `
                <div class="dashboard-card"><span>Pendientes</span><strong>${estados.PENDIENTE}</strong></div>
                <div class="dashboard-card"><span>Aprobadas</span><strong>${estados.APROBADA}</strong></div>
                <div class="dashboard-card"><span>Por vencer ≤ 3 días</span><strong>${porVencer}</strong></div>
                <div class="dashboard-card"><span>Vencidas</span><strong>${estados.VENCIDA}</strong></div>
            `;
        } catch (_) {}
    }

    function init() {
        const section = document.getElementById('cotizacionesSection');
        if (!section || document.getElementById('cotizacionesResumenProfesional')) return;
        const card = section.querySelector('.module-card');
        if (card) {
            card.insertAdjacentHTML('beforebegin', `
                <div id="cotizacionesResumenProfesional" class="dashboard-grid" style="margin-bottom:18px;"></div>
            `);
        }
        document.querySelector('[data-section="cotizaciones"]')?.addEventListener('click', () => setTimeout(resumen, 350));
        document.getElementById('btnRecargarCotizaciones')?.addEventListener('click', () => setTimeout(resumen, 500));
        resumen();
    }

    init();
})();

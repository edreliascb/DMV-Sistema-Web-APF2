/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   APF3 - MÉTRICAS DE CAPACIDAD Y RENDIMIENTO
   ========================================================= */

const estadisticas = {
    totalSolicitudes: 0,
    tiempoAcumuladoMs: 0,
    tiempoMaximoMs: 0,
    errores4xx: 0,
    errores5xx: 0,
    inicio: new Date()
};


function middlewareMetricas(req, res, next) {

    if (!String(req.originalUrl || '').startsWith('/api/')) {
        return next();
    }

    const inicio = process.hrtime.bigint();

    res.on('finish', () => {
        const fin = process.hrtime.bigint();
        const duracionMs = Number(fin - inicio) / 1e6;

        estadisticas.totalSolicitudes += 1;
        estadisticas.tiempoAcumuladoMs += duracionMs;
        estadisticas.tiempoMaximoMs = Math.max(
            estadisticas.tiempoMaximoMs,
            duracionMs
        );

        if (res.statusCode >= 400 && res.statusCode < 500) {
            estadisticas.errores4xx += 1;
        }

        if (res.statusCode >= 500) {
            estadisticas.errores5xx += 1;
        }
    });

    next();
}


function obtenerMetricasAPI() {
    const total = estadisticas.totalSolicitudes;
    const promedio = total > 0
        ? estadisticas.tiempoAcumuladoMs / total
        : 0;

    const disponibilidad = total > 0
        ? ((total - estadisticas.errores5xx) / total) * 100
        : 100;

    return {
        total_solicitudes: total,
        respuesta_promedio_ms: Number(promedio.toFixed(2)),
        respuesta_max_ms: Number(estadisticas.tiempoMaximoMs.toFixed(2)),
        errores_4xx: estadisticas.errores4xx,
        errores_5xx: estadisticas.errores5xx,
        disponibilidad_pct: Number(disponibilidad.toFixed(2)),
        monitoreo_desde: estadisticas.inicio
    };
}


module.exports = {
    middlewareMetricas,
    obtenerMetricasAPI
};

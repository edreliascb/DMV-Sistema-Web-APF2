const os = require('os');

const {
    ejecutarConsulta
} = require('../config/db');

const {
    obtenerMetricasAPI
} = require('../services/metricas.service');


const UMBRALES = {
    respuesta_api_ms: 2000,
    cpu_pct: 80,
    ram_sistema_pct: 80,
    latencia_bd_ms: 500,
    disponibilidad_pct: 99
};


async function asegurarTabla() {
    await ejecutarConsulta(`
        IF OBJECT_ID('dbo.CapacidadMetricas', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.CapacidadMetricas (
                id_metrica INT IDENTITY(1,1) PRIMARY KEY,
                fecha_registro DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
                cpu_proceso_pct DECIMAL(8,2) NOT NULL,
                ram_proceso_mb DECIMAL(12,2) NOT NULL,
                ram_sistema_pct DECIMAL(8,2) NOT NULL,
                respuesta_promedio_ms DECIMAL(12,2) NOT NULL,
                respuesta_max_ms DECIMAL(12,2) NOT NULL,
                latencia_bd_ms DECIMAL(12,2) NOT NULL,
                tamano_bd_mb DECIMAL(14,2) NOT NULL,
                solicitudes_total INT NOT NULL,
                errores_4xx INT NOT NULL,
                errores_5xx INT NOT NULL,
                disponibilidad_pct DECIMAL(8,2) NOT NULL,
                estado NVARCHAR(20) NOT NULL
            );
        END
    `);
}


function obtenerMetricasSistema() {
    const memoriaProceso = process.memoryUsage();
    const totalMemoria = os.totalmem();
    const memoriaLibre = os.freemem();
    const nucleos = Math.max(os.cpus().length, 1);

    const cpu = process.cpuUsage();
    const cpuTotalMicrosegundos = cpu.user + cpu.system;
    const uptimeMicrosegundos = Math.max(process.uptime() * 1e6, 1);
    const cpuPct = Math.min(
        (cpuTotalMicrosegundos / uptimeMicrosegundos / nucleos) * 100,
        100
    );

    const ramSistemaPct = totalMemoria > 0
        ? ((totalMemoria - memoriaLibre) / totalMemoria) * 100
        : 0;

    return {
        cpu_proceso_pct: Number(cpuPct.toFixed(2)),
        ram_proceso_mb: Number((memoriaProceso.rss / 1024 / 1024).toFixed(2)),
        ram_sistema_pct: Number(ramSistemaPct.toFixed(2)),
        ram_sistema_total_gb: Number((totalMemoria / 1024 / 1024 / 1024).toFixed(2)),
        ram_sistema_libre_gb: Number((memoriaLibre / 1024 / 1024 / 1024).toFixed(2)),
        nucleos_cpu: nucleos,
        uptime_segundos: Math.floor(process.uptime()),
        plataforma: `${os.platform()} ${os.release()}`,
        node: process.version
    };
}


async function obtenerMetricasBD() {
    const inicio = process.hrtime.bigint();

    await ejecutarConsulta('SELECT 1 AS ok');

    const fin = process.hrtime.bigint();
    const latenciaBdMs = Number(fin - inicio) / 1e6;

    const filas = await ejecutarConsulta(`
        SELECT
            CAST(
                SUM(size) * 8.0 / 1024.0
                AS DECIMAL(14,2)
            ) AS tamano_bd_mb
        FROM sys.database_files
    `);

    return {
        latencia_bd_ms: Number(latenciaBdMs.toFixed(2)),
        tamano_bd_mb: Number(filas?.[0]?.tamano_bd_mb || 0)
    };
}


function evaluarEstado(datos) {
    const incumplimientos = [];

    if (datos.api.respuesta_promedio_ms > UMBRALES.respuesta_api_ms) {
        incumplimientos.push('Tiempo de respuesta API');
    }

    if (datos.sistema.cpu_proceso_pct > UMBRALES.cpu_pct) {
        incumplimientos.push('CPU');
    }

    if (datos.sistema.ram_sistema_pct > UMBRALES.ram_sistema_pct) {
        incumplimientos.push('Memoria RAM');
    }

    if (datos.base_datos.latencia_bd_ms > UMBRALES.latencia_bd_ms) {
        incumplimientos.push('Latencia de base de datos');
    }

    if (datos.api.disponibilidad_pct < UMBRALES.disponibilidad_pct) {
        incumplimientos.push('Disponibilidad de API');
    }

    let estado = 'NORMAL';

    if (incumplimientos.length >= 3) {
        estado = 'CRITICO';
    } else if (incumplimientos.length > 0) {
        estado = 'ADVERTENCIA';
    }

    return {
        estado,
        incumplimientos
    };
}


async function construirResumen() {
    const [baseDatos] = await Promise.all([
        obtenerMetricasBD()
    ]);

    const datos = {
        fecha: new Date().toISOString(),
        api: obtenerMetricasAPI(),
        sistema: obtenerMetricasSistema(),
        base_datos: baseDatos,
        umbrales: UMBRALES
    };

    datos.evaluacion = evaluarEstado(datos);

    return datos;
}


async function obtenerResumen(req, res) {
    try {
        const datos = await construirResumen();

        return res.status(200).json({
            success: true,
            ...datos
        });

    } catch (error) {
        console.error('Error obteniendo capacidad:', error);

        return res.status(500).json({
            success: false,
            mensaje: 'No se pudieron obtener las métricas de capacidad'
        });
    }
}


async function guardarSnapshot(req, res) {
    try {
        await asegurarTabla();

        const datos = await construirResumen();
        const a = datos.api;
        const s = datos.sistema;
        const b = datos.base_datos;

        await ejecutarConsulta(`
            INSERT INTO CapacidadMetricas (
                cpu_proceso_pct,
                ram_proceso_mb,
                ram_sistema_pct,
                respuesta_promedio_ms,
                respuesta_max_ms,
                latencia_bd_ms,
                tamano_bd_mb,
                solicitudes_total,
                errores_4xx,
                errores_5xx,
                disponibilidad_pct,
                estado
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            s.cpu_proceso_pct,
            s.ram_proceso_mb,
            s.ram_sistema_pct,
            a.respuesta_promedio_ms,
            a.respuesta_max_ms,
            b.latencia_bd_ms,
            b.tamano_bd_mb,
            a.total_solicitudes,
            a.errores_4xx,
            a.errores_5xx,
            a.disponibilidad_pct,
            datos.evaluacion.estado
        ]);

        return res.status(201).json({
            success: true,
            mensaje: 'Evidencia de capacidad registrada correctamente',
            resumen: datos
        });

    } catch (error) {
        console.error('Error guardando capacidad:', error);

        return res.status(500).json({
            success: false,
            mensaje: 'No se pudo registrar la evidencia de capacidad'
        });
    }
}


async function obtenerHistorial(req, res) {
    try {
        await asegurarTabla();

        const limiteSolicitado = Number(req.query.limite || 20);
        const limite = Number.isFinite(limiteSolicitado)
            ? Math.min(Math.max(Math.trunc(limiteSolicitado), 1), 100)
            : 20;

        const historial = await ejecutarConsulta(`
            SELECT TOP ${limite}
                id_metrica,
                fecha_registro,
                cpu_proceso_pct,
                ram_proceso_mb,
                ram_sistema_pct,
                respuesta_promedio_ms,
                respuesta_max_ms,
                latencia_bd_ms,
                tamano_bd_mb,
                solicitudes_total,
                errores_4xx,
                errores_5xx,
                disponibilidad_pct,
                estado
            FROM CapacidadMetricas
            ORDER BY id_metrica DESC
        `);

        return res.status(200).json({
            success: true,
            cantidad: historial.length,
            historial
        });

    } catch (error) {
        console.error('Error consultando historial capacidad:', error);

        return res.status(500).json({
            success: false,
            mensaje: 'No se pudo consultar el historial de capacidad'
        });
    }
}


module.exports = {
    obtenerResumen,
    guardarSnapshot,
    obtenerHistorial
};

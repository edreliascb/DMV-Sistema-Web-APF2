const {
    ejecutarConsulta
} = require('../config/db');

const {
    asegurarEsquemaInventario
} = require('../services/inventario.service');

function numero(valor) {
    return Number(valor || 0);
}

function normalizarRol(valor) {
    return String(valor || '').trim().toUpperCase();
}

async function obtenerResumenDashboard(req, res) {

    try {

        await asegurarEsquemaInventario();

        const rol = normalizarRol(req.usuario?.rol);
        const usuarioId = Number(req.usuario?.id_usuario || 0);

        const [
            ventasMesR,
            comprasMesR,
            stockR,
            serviciosR,
            cajaR,
            solicitudesR,
            cambiosR,
            sunatR,
            finanzasR,
            serviciosAtrasadosR,
            cotizacionesR
        ] = await Promise.all([

            ejecutarConsulta(`
                SELECT
                    COUNT(*) AS cantidad,
                    ISNULL(SUM(total), 0) AS total
                FROM Ventas
                WHERE YEAR(fecha) = YEAR(GETDATE())
                  AND MONTH(fecha) = MONTH(GETDATE())
            `),

            ejecutarConsulta(`
                SELECT
                    COUNT(*) AS cantidad,
                    ISNULL(SUM(total), 0) AS total
                FROM Compras
                WHERE YEAR(fecha) = YEAR(GETDATE())
                  AND MONTH(fecha) = MONTH(GETDATE())
            `),

            ejecutarConsulta(`
                SELECT
                    COUNT(*) AS productos_activos,
                    ISNULL(SUM(CASE WHEN stock <= stock_minimo THEN 1 ELSE 0 END), 0) AS stock_bajo,
                    ISNULL(SUM(stock), 0) AS unidades_stock
                FROM Productos
                WHERE estado = 1
            `),

            ejecutarConsulta(
                rol === 'TECNICO'
                    ? `
                        SELECT
                            COUNT(*) AS total,
                            ISNULL(SUM(CASE WHEN estado IN ('ASIGNADO','EN PROCESO') THEN 1 ELSE 0 END), 0) AS pendientes,
                            ISNULL(SUM(CASE WHEN estado = 'FINALIZADO' THEN 1 ELSE 0 END), 0) AS finalizados
                        FROM Servicios
                        WHERE id_tecnico = ?
                    `
                    : `
                        SELECT
                            COUNT(*) AS total,
                            ISNULL(SUM(CASE WHEN estado IN ('PENDIENTE','ASIGNADO','EN PROCESO') THEN 1 ELSE 0 END), 0) AS pendientes,
                            ISNULL(SUM(CASE WHEN estado = 'FINALIZADO' THEN 1 ELSE 0 END), 0) AS finalizados
                        FROM Servicios
                    `,
                rol === 'TECNICO' ? [usuarioId] : []
            ),

            ejecutarConsulta(`
                SELECT TOP 1
                    id_caja,
                    estado,
                    saldo_inicial,
                    saldo_final,
                    fecha_apertura
                FROM Caja
                WHERE estado = 'ABIERTA'
                ORDER BY id_caja DESC
            `),

            ejecutarConsulta(`
                IF OBJECT_ID(N'dbo.SolicitudesTI', N'U') IS NULL
                BEGIN
                    SELECT 0 AS abiertas, 0 AS criticas;
                END
                ELSE
                BEGIN
                    SELECT
                        COUNT(*) AS abiertas,
                        ISNULL(SUM(CASE WHEN prioridad = 'CRITICA' THEN 1 ELSE 0 END), 0) AS criticas
                    FROM SolicitudesTI
                    WHERE estado NOT IN ('CERRADA', 'RECHAZADA')
                      AND (? = 'ADMINISTRADOR' OR id_solicitante = ?);
                END
            `, [rol, usuarioId]),

            ejecutarConsulta(`
                IF OBJECT_ID(N'dbo.CambiosTI', N'U') IS NULL
                BEGIN
                    SELECT 0 AS pendientes, 0 AS alto_riesgo;
                END
                ELSE
                BEGIN
                    SELECT
                        COUNT(*) AS pendientes,
                        ISNULL(SUM(CASE WHEN riesgo IN ('ALTO','CRITICO') THEN 1 ELSE 0 END), 0) AS alto_riesgo
                    FROM CambiosTI
                    WHERE estado NOT IN ('CERRADO', 'RECHAZADO');
                END
            `),

            ejecutarConsulta(`
                IF OBJECT_ID(N'dbo.ComprobantesElectronicos', N'U') IS NULL
                BEGIN
                    SELECT 0 AS pendientes, 0 AS rechazados;
                END
                ELSE
                BEGIN
                    SELECT
                        ISNULL(SUM(CASE WHEN estado_sunat IN ('PENDIENTE','PENDIENTE_RESUMEN','EN_RESUMEN') THEN 1 ELSE 0 END), 0) AS pendientes,
                        ISNULL(SUM(CASE WHEN estado_sunat IN ('RECHAZADO','ERROR') THEN 1 ELSE 0 END), 0) AS rechazados
                    FROM ComprobantesElectronicos;
                END
            `),

            ejecutarConsulta(`
                SELECT
                  ISNULL(SUM(CASE WHEN saldo_pendiente > 0 AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END),0) AS cobrar_vencidas,
                  ISNULL(SUM(CASE WHEN saldo_pendiente > 0 AND fecha_vencimiento BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY,3,CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END),0) AS cobrar_proximas,
                  (SELECT ISNULL(SUM(CASE WHEN saldo_pendiente > 0 AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END),0) FROM Compras) AS pagar_vencidas,
                  (SELECT ISNULL(SUM(CASE WHEN saldo_pendiente > 0 AND fecha_vencimiento BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY,3,CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END),0) FROM Compras) AS pagar_proximas
                FROM Ventas
            `),

            ejecutarConsulta(
                rol === 'TECNICO'
                    ? `SELECT COUNT(*) AS atrasados FROM Servicios WHERE id_tecnico=? AND estado IN ('ASIGNADO','EN PROCESO') AND DATEDIFF(DAY,fecha_registro,GETDATE()) >= 3`
                    : `SELECT COUNT(*) AS atrasados FROM Servicios WHERE estado IN ('ASIGNADO','EN PROCESO') AND DATEDIFF(DAY,fecha_registro,GETDATE()) >= 3`,
                rol === 'TECNICO' ? [usuarioId] : []
            ),

            ejecutarConsulta(`
                SELECT
                    ISNULL(SUM(CASE WHEN estado IN ('PENDIENTE','APROBADA') AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END),0) AS vencidas,
                    ISNULL(SUM(CASE WHEN estado IN ('PENDIENTE','APROBADA') AND fecha_vencimiento BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY,3,CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END),0) AS por_vencer
                FROM Cotizaciones
            `)
        ]);

        const ventasMes = ventasMesR[0] || {};
        const comprasMes = comprasMesR[0] || {};
        const stock = stockR[0] || {};
        const servicios = serviciosR[0] || {};
        const caja = cajaR[0] || null;
        const solicitudes = solicitudesR[0] || {};
        const cambios = cambiosR[0] || {};
        const sunat = sunatR[0] || {};
        const finanzas = finanzasR[0] || {};
        const serviciosAtrasados = serviciosAtrasadosR[0] || {};
        const cotizaciones = cotizacionesR[0] || {};

        const metricas = {
            ventas_mes_cantidad: numero(ventasMes.cantidad),
            ventas_mes_total: numero(ventasMes.total),
            compras_mes_cantidad: numero(comprasMes.cantidad),
            compras_mes_total: numero(comprasMes.total),
            productos_activos: numero(stock.productos_activos),
            unidades_stock: numero(stock.unidades_stock),
            stock_bajo: numero(stock.stock_bajo),
            servicios_pendientes: numero(servicios.pendientes),
            servicios_finalizados: numero(servicios.finalizados),
            solicitudes_abiertas: numero(solicitudes.abiertas),
            solicitudes_criticas: numero(solicitudes.criticas),
            cambios_pendientes: rol === 'ADMINISTRADOR'
                ? numero(cambios.pendientes)
                : 0,
            cambios_alto_riesgo: rol === 'ADMINISTRADOR'
                ? numero(cambios.alto_riesgo)
                : 0,
            sunat_pendientes: ['ADMINISTRADOR', 'VENTAS', 'CAJA'].includes(rol)
                ? numero(sunat.pendientes)
                : 0,
            sunat_rechazados: ['ADMINISTRADOR', 'VENTAS', 'CAJA'].includes(rol)
                ? numero(sunat.rechazados)
                : 0,
            cobrar_vencidas: numero(finanzas.cobrar_vencidas),
            cobrar_proximas: numero(finanzas.cobrar_proximas),
            pagar_vencidas: numero(finanzas.pagar_vencidas),
            pagar_proximas: numero(finanzas.pagar_proximas),
            servicios_atrasados: numero(serviciosAtrasados.atrasados),
            cotizaciones_vencidas: numero(cotizaciones.vencidas),
            cotizaciones_por_vencer: numero(cotizaciones.por_vencer),
            caja_abierta: Boolean(caja),
            saldo_caja: caja
                ? numero(caja.saldo_final ?? caja.saldo_inicial)
                : 0
        };

        const notificaciones = [];

        if (metricas.stock_bajo > 0 && ['ADMINISTRADOR', 'VENTAS'].includes(rol)) {
            notificaciones.push({
                tipo: 'ADVERTENCIA',
                icono: '📦',
                titulo: 'Stock bajo',
                mensaje: `${metricas.stock_bajo} producto(s) requieren reposición.`,
                seccion: 'productos'
            });
        }

        if (metricas.servicios_pendientes > 0) {
            notificaciones.push({
                tipo: 'INFO',
                icono: '🔧',
                titulo: 'Servicios pendientes',
                mensaje: `${metricas.servicios_pendientes} servicio(s) requieren seguimiento.`,
                seccion: 'servicios'
            });
        }

        if (metricas.solicitudes_criticas > 0) {
            notificaciones.push({
                tipo: 'CRITICA',
                icono: '🚨',
                titulo: 'Solicitudes críticas',
                mensaje: `${metricas.solicitudes_criticas} solicitud(es) crítica(s) siguen abiertas.`,
                seccion: 'solicitudes'
            });
        } else if (metricas.solicitudes_abiertas > 0) {
            notificaciones.push({
                tipo: 'INFO',
                icono: '🎫',
                titulo: 'Solicitudes TI',
                mensaje: `${metricas.solicitudes_abiertas} solicitud(es) siguen abiertas.`,
                seccion: 'solicitudes'
            });
        }

        if (rol === 'ADMINISTRADOR' && metricas.cambios_pendientes > 0) {
            notificaciones.push({
                tipo: metricas.cambios_alto_riesgo > 0 ? 'ADVERTENCIA' : 'INFO',
                icono: '🔄',
                titulo: 'Cambios pendientes',
                mensaje: `${metricas.cambios_pendientes} cambio(s) requieren gestión${metricas.cambios_alto_riesgo > 0 ? `; ${metricas.cambios_alto_riesgo} de riesgo alto/crítico` : ''}.`,
                seccion: 'cambios'
            });
        }

        if (['ADMINISTRADOR', 'CAJA'].includes(rol) && !metricas.caja_abierta) {
            notificaciones.push({
                tipo: 'ADVERTENCIA',
                icono: '💵',
                titulo: 'Caja cerrada',
                mensaje: 'No existe una caja abierta para registrar operaciones de contado.',
                seccion: 'caja'
            });
        }

        if (metricas.sunat_rechazados > 0) {
            notificaciones.push({
                tipo: 'CRITICA',
                icono: '🧾',
                titulo: 'Comprobantes con observación',
                mensaje: `${metricas.sunat_rechazados} comprobante(s) están rechazados o con error.`,
                seccion: 'comprobantes'
            });
        } else if (metricas.sunat_pendientes > 0) {
            notificaciones.push({
                tipo: 'INFO',
                icono: '🧾',
                titulo: 'Comprobantes pendientes',
                mensaje: `${metricas.sunat_pendientes} comprobante(s) están pendientes de envío/proceso.`,
                seccion: 'comprobantes'
            });
        }


        if (['ADMINISTRADOR','VENTAS'].includes(rol) && metricas.cotizaciones_vencidas > 0) {
            notificaciones.push({ tipo:'ADVERTENCIA', icono:'📝', titulo:'Cotizaciones vencidas', mensaje:`${metricas.cotizaciones_vencidas} cotización(es) superaron su vigencia.`, seccion:'cotizaciones' });
        } else if (['ADMINISTRADOR','VENTAS'].includes(rol) && metricas.cotizaciones_por_vencer > 0) {
            notificaciones.push({ tipo:'INFO', icono:'📝', titulo:'Cotizaciones por vencer', mensaje:`${metricas.cotizaciones_por_vencer} cotización(es) vencen dentro de 3 días.`, seccion:'cotizaciones' });
        }

        if (metricas.servicios_atrasados > 0) {
            notificaciones.push({ tipo:'ADVERTENCIA', icono:'⏱️', titulo:'Servicios con demora', mensaje:`${metricas.servicios_atrasados} servicio(s) llevan 3 días o más pendientes.`, seccion:'servicios' });
        }

        if (['ADMINISTRADOR','VENTAS','CAJA'].includes(rol) && metricas.cobrar_vencidas > 0) {
            notificaciones.push({ tipo:'CRITICA', icono:'💳', titulo:'Cuentas por cobrar vencidas', mensaje:`${metricas.cobrar_vencidas} cuenta(s) de clientes están vencidas.`, seccion:'finanzas' });
        } else if (['ADMINISTRADOR','VENTAS','CAJA'].includes(rol) && metricas.cobrar_proximas > 0) {
            notificaciones.push({ tipo:'ADVERTENCIA', icono:'💳', titulo:'Cobros próximos', mensaje:`${metricas.cobrar_proximas} cuenta(s) vencen dentro de 3 días.`, seccion:'finanzas' });
        }

        if (['ADMINISTRADOR','CAJA'].includes(rol) && metricas.pagar_vencidas > 0) {
            notificaciones.push({ tipo:'CRITICA', icono:'🏭', titulo:'Pagos a proveedores vencidos', mensaje:`${metricas.pagar_vencidas} obligación(es) están vencidas.`, seccion:'finanzas' });
        } else if (['ADMINISTRADOR','CAJA'].includes(rol) && metricas.pagar_proximas > 0) {
            notificaciones.push({ tipo:'ADVERTENCIA', icono:'🏭', titulo:'Pagos próximos', mensaje:`${metricas.pagar_proximas} obligación(es) vencen dentro de 3 días.`, seccion:'finanzas' });
        }

        if (notificaciones.length === 0) {
            notificaciones.push({
                tipo: 'OK',
                icono: '✅',
                titulo: 'Operación estable',
                mensaje: 'No hay alertas prioritarias para el usuario actual.',
                seccion: 'dashboard'
            });
        }

        return res.status(200).json({
            success: true,
            rol,
            metricas,
            notificaciones,
            generado_en: new Date().toISOString()
        });

    } catch (error) {

        console.error('Error al cargar dashboard avanzado:', error);

        return res.status(500).json({
            success: false,
            mensaje: 'No se pudo cargar el resumen operativo del dashboard'
        });

    }
}

module.exports = {
    obtenerResumenDashboard
};

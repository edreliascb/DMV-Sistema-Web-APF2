const {
    ejecutarConsulta
} = require('../config/db');

const {
    asegurarTablaAuditoria
} = require('../services/auditoria.service');


function fechaValida(valor) {

    if (!valor) return null;

    const texto = String(valor).trim();

    return /^\d{4}-\d{2}-\d{2}$/.test(texto)
        ? texto
        : null;
}


async function listarAuditoria(req, res) {

    try {

        await asegurarTablaAuditoria();

        const desde = fechaValida(req.query.desde);
        const hasta = fechaValida(req.query.hasta);
        const modulo = String(req.query.modulo || '').trim();
        const accion = String(req.query.accion || '').trim();
        const usuario = String(req.query.usuario || '').trim();
        const estado = String(req.query.estado || '').trim().toUpperCase();

        let limite = Number(req.query.limite || 200);

        if (!Number.isInteger(limite) || limite < 1) {
            limite = 200;
        }

        limite = Math.min(limite, 500);

        const condiciones = [];
        const parametros = [];

        if (desde) {
            condiciones.push('CAST(a.fecha AS DATE) >= ?');
            parametros.push(desde);
        }

        if (hasta) {
            condiciones.push('CAST(a.fecha AS DATE) <= ?');
            parametros.push(hasta);
        }

        if (modulo) {
            condiciones.push('a.modulo = ?');
            parametros.push(modulo);
        }

        if (accion) {
            condiciones.push('a.accion = ?');
            parametros.push(accion);
        }

        if (usuario) {
            condiciones.push('ISNULL(a.usuario, \'\') LIKE ?');
            parametros.push(`%${usuario}%`);
        }

        if (estado === 'EXITO') {
            condiciones.push('a.codigo_http BETWEEN 200 AND 399');
        }

        if (estado === 'ERROR') {
            condiciones.push('a.codigo_http >= 400');
        }

        const where =
            condiciones.length
                ? `WHERE ${condiciones.join(' AND ')}`
                : '';

        const registros =
            await ejecutarConsulta(
                `
                SELECT TOP ${limite}
                    a.id_auditoria,
                    a.id_usuario,
                    a.usuario,
                    a.rol,
                    a.modulo,
                    a.accion,
                    a.metodo,
                    a.ruta,
                    a.detalle,
                    a.codigo_http,
                    a.ip,
                    a.fecha
                FROM AuditoriaSistema a
                ${where}
                ORDER BY a.id_auditoria DESC
                `,
                parametros
            );

        const resumenResultado =
            await ejecutarConsulta(
                `
                SELECT
                    COUNT(*) AS total_hoy,
                    COUNT(DISTINCT CASE WHEN usuario IS NOT NULL THEN usuario END) AS usuarios_hoy,
                    SUM(CASE WHEN codigo_http BETWEEN 200 AND 399 THEN 1 ELSE 0 END) AS exitos_hoy,
                    SUM(CASE WHEN codigo_http >= 400 THEN 1 ELSE 0 END) AS errores_hoy
                FROM AuditoriaSistema
                WHERE CAST(fecha AS DATE) = CAST(GETDATE() AS DATE)
                `
            );

        const catalogos =
            await ejecutarConsulta(
                `
                SELECT DISTINCT modulo, accion
                FROM AuditoriaSistema
                WHERE modulo IS NOT NULL
                  AND accion IS NOT NULL
                ORDER BY modulo, accion
                `
            );

        return res.status(200).json({
            success: true,
            cantidad: registros.length,
            auditoria: registros,
            resumen: resumenResultado[0] || {
                total_hoy: 0,
                usuarios_hoy: 0,
                exitos_hoy: 0,
                errores_hoy: 0
            },
            catalogos
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al consultar la bitácora de auditoría'
        });

    }
}


module.exports = {
    listarAuditoria
};

'use strict';
// Las rutas siguen protegidas por JWT y roles desde datos-peru.routes.js.
const { resolver } = require('../services/orquestador-clientes.service');
const { obtenerConfiguracion } = require('../services/datos-peru.service');

function responderError(res, error, tipo) {
    if (!error?.status) console.error(`Consulta ${tipo}:`, error?.message || 'Fallo desconocido');
    return res.status(error?.status || 503).json({
        success: false,
        mensaje: error?.status ? error.message
            : 'No se pudo comprobar el documento. No repitas consultas FD sin revisar el saldo.',
        codigo: error?.codigo || 'ERROR_ORQUESTACION'
    });
}

async function consultaDni(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    try {
        const verificarNombre = req.query?.verificar_nombre === '1';
        // Al verificar un cliente existente se exige permiso administrativo.
        if (verificarNombre && req.usuario?.rol !== 'ADMINISTRADOR') {
            return res.status(403).json({ success: false, mensaje: 'Solo un administrador puede actualizar nombres de prueba mediante Codart.' });
        }
        const resultado = await resolver('DNI', req.params.dni, {
            verificarNombre,
            idCliente: req.query?.cliente_id
        });
        return res.status(200).json({ success: true, ...resultado });
    } catch (error) { return responderError(res, error, 'DNI'); }
}
async function consultaRuc(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    try {
        const resultado = await resolver('RUC', req.params.ruc);
        return res.status(200).json({ success: true, ...resultado });
    } catch (error) { return responderError(res, error, 'RUC'); }
}
async function configuracion(req, res) {
    return res.status(200).json({ success: true, configuracion: obtenerConfiguracion() });
}
module.exports = { consultaDni, consultaRuc, configuracion };

'use strict';
const { eliminarSiSinRelaciones, idValido } = require('../services/clientes-eliminar-seguro.service');

async function eliminarClienteDefinitivamente(req, res) {
    const id = Number(req.params.id);
    if (!idValido(id) || String(req.params.id) !== String(id)) {
        return res.status(400).json({ success: false, mensaje: 'ID de cliente inválido' });
    }
    try {
        const { obtenerPool } = require('../config/db');
        const sql = require('mssql');
        const resultado = await eliminarSiSinRelaciones(id, { obtenerPool, sql });
        if (resultado.estado === 'no_encontrado') {
            return res.status(404).json({ success: false, mensaje: 'Cliente no encontrado' });
        }
        if (resultado.estado === 'relacionado') {
            return res.status(409).json({
                success: false,
                mensaje: 'No se puede eliminar este cliente porque tiene cotizaciones, ventas, servicios u otros registros relacionados. Puedes desactivarlo para conservar el historial.'
            });
        }
        if (resultado.estado !== 'eliminado') {
            return res.status(400).json({ success: false, mensaje: 'Solicitud de eliminación inválida' });
        }
        // No registrar DNI ni otros datos personales en la bitácora del servidor.
        console.info('[DMV][CLIENTE_ELIMINADO]', {
            id_cliente: id,
            usuario: req.usuario?.id_usuario || req.usuario?.id || 'admin',
            fecha: new Date().toISOString()
        });
        return res.status(200).json({ success: true, mensaje: 'Cliente eliminado definitivamente' });
    } catch (error) {
        console.error('[DMV][ELIMINAR_CLIENTE]', error.message);
        return res.status(500).json({ success: false, mensaje: 'No se pudo eliminar el cliente. No se modificaron datos.' });
    }
}

module.exports = { eliminarClienteDefinitivamente };

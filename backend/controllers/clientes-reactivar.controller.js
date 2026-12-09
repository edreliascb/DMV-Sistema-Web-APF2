'use strict';

const { reactivarClienteSiInactivo } = require('../services/clientes-reactivar.service');

function idClienteValido(valor) {
    return typeof valor === 'string' && /^[1-9]\d*$/.test(valor) && Number.isSafeInteger(Number(valor));
}

async function reactivarCliente(req, res) {
    const valor = req.params?.id;
    if (!idClienteValido(valor)) {
        return res.status(400).json({ success: false, mensaje: 'ID de cliente inválido' });
    }

    try {
        const { ejecutarConsulta } = require('../config/db');
        const resultado = await reactivarClienteSiInactivo(Number(valor), ejecutarConsulta);

        if (resultado.estado === 'no_encontrado') {
            return res.status(404).json({ success: false, mensaje: 'Cliente no encontrado' });
        }
        if (resultado.estado === 'ya_activo') {
            return res.status(409).json({ success: false, mensaje: 'El cliente ya está activo' });
        }
        if (resultado.estado !== 'reactivado') {
            return res.status(409).json({ success: false, mensaje: 'No se pudo actualizar el estado del cliente' });
        }

        // No registrar nombres, DNI, RUC ni otros datos personales en logs.
        console.info('[DMV][CLIENTE_REACTIVADO]', {
            id_cliente: resultado.id_cliente,
            usuario: req.usuario?.id_usuario || req.usuario?.id || 'administrador',
            fecha: new Date().toISOString()
        });
        return res.status(200).json({ success: true, mensaje: 'Cliente activado correctamente', id_cliente: resultado.id_cliente });
    } catch (error) {
        console.error('[DMV][CLIENTE_REACTIVAR]', error?.message || 'Error de servidor');
        return res.status(500).json({ success: false, mensaje: 'No se pudo activar el cliente' });
    }
}

module.exports = { reactivarCliente, idClienteValido };

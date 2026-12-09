'use strict';

/** Reactiva exclusivamente clientes existentes e inactivos. No duplica ni borra registros. */
async function reactivarClienteSiInactivo(id, ejecutarConsulta) {
    if (!Number.isSafeInteger(id) || id < 1 || typeof ejecutarConsulta !== 'function') {
        throw new TypeError('Identificador de cliente inválido');
    }

    // SQL parametrizado: solo cambia la columna estado del cliente objetivo.
    // OUTPUT permite saber si efectivamente hubo un cambio.
    const actualizados = await ejecutarConsulta(`
        UPDATE Clientes
        SET estado = 1
        OUTPUT INSERTED.id_cliente
        WHERE id_cliente = ? AND estado = 0
    `, [id]);

    if (actualizados.length > 0) {
        return { estado: 'reactivado', id_cliente: id };
    }

    const clientes = await ejecutarConsulta(`
        SELECT id_cliente, estado
        FROM Clientes
        WHERE id_cliente = ?
    `, [id]);

    if (!clientes.length) return { estado: 'no_encontrado' };
    return { estado: clientes[0].estado ? 'ya_activo' : 'sin_cambio' };
}

module.exports = { reactivarClienteSiInactivo };

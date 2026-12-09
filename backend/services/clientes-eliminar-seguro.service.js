'use strict';

// Eliminación física segura: NO elimina clientes que tengan vínculos en otras tablas.
// Busca todas las columnas id_cliente y las referencias FK, incluidas las agregadas
// después de APF3. Usa una transacción serializable para evitar carreras.
function idValido(valor) {
    return Number.isSafeInteger(valor) && valor > 0;
}

function identificar(nombre) {
    const valor = String(nombre);
    if (!valor || valor.length > 128 || valor.includes('\0')) {
        throw new Error('Identificador de base de datos inválido');
    }
    return '[' + valor.replaceAll(']', ']]') + ']';
}

async function eliminarSiSinRelaciones(id, { sql, obtenerPool }) {
    if (!idValido(id)) {
        return { estado: 'id_invalido' };
    }

    const pool = await obtenerPool();
    const tx = new sql.Transaction(pool);
    await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    let abierta = true;
    try {
        const cliente = await new sql.Request(tx)
            .input('id', sql.Int, id)
            .query(`SELECT id_cliente FROM dbo.Clientes WITH (UPDLOCK, HOLDLOCK)
                    WHERE id_cliente = @id`);

        if (!cliente.recordset || cliente.recordset.length === 0) {
            await tx.rollback(); abierta = false;
            return { estado: 'no_encontrado' };
        }

        // Fail closed: si no es posible inspeccionar dependencias, no borramos.
        const metadatos = await new sql.Request(tx).query(`
            SELECT sch.name AS esquema, tab.name AS tabla, col.name AS columna
            FROM sys.columns col
            INNER JOIN sys.tables tab ON tab.object_id = col.object_id
            INNER JOIN sys.schemas sch ON sch.schema_id = tab.schema_id
            WHERE col.name = N'id_cliente'
              AND tab.object_id <> OBJECT_ID(N'dbo.Clientes')
              AND tab.is_ms_shipped = 0
            UNION
            SELECT sch.name AS esquema, tab.name AS tabla, col.name AS columna
            FROM sys.foreign_key_columns fkc
            INNER JOIN sys.tables tab ON tab.object_id = fkc.parent_object_id
            INNER JOIN sys.schemas sch ON sch.schema_id = tab.schema_id
            INNER JOIN sys.columns col
              ON col.object_id = fkc.parent_object_id AND col.column_id = fkc.parent_column_id
            WHERE fkc.referenced_object_id = OBJECT_ID(N'dbo.Clientes')
        `);

        for (const ref of (metadatos.recordset || [])) {
            const tabla = `${identificar(ref.esquema)}.${identificar(ref.tabla)}`;
            const columna = identificar(ref.columna);
            const resultado = await new sql.Request(tx)
                .input('id', sql.Int, id)
                .query(`SELECT TOP (1) 1 AS relacionado FROM ${tabla} WITH (HOLDLOCK)
                        WHERE ${columna} = @id`);
            if (resultado.recordset && resultado.recordset.length > 0) {
                await tx.rollback(); abierta = false;
                return { estado: 'relacionado' };
            }
        }

        const borrado = await new sql.Request(tx)
            .input('id', sql.Int, id)
            .query('DELETE FROM dbo.Clientes WHERE id_cliente = @id');
        if (!borrado.rowsAffected || borrado.rowsAffected[0] !== 1) {
            throw new Error('La eliminación no afectó exactamente un cliente');
        }

        await tx.commit(); abierta = false;
        return { estado: 'eliminado' };
    } catch (error) {
        if (abierta) {
            try { await tx.rollback(); } catch (_) { /* conservar error original */ }
        }
        if (Number(error.number) === 547 || Number(error.originalError?.info?.number) === 547) {
            return { estado: 'relacionado' };
        }
        throw error;
    }
}

module.exports = { idValido, identificar, eliminarSiSinRelaciones };

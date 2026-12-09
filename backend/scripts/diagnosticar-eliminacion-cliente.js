'use strict';
/**
 * DMV – diagnóstico de relaciones que impiden eliminar físicamente un cliente.
 * SOLO LECTURA: No hace UPDATE, DELETE ni INSERT.
 * No muestra nombres, DNI, teléfonos ni contraseñas.
 * Ejecutar: node backend/scripts/diagnosticar-eliminacion-cliente.js 4
 */
function validarId(valor) {
  const n = Number(valor);
  if (!/^[1-9]\d*$/.test(String(valor ?? '')) || !Number.isSafeInteger(n)) {
    throw new Error('Indica un ID positivo. Ejemplo: node backend/scripts/diagnosticar-eliminacion-cliente.js 4');
  }
  return n;
}

function escapado(nombre) {
  if (typeof nombre !== 'string' || !nombre || nombre.length > 128 || nombre.includes('\0')) {
    throw new Error('Identificador SQL no permitido');
  }
  return '[' + nombre.replace(/]/g, ']]') + ']';
}

async function diagnosticar(id, { pool, sql }) {
  const idCliente = validarId(id);
  const cliente = await pool.request()
    .input('id_cliente', sql.Int, idCliente)
    .query('SELECT TOP (1) id_cliente, estado FROM dbo.Clientes WHERE id_cliente = @id_cliente');
  if (!cliente.recordset?.length) {
    return { encontrado: false, id: idCliente, dependencias: [], total: 0 };
  }
  // Buscar todas las columnas llamadas id_cliente y las referencias de FK, incluso si
  // tienen otro nombre. Evitar asumir que el esquema sigue igual que en el ZIP.
  const metadatos = await pool.request().query(`
    SELECT DISTINCT esquema, tabla, columna FROM (
      SELECT s.name AS esquema, t.name AS tabla, c.name AS columna
      FROM sys.tables t JOIN sys.schemas s ON t.schema_id = s.schema_id
      JOIN sys.columns c ON c.object_id = t.object_id
      WHERE c.name = N'id_cliente' AND t.is_ms_shipped = 0
      UNION ALL
      SELECT s.name AS esquema, t.name AS tabla, c.name AS columna
      FROM sys.foreign_key_columns fk
      JOIN sys.tables t ON t.object_id = fk.parent_object_id
      JOIN sys.schemas s ON s.schema_id = t.schema_id
      JOIN sys.columns c ON c.object_id = fk.parent_object_id AND c.column_id = fk.parent_column_id
      WHERE fk.referenced_object_id = OBJECT_ID(N'dbo.Clientes')
    ) v
    WHERE NOT (esquema = N'dbo' AND tabla = N'Clientes')
    ORDER BY esquema, tabla, columna`);
  const refs = metadatos.recordset || [];
  const dependencias = [];
  for (const ref of refs) {
    const identificador = `${escapado(ref.esquema)}.${escapado(ref.tabla)}`;
    const columna = escapado(ref.columna);
    const conteo = await pool.request()
      .input('id_cliente', sql.Int, idCliente)
      .query(`SELECT COUNT_BIG(*) AS cantidad FROM ${identificador} WHERE ${columna} = @id_cliente`);
    const cantidad = Number(conteo.recordset?.[0]?.cantidad || 0);
    if (!Number.isSafeInteger(cantidad) || cantidad < 0) throw new Error('Conteo inválido');
    if (cantidad > 0) dependencias.push({ tabla: `${ref.esquema}.${ref.tabla}`, columna: ref.columna, cantidad });
  }
  return {
    encontrado: true, id: idCliente,
    estado: cliente.recordset[0].estado ? 'ACTIVO' : 'INACTIVO',
    dependencias,
    total: dependencias.reduce((s, r) => s + r.cantidad, 0)
  };
}

async function main() {
  const id = validarId(process.argv[2]);
  const { obtenerPool } = require('../config/db');
  const sql = require('mssql');
  const pool = await obtenerPool();
  try {
    const resumen = await diagnosticar(id, { pool, sql });
    console.log(`\nDMV - DIAGNOSTICO SIN BORRAR DATOS - CLIENTE ID ${id}\n`);
    if (!resumen.encontrado) {
      console.log('Cliente no encontrado. No se ha realizado ningún cambio.');
      return;
    }
    console.log('Estado:', resumen.estado);
    if (!resumen.dependencias.length) {
      console.log('No hay referencias directas detectadas. Puede intentar Eliminar desde el módulo Clientes.');
      console.log('El servidor volverá a comprobar las relaciones antes del borrado definitivo.');
      return;
    }
    console.log('TABLAS CON REGISTROS RELACIONADOS:');
    console.table(resumen.dependencias);
    console.log('Total de referencias directas:', resumen.total);
    console.log('No se ha borrado nada. También pueden existir registros hijos de estas tablas.');
    console.log('No elimines esas ventas, cotizaciones o servicios sin revisar su impacto en inventario, caja e historial.');
  } finally {
    await pool.close();
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error('DIAGNOSTICO NO COMPLETADO:', err.message);
    process.exitCode = 1;
  });
}
module.exports = { validarId, escapado, diagnosticar };

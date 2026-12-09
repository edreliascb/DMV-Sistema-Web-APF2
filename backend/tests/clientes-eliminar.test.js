'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { idValido, identificar, eliminarSiSinRelaciones } = require('../services/clientes-eliminar-seguro.service');

function simular({ existente = true, relacionado = false, fk = false } = {}) {
    const consultas = [];
    const trx = {
        begin: async () => { consultas.push('begin'); },
        commit: async () => { consultas.push('commit'); },
        rollback: async () => { consultas.push('rollback'); }
    };
    class Request {
        input() { return this; }
        async query(query) {
            consultas.push(query);
            if (query.includes('SELECT id_cliente FROM dbo.Clientes')) return { recordset: existente ? [{id_cliente:4}] : [] };
            if (query.includes('FROM sys.columns col')) return { recordset: [{esquema:'dbo', tabla:'Ventas', columna:'id_cliente'}] };
            if (query.includes('SELECT TOP (1) 1 AS relacionado')) return { recordset: relacionado ? [{relacionado:1}] : [] };
            if (query.includes('DELETE FROM dbo.Clientes')) {
                if (fk) { const error = new Error('FK'); error.number = 547; throw error; }
                return { rowsAffected: [1] };
            }
            throw new Error('Consulta inesperada');
        }
    }
    const sql = { Transaction: class { constructor() { return trx; } }, Request, Int: 'INT', ISOLATION_LEVEL: { SERIALIZABLE: 'SERIALIZABLE' } };
    return { sql, obtenerPool: async () => ({}), consultas };
}

test('solo acepta IDs enteros positivos', () => {
    for (const x of [0,-3,1.5,Infinity,Number.MAX_SAFE_INTEGER + 1,NaN]) assert.equal(idValido(x),false);
    assert.equal(idValido(3),true);
});
test('escapa nombres de tablas y columnas sin permitir inyección', () => {
    assert.equal(identificar('Ventas'), '[Ventas]');
    assert.equal(identificar('a]b'),'[a]]b]');
    assert.throws(()=>identificar(''));
});
test('no elimina al cliente si no existe', async () => {
    const m=simular({existente:false});
    assert.deepEqual(await eliminarSiSinRelaciones(4,m),{estado:'no_encontrado'});
    assert.ok(m.consultas.includes('rollback'));
    assert.ok(!m.consultas.includes('commit'));
});
test('bloquea clientes con ventas o registros relacionados', async () => {
    const m=simular({relacionado:true});
    assert.deepEqual(await eliminarSiSinRelaciones(4,m),{estado:'relacionado'});
    assert.ok(!m.consultas.some(q=>q.includes('DELETE FROM dbo.Clientes')));
    assert.ok(m.consultas.includes('rollback'));
});
test('borra sin relaciones y confirma transacción', async () => {
    const m=simular();
    assert.deepEqual(await eliminarSiSinRelaciones(4,m),{estado:'eliminado'});
    assert.ok(m.consultas.includes('commit'));
    assert.ok(m.consultas.some(q=>q.includes('DELETE FROM dbo.Clientes')));
});
test('convierte un bloqueo por FK tardío en conflicto y revierte', async () => {
    const m=simular({fk:true});
    assert.deepEqual(await eliminarSiSinRelaciones(4,m),{estado:'relacionado'});
    assert.ok(m.consultas.includes('rollback'));
});

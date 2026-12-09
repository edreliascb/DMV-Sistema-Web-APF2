'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { reactivarClienteSiInactivo } = require('../services/clientes-reactivar.service');
const { idClienteValido } = require('../controllers/clientes-reactivar.controller');

const proyecto = path.resolve(__dirname, '../..');

test('reactiva solo el cliente inactivo, con UPDATE parametrizado', async () => {
    const llamadas = [];
    const resultado = await reactivarClienteSiInactivo(3, async (sql, parametros) => {
        llamadas.push({ sql, parametros });
        return [{ id_cliente: 3 }];
    });
    assert.deepEqual(resultado, { estado: 'reactivado', id_cliente: 3 });
    assert.equal(llamadas.length, 1);
    assert.deepEqual(llamadas[0].parametros, [3]);
    assert.match(llamadas[0].sql, /UPDATE\s+Clientes/i);
    assert.match(llamadas[0].sql, /SET\s+estado\s*=\s*1/i);
    assert.match(llamadas[0].sql, /WHERE\s+id_cliente\s*=\s*\?\s+AND\s+estado\s*=\s*0/i);
});

test('si el cliente ya esta activo, no intenta volver a modificarlo', async () => {
    const llamadas = [];
    const resultado = await reactivarClienteSiInactivo(4, async (sql, p) => {
        llamadas.push({ sql, p });
        return llamadas.length === 1 ? [] : [{ id_cliente: 4, estado: 1 }];
    });
    assert.equal(resultado.estado, 'ya_activo');
    assert.equal(llamadas.length, 2);
});

test('detecta el cliente inexistente', async () => {
    const resultado = await reactivarClienteSiInactivo(999, async () => []);
    assert.equal(resultado.estado, 'no_encontrado');
});

test('gestiona cambios no efectuados sin inventar exito', async () => {
    let consultas = 0;
    const resultado = await reactivarClienteSiInactivo(5, async () => ++consultas === 1 ? [] : [{ id_cliente: 5, estado: 0 }]);
    assert.equal(resultado.estado, 'sin_cambio');
});

test('rechaza id invalido y evita consultas SQL', async () => {
    let invocada = false;
    await assert.rejects(reactivarClienteSiInactivo(0, async () => { invocada = true; }), TypeError);
    await assert.rejects(reactivarClienteSiInactivo(-1, async () => { invocada = true; }), TypeError);
    assert.equal(invocada, false);
});

test('identificador de la ruta requiere entero positivo seguro', () => {
    for (const id of ['1','100','99999']) assert.equal(idClienteValido(id), true);
    for (const id of ['0','-1','1.2','01','abc','1 OR 1=1','9007199254740992']) assert.equal(idClienteValido(id), false);
});

test('interfaz incluye solo Activar para inactivos y confirmacion', () => {
    const js = fs.readFileSync(path.join(proyecto, 'frontend/js/clientes-reactivar.js'), 'utf8');
    assert.match(js, /badge-inactive/);
    assert.match(js, /dmv-btn-reactivar/);
    assert.match(js, /window\.confirm/);
    assert.match(js, /method:\s*'PATCH'/);
});

test('ruta instalada de reactivación exige token y ADMINISTRADOR antes del controlador', () => {
    const src = fs.readFileSync(path.join(proyecto, 'backend/routes/clientes.routes.js'), 'utf8');
    assert.match(src, /router\.patch\(\s*['"]\/:id\/activar['"]\s*,\s*verificarToken\s*,\s*permitirRoles\(\s*['"]ADMINISTRADOR['"]\s*\)\s*,\s*require\(\s*['"]\.\.\/controllers\/clientes-reactivar\.controller['"]\s*\)\.reactivarCliente\s*\)/);
    assert.equal((src.match(/router\.patch\(\s*['"]\/:id\/activar['"]/g) || []).length, 1);
});

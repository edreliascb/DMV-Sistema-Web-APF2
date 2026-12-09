'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validarId, escapado, diagnosticar } = require('../scripts/diagnosticar-eliminacion-cliente');

test('IDs deben ser enteros positivos', () => {
  assert.equal(validarId('4'), 4);
  for (const v of ['0', '-1', '1.2', '2 OR 1=1', '', '9007199254740992']) {
    assert.throws(() => validarId(v));
  }
});
test('Escapa identificadores SQL y bloquea nombres inválidos', () => {
  assert.equal(escapado('a]b'), '[a]]b]');
  assert.throws(() => escapado(''));
  assert.throws(() => escapado('x\0'));
});
test('Diagnóstico: cliente no encontrado', async () => {
  const pool = { request: () => ({ input() { return this; }, query: async () => ({ recordset: [] }) }) };
  const r = await diagnosticar(3, { pool, sql: { Int: 'Int' } });
  assert.equal(r.encontrado, false);
  assert.deepEqual(r.dependencias, []);
});
test('Diagnóstico: muestra vínculos sin modificar datos', async () => {
  const consultas=[];
  const respuesta=[
    {recordset:[{id_cliente:4,estado:true}]},
    {recordset:[{esquema:'dbo',tabla:'Ventas',columna:'id_cliente'}, {esquema:'dbo',tabla:'Servicios',columna:'id_cliente'}]},
    {recordset:[{cantidad:2}]},
    {recordset:[{cantidad:0}]}
  ];
  let i=0;
  const pool={request:()=>({input(k,t,v){assert.equal(k,'id_cliente');assert.equal(v,4);return this;},async query(q){consultas.push(q);return respuesta[i++];}})};
  const r=await diagnosticar(4,{pool,sql:{Int:'Int'}});
  assert.equal(r.encontrado,true);
  assert.equal(r.total,2);
  assert.deepEqual(r.dependencias,[{tabla:'dbo.Ventas',columna:'id_cliente',cantidad:2}]);
  assert.ok(consultas.every(q=>/^\s*(SELECT)/i.test(q)));
});

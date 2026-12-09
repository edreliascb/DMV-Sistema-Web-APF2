'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { crearOrquestador } = require('../services/orquestador-clientes.service');

function preparar(clientes, config = {}) {
    const calls = {db:[], fd:[], ruc:[]};
    const deps = {
        ejecutarConsulta: async (sql, args) => {
            calls.db.push({sql, args});
            if (config.dbError) throw new Error('Fallo SQL');
            return clientes;
        },
        consultarDni: async dni => {calls.fd.push(dni); return {documento:dni, nombre_completo:'NOMBRE AUTORIZADO', fuente:'CODART/FD_DNI', modo:'REAL'};},
        consultarRuc: async ruc => {calls.ruc.push(ruc); throw Object.assign(new Error('RUC desactivado'),{status:409});}
    };
    return {orq:crearOrquestador(deps), calls};
}
const cliente = {id_cliente:15, numero_documento:'12345678', nombres_razon_social:'CLIENTE REGISTRADO', tipo_documento:'DNI', direccion:'', estado:true};

test('Cliente existente DNI: SQL solamente, no gasta FD', async () => {
    const {orq, calls} = preparar([cliente]);
    const res = await orq.resolver('DNI','12345678');
    assert.equal(res.cliente_ya_registrado,true);
    assert.equal(res.api_consultada,false);
    assert.equal(res.datos.nombre_completo,'CLIENTE REGISTRADO');
    assert.equal(res.datos.consumo_fd,0);
    assert.deepEqual(calls.fd,[]);
    assert.deepEqual(calls.db[0].args,['12345678']);
    assert.match(calls.db[0].sql, /numero_documento\s*=\s*\?/);
});
test('Cliente RUC existente: evita consumo de PETICIONES', async () => {
    const {orq, calls} = preparar([{...cliente, tipo_documento:'RUC',numero_documento:'20123456789',nombres_razon_social:'EMPRESA EXISTENTE'}]);
    const res=await orq.resolver('RUC','20123456789');
    assert.equal(res.datos.razon_social,'EMPRESA EXISTENTE');
    assert.deepEqual(calls.ruc,[]);
});
test('DNI nuevo: primero SQL, luego una sola consulta FD', async () => {
    const {orq, calls} = preparar([]);
    const res=await orq.resolver('DNI','12345678');
    assert.equal(calls.db.length,1);
    assert.deepEqual(calls.fd,['12345678']);
    assert.equal(res.cliente_ya_registrado,false);
    assert.equal(res.api_consultada,true);
});
test('RUC nuevo mantiene prohibición de petición básica', async () => {
    const {orq,calls}=preparar([]);
    await assert.rejects(orq.resolver('RUC','20123456789'),/RUC desactivado/);
    assert.equal(calls.ruc.length,1);
    assert.deepEqual(calls.fd,[]);
});
test('Cliente inactivo: no consulta Codart y devuelve 409', async()=>{
    const {orq,calls}=preparar([{...cliente,estado:false}]);
    await assert.rejects(orq.resolver('DNI','12345678'),e=>e.status===409 && e.codigo==='CLIENTE_INACTIVO');
    assert.deepEqual(calls.fd,[]);
});
test('Fallo de Azure SQL: NO consulta ni gasta FD',async()=>{
    const {orq,calls}=preparar([],{dbError:true});
    await assert.rejects(orq.resolver('DNI','12345678'),/Fallo SQL/);
    assert.deepEqual(calls.fd,[]);
});
test('Documento inválido no accede a SQL ni a FD',async()=>{
    const {orq,calls}=preparar([]);
    await assert.rejects(orq.resolver('DNI','1234'),e=>e.status===400);
    assert.equal(calls.db.length,0);
    assert.deepEqual(calls.fd,[]);
});
test('Tipo no válido no permite consultas de pago',async()=>{
    const {orq,calls}=preparar([]);
    await assert.rejects(orq.resolver('PASAPORTE','12345678'),e=>e.codigo==='TIPO_INVALIDO');
    assert.deepEqual(calls.fd,[]);
});
test('Cliente existente nunca llama proveedor aunque documento sea usado repetidamente', async()=>{
    const {orq,calls}=preparar([cliente]);
    await orq.resolver('DNI','12345678');
    await orq.resolver('DNI','12345678');
    assert.equal(calls.db.length,2);
    assert.equal(calls.fd.length,0);
});
test('Frontend consulta Clientes antes de FD y requiere confirmación expresa',()=>{
    const src=fs.readFileSync(path.join(__dirname,'../../frontend/js/dmv-buscar-cliente-cotizacion.js'),'utf8');
    assert.ok(src.includes('consultarLocal(dni)'));
    assert.ok(src.includes('window.confirm('));
    assert.ok(src.includes('`/datos-peru/dni/${encodeURIComponent(dni)}`'));
    assert.ok(src.includes('grupoOriginal.style.display = \'none\''));
});

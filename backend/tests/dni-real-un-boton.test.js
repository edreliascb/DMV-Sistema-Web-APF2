'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { crearOrquestador, esNombreDePrueba } = require('../services/orquestador-clientes.service');

const DNI = '12345678';
const clientePrueba = {
    id_cliente: 3, numero_documento: DNI, tipo_documento: 'DNI',
    nombres_razon_social: 'Cliente Web APF2', direccion: '', estado: true
};
function preparar(cliente = clientePrueba, modo = 'REAL') {
    const llamadas = { bd: [], fd: [] };
    const deps = {
        ejecutarConsulta: async (sql, p) => {
            llamadas.bd.push(p);
            return cliente ? [cliente] : [];
        },
        consultarDni: async documento => {
            llamadas.fd.push(documento);
            return {
                documento, modo: 'REAL', fuente: 'CODART/FD_DNI',
                nombre_completo: 'NOMBRES REALES APELLIDOS REALES',
                tipo_saldo: 'FD_CREDITS', creditos_fd_descontados: 5
            };
        },
        consultarRuc: async () => { throw Error('No usar RUC por peticiones'); },
        obtenerConfiguracion: () => ({ modo })
    };
    return { resolver: crearOrquestador(deps).resolver, llamadas };
}

test('Reconoce los nombres de demostración antiguos sin confundir nombres reales', () => {
    assert.equal(esNombreDePrueba('Cliente Web APF2'), true);
    assert.equal(esNombreDePrueba('Cliente Prueba WhatsApp'), true);
    assert.equal(esNombreDePrueba('Demo DMV Usuario'), true);
    assert.equal(esNombreDePrueba('María Prueba Salazar'), false);
    assert.equal(esNombreDePrueba('Juan Carlos Quispe'), false);
});
test('Cliente de prueba existente: lookup normal = Azure SQL y cero créditos', async () => {
    const { resolver, llamadas } = preparar();
    const r = await resolver('DNI', DNI);
    assert.equal(r.api_consultada, false);
    assert.equal(r.datos.nombre_de_prueba, true);
    assert.equal(r.datos.consumo_fd, 0);
    assert.deepEqual(llamadas.fd, []);
});
test('Botón único en Editar con ID correcto y nombre demo consulta FD una vez', async () => {
    const { resolver, llamadas } = preparar();
    const r = await resolver('DNI', DNI, { verificarNombre: true, idCliente: 3 });
    assert.deepEqual(llamadas.fd, [DNI]);
    assert.equal(r.origen, 'CODART_FD');
    assert.equal(r.api_consultada, true);
    assert.equal(r.cliente_ya_registrado, true);
    assert.equal(r.datos.nombre_completo, 'NOMBRES REALES APELLIDOS REALES');
    assert.equal(r.requiere_guardar, true);
});
test('No se consultan créditos si se edita otro cliente con DNI distinto', async () => {
    const { resolver, llamadas } = preparar();
    await assert.rejects(
        resolver('DNI', DNI, { verificarNombre: true, idCliente: 4 }),
        error => error.codigo === 'CLIENTE_ID_NO_COINCIDE'
    );
    assert.deepEqual(llamadas.fd, []);
});
test('No consume FD si el nombre existente no es de prueba', async () => {
    const { resolver, llamadas } = preparar({ ...clientePrueba, nombres_razon_social: 'JUAN CARLOS QUISPE' });
    const r = await resolver('DNI', DNI, { verificarNombre: true, idCliente: 3 });
    assert.equal(r.api_consultada, false);
    assert.deepEqual(llamadas.fd, []);
});
test('En simulación, una verificación solicitada no altera el cliente real', async () => {
    const { resolver, llamadas } = preparar(clientePrueba, 'SIMULACION');
    await assert.rejects(
        resolver('DNI', DNI, { verificarNombre: true, idCliente: 3 }),
        error => error.codigo === 'CODART_MODO_SIMULACION'
    );
    assert.deepEqual(llamadas.fd, []);
});
test('Cliente inactivo no consume créditos aunque se intente verificar', async () => {
    const { resolver, llamadas } = preparar({ ...clientePrueba, estado: 0 });
    await assert.rejects(resolver('DNI', DNI, { verificarNombre: true, idCliente: 3 }),
        error => error.codigo === 'CLIENTE_INACTIVO');
    assert.deepEqual(llamadas.fd, []);
});
test('Editar un cliente con DNI diferente nunca gasta FD', async () => {
    const { resolver, llamadas } = preparar(null);
    await assert.rejects(
        resolver('DNI', DNI, { verificarNombre: true, idCliente: 3 }),
        error => error.codigo === 'DNI_NO_CORRESPONDE_AL_CLIENTE'
    );
    assert.deepEqual(llamadas.fd, []);
});
test('Cliente nuevo usa consulta FD solo al activar la consulta con clic', async () => {
    const { resolver, llamadas } = preparar(null);
    const r = await resolver('DNI', DNI);
    assert.equal(r.api_consultada, true);
    assert.deepEqual(llamadas.fd, [DNI]);
});
test('Una respuesta inconsistente del proveedor no sustituye al cliente', async () => {
    const { resolver } = crearOrquestador({
        ejecutarConsulta: async () => [clientePrueba],
        consultarDni: async () => ({ modo: 'REAL', documento: '87654321', nombre_completo: 'OTRA PERSONA' }),
        obtenerConfiguracion: () => ({ modo: 'REAL' })
    });
    await assert.rejects(resolver('DNI', DNI, { verificarNombre: true, idCliente: 3 }),
        e => e.codigo === 'FD_RESPUESTA_NO_VALIDA');
});

function montarUI(api) {
    const elementos = new Map();
    const observadores = [];
    class Elemento {
        constructor(id='') {
            this.id = id; this.value = ''; this.textContent = ''; this.disabled = false;
            this.listeners = {}; this.children = []; this.style = {};
            const clases = new Set();
            this.classList = { add: k => clases.add(k), remove: k => clases.delete(k), contains: k => clases.has(k) };
        }
        addEventListener(k, fn) { (this.listeners[k] ??= []).push(fn); }
        appendChild(elemento) {this.children.push(elemento); if(elemento.id) elementos.set(elemento.id, elemento);}
        async enviar(k) { for(const fn of this.listeners[k] ?? []) await fn({}); }
    }
    const parent = new Elemento('parent');
    for (const key of ['tipoDocumentoCliente', 'numeroDocumentoCliente', 'nombreCliente',
        'direccionCliente', 'clienteId', 'clienteModal']) elementos.set(key, new Elemento(key));
    elementos.get('numeroDocumentoCliente').parentElement = parent;
    elementos.get('tipoDocumentoCliente').value = 'DNI';
    elementos.get('clienteModal').classList.add('hidden');
    const document = { getElementById: key => elementos.get(key) || null,
        createElement: () => new Elemento() };
    class MutationObserver {constructor(fn) {observadores.push(fn);} observe() {}}
    const script = fs.readFileSync(path.join(__dirname, '../../frontend/js/datos-peru.js'),'utf8');
    vm.runInNewContext(script, {document, MutationObserver, apiFetch: api, console});
    return {
        e: k => elementos.get(k),
        abrir: (id, dni, nombre) => {
            elementos.get('clienteId').value = String(id);
            elementos.get('numeroDocumentoCliente').value = dni;
            elementos.get('nombreCliente').value = nombre;
            elementos.get('clienteModal').classList.remove('hidden');
            observadores.forEach(fn => fn());
        },
        boton: elementos.get('btnConsultarDocumentoCliente'),
        estado: elementos.get('btnConsultarDocumentoClienteEstado')
    };
}
test('En edición de cliente demo hay un SOLO botón que llama a la ruta FD existente', async () => {
    const urls = [];
    const ui = montarUI(async url => {
        urls.push(url);
        return { success: true, origen: 'CODART_FD', api_consultada: true,
            cliente_ya_registrado: true,
            datos: { documento: DNI, nombre_completo: 'NOMBRES APELLIDOS', modo: 'REAL',
                creditos_fd_descontados: 5, tipo_saldo: 'FD_CREDITS' } };
    });
    ui.abrir(3, DNI, 'Cliente Web APF2');
    assert.match(ui.boton.textContent, /5 créditos FD/);
    await ui.boton.enviar('click');
    assert.deepEqual(urls, [`/datos-peru/dni/${DNI}?verificar_nombre=1&cliente_id=3`]);
    assert.equal(ui.e('nombreCliente').value, 'NOMBRES APELLIDOS');
    assert.match(ui.estado.textContent, /Codart/);
    assert.equal(ui.boton.disabled, true); // prevenir segundo clic de cobro hasta guardar
});
test('Editar persona con nombre normal no solicita actualización FD pagada', async () => {
    const urls=[];
    const ui=montarUI(async url => {urls.push(url); return {
        success:true, origen:'AZURE_SQL',api_consultada:false,
        datos:{documento:DNI,nombre_completo:'Juan Pérez',modo:'BASE_LOCAL', fuente:'AZURE_SQL'}
    };});
    ui.abrir(3,DNI,'Juan Pérez');
    assert.match(ui.boton.textContent,/0 créditos FD/);
    await ui.boton.enviar('click');
    assert.deepEqual(urls,[`/datos-peru/dni/${DNI}`]);
    assert.equal(ui.e('nombreCliente').value,'Juan Pérez');
});

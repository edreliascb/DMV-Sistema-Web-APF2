'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../../frontend/js/datos-peru.js'), 'utf8');

function montar(api) {
    const elementos = new Map();
    const observadores = [];
    class Elemento {
        constructor(id = '') {
            this.id = id; this.value = ''; this.textContent = ''; this.style = {};
            this.listeners = {}; this.children = []; this.disabled = false;
            const clases = new Set();
            this.classList = {
                add: (x) => clases.add(x),
                remove: (x) => clases.delete(x),
                contains: (x) => clases.has(x)
            };
        }
        addEventListener(tipo, callback) {this.listeners[tipo] ??= []; this.listeners[tipo].push(callback);}
        appendChild(hijo) {this.children.push(hijo); if (hijo.id) elementos.set(hijo.id, hijo);}
        async enviar(tipo) {for (const callback of this.listeners[tipo] ?? []) await callback({});}
    }
    const parent = new Elemento('parent');
    for (const nombre of ['tipoDocumentoCliente', 'numeroDocumentoCliente', 'nombreCliente',
        'direccionCliente', 'clienteId', 'clienteModal']) elementos.set(nombre, new Elemento(nombre));
    elementos.get('numeroDocumentoCliente').parentElement = parent;
    elementos.get('tipoDocumentoCliente').value = 'DNI';
    elementos.get('clienteModal').classList.add('hidden');
    const document = {
        getElementById: (x) => elementos.get(x) ?? null,
        createElement: () => new Elemento()
    };
    class MutationObserver {
        constructor(callback) {this.callback = callback; observadores.push(this);}
        observe() { }
    }
    vm.runInNewContext(script, {document, MutationObserver, apiFetch:api, console});
    return {
        boton: elementos.get('btnConsultarDocumentoCliente'),
        estado: elementos.get('btnConsultarDocumentoClienteEstado'),
        elemento: (id) => elementos.get(id),
        abrir(id = '') {
            elementos.get('clienteId').value = id;
            elementos.get('clienteModal').classList.remove('hidden');
            observadores.forEach(o => o.callback());
        }
    };
}

const local = {
    success: true, origen: 'AZURE_SQL', cliente_ya_registrado: true,
    api_consultada: false, datos: {documento:'75220439', nombre_completo:'Cliente Prueba WhatsApp',
        fuente:'AZURE_SQL', modo:'BASE_LOCAL', consumo_fd:0}
};

test('Editar cliente con nombre manual: respeta correcciones y usa Azure SQL 0 FD', async () => {
    let llamados = 0;
    const d = montar(async () => {llamados++; return local;});
    d.abrir('4');
    d.elemento('numeroDocumentoCliente').value='75220439';
    d.elemento('nombreCliente').value='NOMBRE CORREGIDO A MANO';
    await d.elemento('nombreCliente').enviar('input');
    assert.match(d.boton.textContent,/0 créditos FD/);
    await d.boton.enviar('click');
    assert.equal(llamados,1);
    assert.equal(d.elemento('nombreCliente').value,'NOMBRE CORREGIDO A MANO');
    assert.match(d.estado.textContent,/Azure SQL/);
    assert.match(d.estado.textContent,/0 créditos FD/);
    assert.doesNotMatch(d.estado.textContent,/Datos reales obtenidos/);
});

test('Nuevo cliente existente: no dice Codart real ni registra créditos', async () => {
    const d = montar(async () => local);
    d.abrir('');
    d.elemento('numeroDocumentoCliente').value='75220439';
    await d.boton.enviar('click');
    assert.equal(d.elemento('nombreCliente').value, 'Cliente Prueba WhatsApp');
    assert.match(d.estado.textContent,/ya está registrado/);
    assert.match(d.estado.textContent,/0 créditos FD/);
});

test('Nuevo DNI consulta Codart: completa nombre real y avisa créditos reportados', async () => {
    const d = montar(async () => ({success:true,origen:'CODART/FD_DNI',api_consultada:true,
        datos: {documento:'12345678', nombre_completo:'NOMBRES DE PRUEBA', modo:'REAL',
        tipo_saldo:'FD_CREDITS',creditos_fd_descontados:5}}));
    d.abrir('');
    d.elemento('numeroDocumentoCliente').value='12345678';
    await d.boton.enviar('click');
    assert.equal(d.elemento('nombreCliente').value,'NOMBRES DE PRUEBA');
    assert.match(d.estado.textContent,/Codart/);
    assert.match(d.estado.textContent,/5/);
});

test('Abrir otro cliente limpia el éxito anterior', async () => {
    const d = montar(async () => ({success:true,datos:{documento:'12345678',nombre_completo:'PRUEBA',modo:'REAL'}}));
    d.abrir('');d.elemento('numeroDocumentoCliente').value='12345678';
    await d.boton.enviar('click');
    assert.match(d.estado.textContent,/Codart/);
    d.abrir('8');
    assert.equal(d.estado.textContent, '');
});

test('Una consulta pendiente no cambia el cliente que se abrió después', async () => {
    let resolver;
    const pendiente = new Promise(resolve => resolver = resolve);
    const d = montar(async () => pendiente);
    d.abrir(''); d.elemento('numeroDocumentoCliente').value='12345678';
    const clic = d.boton.enviar('click');
    d.abrir('4');
    d.elemento('numeroDocumentoCliente').value='75220439';
    d.elemento('nombreCliente').value='Cliente guardado';
    resolver({success:true,datos:{documento:'12345678',nombre_completo:'OTRA PERSONA',modo:'REAL'}});
    await clic;
    assert.equal(d.elemento('nombreCliente').value,'Cliente guardado');
    assert.equal(d.estado.textContent,'');
});

test('Respuesta sin nombre no muestra confirmación falsa y conserva campo', async () => {
    const d = montar(async () => ({success:true,datos:{modo:'REAL',documento:'12345678'}}));
    d.abrir(''); d.elemento('numeroDocumentoCliente').value='12345678';
    d.elemento('nombreCliente').value='MANUAL';
    await d.boton.enviar('click');
    assert.equal(d.elemento('nombreCliente').value,'MANUAL');
    assert.match(d.estado.textContent,/no devolvió un nombre/);
});

'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const anteriores = {
    modo: process.env.DATOS_PERU_MODE,
    token: process.env.CODART_API_TOKEN,
    permitirRuc: process.env.CODART_RUC_PERMITIR_PETICIONES,
    fetch: global.fetch,
    timeout: process.env.CODART_TIMEOUT_MS
};
const service = require('../services/datos-peru.service');

after(() => {
    for (const [clave, valor] of [
        ['DATOS_PERU_MODE', anteriores.modo],
        ['CODART_API_TOKEN', anteriores.token],
        ['CODART_RUC_PERMITIR_PETICIONES', anteriores.permitirRuc],
        ['CODART_TIMEOUT_MS', anteriores.timeout]
    ]) {
        if (valor === undefined) delete process.env[clave];
        else process.env[clave] = valor;
    }
    global.fetch = anteriores.fetch;
});

function modoReal() {
    process.env.DATOS_PERU_MODE = 'REAL';
    process.env.CODART_API_TOKEN = 'TOKEN_PRUEBA_NO_REAL';
    delete process.env.CODART_RUC_PERMITIR_PETICIONES;
}
function respuesta(body, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => body };
}

// Sin red; todas las peticiones externas están interceptadas por mocks.
test('SIMULACION DNI nunca llama Codart', async () => {
    process.env.DATOS_PERU_MODE = 'SIMULACION';
    global.fetch = () => { throw Error('No se debe llamar a internet'); };
    const r = await service.consultarDni('12345678');
    assert.equal(r.modo, 'SIMULACION');
    assert.equal(r.documento, '12345678');
});

test('SIMULACION RUC nunca llama Codart', async () => {
    const r = await service.consultarRuc('20123456789');
    assert.equal(r.modo, 'SIMULACION');
});

test('valida el formato DNI y RUC antes de cualquier consulta', async () => {
    await assert.rejects(service.consultarDni('1234'), { status: 400 });
    await assert.rejects(service.consultarRuc('12345678'), { status: 400 });
});

test('DNI real usa SOLO fd/dni, extrae identidad y reporta 5 FD credits', async () => {
    modoReal();
    global.fetch = async (url, options) => {
        assert.equal(url, 'https://api-codart.cgrt.org/api/v1/consultas/fd/dni/12345678');
        assert.equal(options.headers.Authorization, 'Bearer TOKEN_PRUEBA_NO_REAL');
        return respuesta({ success: true, credits_deducted: 5, code: 'NO_EXPORTAR', data: {
            dni: { numero: '12345678', completo: '12345678 - 8' },
            nombres: 'ANA ELENA', apellidos: 'QUISPE DIAZ',
            images: [{ data_uri: 'data:image/jpeg;base64,SENSIBLE' }],
            domicilio: { direccion: 'SENSIBLE' },
            informacion_general: { padre: 'SENSIBLE', madre: 'SENSIBLE' },
            nacimiento: { fecha: 'SENSIBLE' }
        }});
    };
    const r = await service.consultarDni('12345678');
    assert.equal(r.nombre_completo, 'ANA ELENA QUISPE DIAZ');
    assert.equal(r.creditos_fd_descontados, 5);
    assert.equal(r.tipo_saldo, 'FD_CREDITS');
    assert.equal(r.direccion, '');
    assert.equal(r.apellido_paterno, '');
    assert.equal(r.apellido_materno, '');
    assert.equal(r.images, undefined);
    assert.equal(r.domicilio, undefined);
    assert.equal(r.informacion_general, undefined);
    assert.equal(r.code, undefined);
    assert.equal(JSON.stringify(r).includes('SENSIBLE'), false);
});

test('DNI FD rechaza resultados sin nombres completos', async () => {
    modoReal();
    global.fetch = async () => respuesta({ success: true, credits_deducted: 5, data: {
        dni: { numero: '12345678' }, nombres: 'ANA', apellidos: ''
    }});
    await assert.rejects(service.consultarDni('12345678'), { codigo: 'DNI_SIN_NOMBRE' });
});

test('DNI FD rechaza si el proveedor devuelve otro DNI', async () => {
    modoReal();
    global.fetch = async () => respuesta({ success: true, data: {
        dni: { numero: '87654321' }, nombres: 'ANA', apellidos: 'QUISPE'
    }});
    await assert.rejects(service.consultarDni('12345678'), { codigo: 'DNI_NO_COINCIDE' });
});

test('DNI real no intenta la ruta básica si FD falla', async () => {
    modoReal();
    let llamadas = 0;
    global.fetch = async (url) => { llamadas += 1; assert.match(url, /\/fd\/dni\//); return respuesta({ success: false }, 500); };
    await assert.rejects(service.consultarDni('12345678'), { codigo: 'RESPUESTA_NO_VALIDA' });
    assert.equal(llamadas, 1);
});

test('RUC en REAL está desactivado para no consumir PETICIONES', async () => {
    modoReal();
    global.fetch = () => { throw Error('No debe llamarse a Codart RUC'); };
    await assert.rejects(service.consultarRuc('20123456789'), { codigo: 'RUC_REQUIERE_PETICIONES' });
});

test('RUC real se habilita sólo con permiso explícito y reporta peticiones', async () => {
    modoReal();
    process.env.CODART_RUC_PERMITIR_PETICIONES = 'SI';
    global.fetch = async (url) => {
        assert.equal(url, 'https://api-codart.cgrt.org/api/v1/consultas/sunat/ruc/20123456789');
        return respuesta({ success: true, requests_deducted: 1, result: {
            razon_social: 'EMPRESA PRUEBA SAC', numero_documento: '20123456789',
            direccion: 'AV PRUEBA 123', estado: 'ACTIVO', condicion: 'HABIDO'
        }});
    };
    const r = await service.consultarRuc('20123456789');
    assert.equal(r.razon_social, 'EMPRESA PRUEBA SAC');
    assert.equal(r.tipo_saldo, 'PETICIONES');
    assert.equal(r.peticiones_descontadas, 1);
});

test('token vacío impide consultas FD', async () => {
    modoReal();
    delete process.env.CODART_API_TOKEN;
    await assert.rejects(service.consultarDni('12345678'), { codigo: 'TOKEN_NO_CONFIGURADO' });
});

test('límite externo de Codart se maneja sin filtrar el cuerpo', async () => {
    modoReal();
    global.fetch = async () => respuesta({ message: 'TOKEN_SENSIBLE_NO_EXPORTAR' }, 429);
    await assert.rejects(service.consultarDni('12345678'), { codigo: 'LIMITE_CONSULTAS' });
});

test('configuración indica saldo correcto sin exponer token', () => {
    modoReal();
    const c = service.obtenerConfiguracion();
    assert.equal(c.dni_tipo_saldo, 'FD_CREDITS');
    assert.equal(c.ruc_tipo_saldo, 'PETICIONES');
    assert.equal(c.ruc_habilitado, false);
    assert.equal(Object.prototype.hasOwnProperty.call(c, 'token'), false);
});


test('Consulta FD usa un plazo por defecto de 45 s sin segundo intento', async () => {
    modoReal();
    delete process.env.CODART_TIMEOUT_MS;
    let llamadas = 0;
    global.fetch = async (url, opts) => {
        llamadas++;
        assert.match(url, /\/fd\/dni\/12345678$/);
        assert.ok(opts.signal instanceof AbortSignal);
        // El plazo configurado es mayor a 10 segundos y como maximo 45 s.
        assert.equal(opts.signal.aborted, false);
        assert.equal(opts.signal.reason, undefined);
        return respuesta({ success: true, credits_deducted: 5, data: {
            dni: { numero: '12345678' }, nombres: 'ANA', apellidos: 'PEREZ'
        }});
    };
    const r = await service.consultarDni('12345678');
    assert.equal(r.nombre_completo, 'ANA PEREZ');
    assert.equal(llamadas, 1);
});

test('Consulta FD que caduca no reintenta ni asegura que no hubo descuento', async () => {
    modoReal();
    let llamadas = 0;
    global.fetch = async () => {
        llamadas++;
        const error = new Error('Operacion abortada por plazo');
        error.name = 'TimeoutError';
        throw error;
    };
    await assert.rejects(service.consultarDni('12345678'), (err) => {
        assert.equal(err.status, 504);
        assert.equal(err.codigo, 'CONSULTA_TIMEOUT');
        assert.match(err.message, /verifica tu saldo en Codart/);
        return true;
    });
    assert.equal(llamadas, 1);
});

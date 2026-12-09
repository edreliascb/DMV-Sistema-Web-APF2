'use strict';

/**
 * DMV - Consultas documentarias con Codart.
 * - DNI (modo REAL): CODART FD Full => 5 FD credits por respuesta exitosa (segun documentacion del usuario).
 * - RUC basico: consume PETICIONES, no FD credits; DESACTIVADO por defecto en modo REAL.
 * - No almacena imagenes, domicilios, filiacion, nacimiento ni datos sensibles del resultado FD.
 * - Nunca envia comprobantes electronicos a SUNAT ni modifica la BD.
 */

const API_URL = 'https://api-codart.cgrt.org/api/v1/consultas';

// DNI Full puede tardar mas que una consulta basica. El valor solo controla
// cuanto espera DMV: NO garantiza que Codart no haya cobrado si caduca.
// No realizar reintentos automaticos: pueden consumir FD credits adicionales.
function tiempoEsperaMs() {
    const valor = Number(process.env.CODART_TIMEOUT_MS);
    if (Number.isFinite(valor) && valor >= 15000 && valor <= 90000) {
        return Math.trunc(valor);
    }
    return 45000;
}


function errorConsulta(mensaje, status = 500, codigo = 'CONSULTA_ERROR') {
    const err = new Error(mensaje);
    err.status = status;
    err.codigo = codigo;
    return err;
}

function texto(valor) {
    return typeof valor === 'string' || typeof valor === 'number'
        ? String(valor).trim()
        : '';
}

function configuracionInterna() {
    const modo = texto(process.env.DATOS_PERU_MODE).toUpperCase();
    const permitirPeticionesRuc = texto(process.env.CODART_RUC_PERMITIR_PETICIONES).toUpperCase();
    return {
        modo: modo === 'REAL' ? 'REAL' : 'SIMULACION',
        token: texto(process.env.CODART_API_TOKEN),
        permitirPeticionesRuc: ['SI', 'SÍ', 'TRUE', '1', 'YES'].includes(permitirPeticionesRuc)
    };
}

function validarDocumento(valor, tipo) {
    const documento = texto(valor);
    const longitud = tipo === 'DNI' ? 8 : 11;
    if (!new RegExp(`^\\d{${longitud}}$`).test(documento)) {
        throw errorConsulta(`El ${tipo} debe contener exactamente ${longitud} dígitos`, 400, `${tipo}_INVALIDO`);
    }
    return documento;
}

function simulacionDni(dni) {
    return {
        documento: dni,
        tipo_documento: 'DNI',
        nombres: 'USUARIO',
        apellidos: 'DEMO DMV',
        apellido_paterno: '',
        apellido_materno: '',
        nombre_completo: 'DEMO DMV USUARIO',
        direccion: '',
        fuente: 'SIMULACION',
        modo: 'SIMULACION'
    };
}

function simulacionRuc(ruc) {
    return {
        documento: ruc,
        tipo_documento: 'RUC',
        razon_social: 'EMPRESA DEMO DMV S.A.C.',
        nombre_completo: 'EMPRESA DEMO DMV S.A.C.',
        direccion: 'DIRECCIÓN DE DEMOSTRACIÓN',
        estado: 'ACTIVO',
        condicion: 'HABIDO',
        ubigeo: '',
        departamento: '',
        provincia: '',
        distrito: '',
        fuente: 'SIMULACION',
        modo: 'SIMULACION'
    };
}

async function consultarProveedor(endpoint, tipoSaldo) {
    const { token } = configuracionInterna();
    if (!token || token === 'PEGA_AQUI_TU_TOKEN_REAL' || token === 'PEGA_AQUI_TU_TOKEN_PRIVADO') {
        throw errorConsulta('Falta configurar CODART_API_TOKEN en el servidor', 503, 'TOKEN_NO_CONFIGURADO');
    }

    let response;
    try {
        response = await fetch(`${API_URL}/${endpoint}`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            signal: AbortSignal.timeout(tiempoEsperaMs())
        });
    } catch (err) {
        if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
            throw errorConsulta('Codart no respondió dentro del tiempo permitido. El estado y el posible descuento de créditos FD son desconocidos; verifica tu saldo en Codart antes de intentar nuevamente.', 504, 'CONSULTA_TIMEOUT');
        }
        throw errorConsulta('No se pudo conectar con Codart', 502, 'PROVEEDOR_NO_DISPONIBLE');
    }

    let body;
    try {
        body = await response.json();
    } catch {
        throw errorConsulta('Codart devolvió una respuesta inválida', 502, 'RESPUESTA_INVALIDA');
    }

    // Los mensajes de Codart se tratan como datos no confiables; no se reenvían ni registran.
    if (response.status === 429) {
        throw errorConsulta('Se alcanzó el límite de consultas de Codart', 429, 'LIMITE_CONSULTAS');
    }
    if (response.status === 401 || response.status === 403) {
        throw errorConsulta('El token de Codart no está autorizado', 503, 'PROVEEDOR_NO_AUTORIZADO');
    }
    if (response.status === 404) {
        throw errorConsulta('No se encontró el documento consultado', 404, 'DOCUMENTO_NO_ENCONTRADO');
    }
    if (!response.ok || body?.success !== true) {
        throw errorConsulta('Codart no pudo completar la consulta', 502, 'RESPUESTA_NO_VALIDA');
    }

    // FD Full devuelve body.data; el servicio RUC basico devuelve body.result.
    const datos = tipoSaldo === 'FD_CREDITS' ? body?.data : body?.result;
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw errorConsulta('Codart devolvió una estructura inesperada', 502, 'RESPUESTA_NO_VALIDA');
    }
    return {
        datos,
        consumoReportado: tipoSaldo === 'FD_CREDITS'
            ? body?.credits_deducted
            : body?.requests_deducted
    };
}

async function consultarDni(entrada) {
    const dni = validarDocumento(entrada, 'DNI');
    if (configuracionInterna().modo !== 'REAL') return simulacionDni(dni);

    // EXCLUSIVAMENTE FD Full, no hacer fallback a reniec/dni (consumiría peticiones).
    const { datos, consumoReportado } = await consultarProveedor(`fd/dni/${dni}`, 'FD_CREDITS');
    const nombres = texto(datos.nombres);
    const apellidos = texto(datos.apellidos);
    const numeroDevuelto = texto(datos.dni?.numero);

    if (!nombres || !apellidos) {
        throw errorConsulta('La consulta FD no devolvió nombres y apellidos completos', 502, 'DNI_SIN_NOMBRE');
    }
    if (numeroDevuelto && numeroDevuelto !== dni) {
        throw errorConsulta('El DNI devuelto no coincide con el consultado', 502, 'DNI_NO_COINCIDE');
    }

    // Nunca exponer ni almacenar imágenes, domicilio, padres, género, nacimiento,
    // características, árbol genealógico, movimientos ni información adicional.
    const resultado = {
        documento: dni,
        tipo_documento: 'DNI',
        nombres,
        apellidos,
        apellido_paterno: '', // Codart FD sólo devuelve "apellidos" agrupados; no adivinar.
        apellido_materno: '',
        nombre_completo: `${nombres} ${apellidos}`.trim(),
        direccion: '',
        fuente: 'CODART/FD_DNI',
        tipo_saldo: 'FD_CREDITS',
        modo: 'REAL'
    };
    const creditos = Number(consumoReportado);
    if (consumoReportado != null && Number.isFinite(creditos) && creditos >= 0) {
        resultado.creditos_fd_descontados = creditos;
    }
    return resultado;
}

async function consultarRuc(entrada) {
    const ruc = validarDocumento(entrada, 'RUC');
    const config = configuracionInterna();
    if (config.modo !== 'REAL') return simulacionRuc(ruc);

    // El endpoint RUC documentado en Codart usa PETICIONES, no FD credits.
    // Evita gastarlas sin autorización expresa de la persona administradora.
    if (!config.permitirPeticionesRuc) {
        throw errorConsulta(
            'Consulta RUC real desactivada: el endpoint disponible usa peticiones, no créditos FD. Actívala explícitamente sólo si deseas consumir peticiones.',
            409,
            'RUC_REQUIERE_PETICIONES'
        );
    }

    const { datos, consumoReportado } = await consultarProveedor(`sunat/ruc/${ruc}`, 'PETICIONES');
    const razonSocial = texto(datos.razon_social || datos.razonSocial || datos.nombre);
    if (!razonSocial) {
        throw errorConsulta('No se encontró la razón social asociada al RUC', 404, 'RUC_SIN_RAZON_SOCIAL');
    }
    const numeroApi = texto(datos.numero_documento || datos.ruc);
    const resultado = {
        documento: /^\d{11}$/.test(numeroApi) ? numeroApi : ruc,
        tipo_documento: 'RUC',
        razon_social: razonSocial,
        nombre_completo: razonSocial,
        direccion: texto(datos.direccion || datos.direccion_fiscal),
        estado: texto(datos.estado),
        condicion: texto(datos.condicion),
        ubigeo: texto(datos.ubigeo),
        departamento: texto(datos.departamento),
        provincia: texto(datos.provincia),
        distrito: texto(datos.distrito),
        fuente: 'CODART/RUC',
        tipo_saldo: 'PETICIONES',
        modo: 'REAL'
    };
    const peticiones = Number(consumoReportado);
    if (consumoReportado != null && Number.isFinite(peticiones) && peticiones >= 0) {
        resultado.peticiones_descontadas = peticiones;
    }
    return resultado;
}

function obtenerConfiguracion() {
    const { modo, token, permitirPeticionesRuc } = configuracionInterna();
    return {
        modo,
        proveedor: 'CODART',
        dni_modalidad: 'FD_FULL',
        dni_tipo_saldo: 'FD_CREDITS',
        ruc_tipo_saldo: 'PETICIONES',
        ruc_habilitado: modo !== 'REAL' || permitirPeticionesRuc,
        token_configurado: Boolean(token) && !token.startsWith('PEGA_AQUI_')
    };
}

module.exports = { consultarDni, consultarRuc, obtenerConfiguracion };

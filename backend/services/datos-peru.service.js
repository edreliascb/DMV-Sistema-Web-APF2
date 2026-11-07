/* =========================================================
   DMV SUMINISTROS E INGENIERÍA
   SERVICIO DE CONSULTA RUC / DNI - APF3
   ========================================================= */

const BASE_URL =
    String(
        process.env.DATOS_PERU_BASE_URL ||
        'https://api.decolecta.com'
    ).replace(/\/$/, '');

const MODO =
    String(
        process.env.DATOS_PERU_MODE ||
        'SIMULACION'
    ).trim().toUpperCase();

const TOKEN =
    String(
        process.env.DECOLECTA_TOKEN || ''
    ).trim();


function normalizarTexto(valor) {

    if (
        valor === null ||
        valor === undefined
    ) {
        return '';
    }

    return String(valor).trim();
}


function crearError(
    mensaje,
    status = 500,
    codigo = 'DATOS_PERU_ERROR'
) {

    const error =
        new Error(mensaje);

    error.status = status;
    error.codigo = codigo;

    return error;
}


function validarDni(dni) {

    return /^\d{8}$/.test(
        String(dni || '').trim()
    );
}


function validarRuc(ruc) {

    return /^\d{11}$/.test(
        String(ruc || '').trim()
    );
}


function simulacionDni(dni) {

    return {
        documento: dni,
        tipo_documento: 'DNI',
        nombres: 'USUARIO',
        apellido_paterno: 'DEMO',
        apellido_materno: 'DMV',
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


async function consultarApi(endpoint) {

    if (!TOKEN) {

        throw crearError(
            'La consulta real está habilitada, pero falta configurar DECOLECTA_TOKEN en el archivo .env',
            503,
            'TOKEN_NO_CONFIGURADO'
        );
    }


    let response;

    try {

        response =
            await fetch(
                `${BASE_URL}${endpoint}`,
                {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        Authorization:
                            `Bearer ${TOKEN}`
                    },
                    signal:
                        AbortSignal.timeout(10000)
                }
            );

    } catch (error) {

        if (
            error?.name === 'TimeoutError' ||
            error?.name === 'AbortError'
        ) {

            throw crearError(
                'La consulta externa excedió el tiempo de espera',
                504,
                'TIMEOUT'
            );
        }


        throw crearError(
            'No fue posible conectar con el servicio de consulta de datos',
            502,
            'SERVICIO_NO_DISPONIBLE'
        );
    }


    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }


    if (!response.ok) {

        const mensaje =
            data?.message ||
            data?.mensaje ||
            data?.error ||
            'El proveedor externo rechazó la consulta';

        throw crearError(
            normalizarTexto(mensaje),
            response.status === 404 ? 404 : 502,
            'PROVEEDOR_RECHAZO'
        );
    }


    return data;
}


async function consultarDni(dni) {

    const numero =
        String(dni || '').trim();


    if (!validarDni(numero)) {

        throw crearError(
            'El DNI debe contener exactamente 8 dígitos',
            400,
            'DNI_INVALIDO'
        );
    }


    if (MODO !== 'REAL') {
        return simulacionDni(numero);
    }


    const data =
        await consultarApi(
            `/v1/reniec/dni?numero=${encodeURIComponent(numero)}`
        );


    const nombres =
        normalizarTexto(
            data.first_name ||
            data.nombres ||
            data.nombre
        );

    const apellidoPaterno =
        normalizarTexto(
            data.first_last_name ||
            data.apellido_paterno ||
            data.apellidoPaterno
        );

    const apellidoMaterno =
        normalizarTexto(
            data.second_last_name ||
            data.apellido_materno ||
            data.apellidoMaterno
        );

    const nombreCompleto =
        normalizarTexto(
            data.full_name ||
            data.nombre_completo
        ) ||
        [
            apellidoPaterno,
            apellidoMaterno,
            nombres
        ]
            .filter(Boolean)
            .join(' ');


    if (!nombreCompleto) {

        throw crearError(
            'El servicio no devolvió datos para el DNI consultado',
            404,
            'DNI_NO_ENCONTRADO'
        );
    }


    return {
        documento:
            normalizarTexto(
                data.document_number
            ) || numero,
        tipo_documento: 'DNI',
        nombres,
        apellido_paterno:
            apellidoPaterno,
        apellido_materno:
            apellidoMaterno,
        nombre_completo:
            nombreCompleto,
        direccion: '',
        fuente: 'DECOLECTA/RENIEC',
        modo: 'REAL'
    };
}


async function consultarRuc(ruc) {

    const numero =
        String(ruc || '').trim();


    if (!validarRuc(numero)) {

        throw crearError(
            'El RUC debe contener exactamente 11 dígitos',
            400,
            'RUC_INVALIDO'
        );
    }


    if (MODO !== 'REAL') {
        return simulacionRuc(numero);
    }


    const data =
        await consultarApi(
            `/v1/sunat/ruc?numero=${encodeURIComponent(numero)}`
        );


    const razonSocial =
        normalizarTexto(
            data.razon_social ||
            data.razonSocial ||
            data.nombre ||
            data.name
        );


    if (!razonSocial) {

        throw crearError(
            'El servicio no devolvió datos para el RUC consultado',
            404,
            'RUC_NO_ENCONTRADO'
        );
    }


    return {
        documento:
            normalizarTexto(
                data.numero_documento ||
                data.ruc
            ) || numero,
        tipo_documento: 'RUC',
        razon_social:
            razonSocial,
        nombre_completo:
            razonSocial,
        direccion:
            normalizarTexto(
                data.direccion ||
                data.direccion_fiscal ||
                data.address
            ),
        estado:
            normalizarTexto(
                data.estado ||
                data.estado_contribuyente
            ),
        condicion:
            normalizarTexto(
                data.condicion ||
                data.condicion_domicilio
            ),
        ubigeo:
            normalizarTexto(
                data.ubigeo
            ),
        departamento:
            normalizarTexto(
                data.departamento
            ),
        provincia:
            normalizarTexto(
                data.provincia
            ),
        distrito:
            normalizarTexto(
                data.distrito
            ),
        fuente: 'DECOLECTA/SUNAT',
        modo: 'REAL'
    };
}


function obtenerConfiguracion() {

    return {
        modo:
            MODO === 'REAL'
                ? 'REAL'
                : 'SIMULACION',
        proveedor: 'DECOLECTA',
        token_configurado:
            Boolean(TOKEN),
        base_url:
            BASE_URL
    };
}


module.exports = {
    consultarDni,
    consultarRuc,
    obtenerConfiguracion
};

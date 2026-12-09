'use strict';
/**
 * DMV PASO 10 - Una consulta DNI, inteligente y sin duplicaciones.
 * - Por defecto: registro existente => Azure SQL, 0 créditos.
 * - Solo en EDITAR, clic en el botón actual, con id correcto y nombre claramente de prueba:
 *   permite verificar DNI Full con Codart (5 créditos FD).
 * - No actualiza BD automáticamente; el usuario verifica el resultado y guarda el cliente.
 * - Sin reintentos, sin consultas FD al listar clientes o cotizaciones.
 */

const errorConCodigo = (message, status, codigo) =>
    Object.assign(new Error(message), { status, codigo });

function esNombreDePrueba(valor) {
    const nombre = String(valor || '').normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim().toUpperCase();
    if (!nombre) return true;
    return [
        /^CLIENTE PRUEBA(?:\b|$)/,
        /^CLIENTE WEB(?:\b|$)/,
        /^CLIENTE (?:DE )?DEMO(?:\b|$)/,
        /^DEMO(?:\b|$)/,
        /^USUARIO (?:DE )?PRUEBA(?:\b|$)/,
        /^USUARIO DEMO(?:\b|$)/,
        /^NOMBRE (?:EJEMPLO|DE PRUEBA)(?:\b|$)/,
        /^PERSONA (?:DE )?PRUEBA(?:\b|$)/
    ].some(exp => exp.test(nombre));
}

function crearOrquestador(deps = {
    ejecutarConsulta: (...args) => require('../config/db').ejecutarConsulta(...args),
    consultarDni: (...args) => require('./datos-peru.service').consultarDni(...args),
    consultarRuc: (...args) => require('./datos-peru.service').consultarRuc(...args),
    obtenerConfiguracion: () => require('./datos-peru.service').obtenerConfiguracion()
}) {
    async function resolver(tipoEntrada, documentoEntrada, opciones = {}) {
        const tipo = String(tipoEntrada || '').trim().toUpperCase();
        const documento = String(documentoEntrada || '').trim();
        if (!['DNI', 'RUC'].includes(tipo)) {
            throw errorConCodigo('Tipo de documento inválido.', 400, 'TIPO_INVALIDO');
        }
        const longitud = tipo === 'DNI' ? 8 : 11;
        if (!new RegExp(`^\\d{${longitud}}$`).test(documento)) {
            throw errorConCodigo(`${tipo} debe tener ${longitud} dígitos.`, 400, 'DOCUMENTO_INVALIDO');
        }

        // Debe terminar antes de cualquier llamada externa. Fallo SQL => sin consumo FD.
        const encontrados = await deps.ejecutarConsulta(`
            SELECT TOP (1)
                id_cliente, tipo_documento, numero_documento,
                nombres_razon_social, direccion, estado
            FROM Clientes
            WHERE numero_documento = ?
            ORDER BY CASE WHEN estado = 1 THEN 0 ELSE 1 END, id_cliente DESC
        `, [documento]);
        const existente = encontrados?.[0];
        const verificarNombre = opciones.verificarNombre === true;
        const idCliente = Number(opciones.idCliente);

        if (existente) {
            const activo = [true, 1, '1'].includes(existente.estado);
            if (!activo) {
                throw errorConCodigo('El cliente está inactivo. Actívalo antes de continuar.', 409, 'CLIENTE_INACTIVO');
            }
            const nombre = String(existente.nombres_razon_social || '').trim();
            const nombreDePrueba = tipo === 'DNI' && esNombreDePrueba(nombre);

            // NO permitir que el DNI de una persona acabe actualizando la ficha de otra.
            if (verificarNombre && tipo === 'DNI') {
                if (!Number.isSafeInteger(idCliente) || idCliente < 1 ||
                    idCliente !== Number(existente.id_cliente)) {
                    throw errorConCodigo(
                        'Abre Editar desde el cliente que corresponde a este DNI.',
                        409, 'CLIENTE_ID_NO_COINCIDE'
                    );
                }
                if (nombreDePrueba) {
                    const modo = typeof deps.obtenerConfiguracion === 'function'
                        ? deps.obtenerConfiguracion()?.modo
                        : String(process.env.DATOS_PERU_MODE || '').toUpperCase();
                    if (modo !== 'REAL') {
                        throw errorConCodigo(
                            'Activa DATOS_PERU_MODE=REAL para obtener el nombre real; no se consultó Codart.',
                            409, 'CODART_MODO_SIMULACION'
                        );
                    }
                    // Solo UNA llamada; el botón existente hace explícito el costo.
                    const datos = await deps.consultarDni(documento);
                    if (datos?.modo !== 'REAL' || !datos?.nombre_completo ||
                        String(datos.documento) !== documento) {
                        throw errorConCodigo(
                            'Codart no confirmó un nombre válido para este DNI. No se cambió el cliente.',
                            502, 'FD_RESPUESTA_NO_VALIDA'
                        );
                    }
                    return {
                        datos: { ...datos, id_cliente: existente.id_cliente },
                        origen: 'CODART_FD',
                        cliente_ya_registrado: true,
                        api_consultada: true,
                        requiere_guardar: true
                    };
                }
            }

            const datos = {
                documento, tipo_documento: tipo,
                nombre_completo: nombre,
                nombres: tipo === 'DNI' ? nombre : '',
                razon_social: tipo === 'RUC' ? nombre : '',
                direccion: String(existente.direccion || ''),
                id_cliente: existente.id_cliente,
                fuente: 'AZURE_SQL', modo: 'BASE_LOCAL',
                consumo_fd: 0, consulta_externa_realizada: false,
                nombre_de_prueba: nombreDePrueba
            };
            return {
                datos,
                origen: 'AZURE_SQL',
                cliente_ya_registrado: true,
                api_consultada: false
            };
        }

        // Si está editando un registro existente, jamás usar un DNI nuevo
        // para verificar otra persona y sobreescribir accidentalmente ese cliente.
        if (verificarNombre && tipo === 'DNI') {
            throw errorConCodigo(
                'El DNI no corresponde al cliente abierto en Editar. Revise el registro antes de continuar.',
                409, 'DNI_NO_CORRESPONDE_AL_CLIENTE'
            );
        }

        // No registrado: el clic explícito en Consultar hace una consulta FD para DNI.
        // El servicio RUC mantiene el bloqueo por defecto de peticiones básicas.
        const datos = tipo === 'DNI'
            ? await deps.consultarDni(documento)
            : await deps.consultarRuc(documento);
        return {
            datos, origen: datos.fuente || 'CODART',
            cliente_ya_registrado: false,
            api_consultada: datos.modo === 'REAL'
        };
    }
    return { resolver };
}

const instancia = crearOrquestador();
module.exports = { crearOrquestador, resolver: instancia.resolver, esNombreDePrueba };

require('dotenv').config();

const sql = require('mssql');

/* =========================================================
   VARIABLES DE ENTORNO
   ========================================================= */

const SERVER = String(process.env.DB_SERVER || '').trim();
const DATABASE = String(process.env.DB_DATABASE || '').trim();
const USER = String(process.env.DB_USER || '').trim();
const PASSWORD = String(process.env.DB_PASSWORD || '');
const PORT = Number(process.env.DB_PORT || 1433);

if (!SERVER) {
    throw new Error('DB_SERVER no está configurado');
}

if (!DATABASE) {
    throw new Error('DB_DATABASE no está configurado');
}

if (!USER) {
    throw new Error('DB_USER no está configurado');
}

if (!PASSWORD) {
    throw new Error('DB_PASSWORD no está configurado');
}

/* =========================================================
   CONFIGURACIÓN AZURE SQL / RENDER
   ========================================================= */

const config = {
    server: SERVER,
    database: DATABASE,
    user: USER,
    password: PASSWORD,
    port: PORT,

    options: {
        encrypt: true,
        trustServerCertificate: false
    },

    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
        acquireTimeoutMillis: 90000,
        createTimeoutMillis: 50000,
        createRetryIntervalMillis: 2000
    },

    connectionTimeout: 45000,
    requestTimeout: 30000
};

let poolPromise = null;

function obtenerPool() {
    if (!poolPromise) {
        const pool = new sql.ConnectionPool(config);

        poolPromise = pool.connect()
            .then(() => {
                console.log(`✅ SQL Server conectado: ${DATABASE}`);
                return pool;
            })
            .catch((error) => {
                poolPromise = null;
                console.error('❌ Error de conexión SQL Server:', error.message);
                throw error;
            });
    }

    return poolPromise;
}

/* =========================================================
   CONVERTIR ? A PARÁMETROS @p0, @p1...
   Mantiene compatibilidad con el backend actual
   ========================================================= */

function convertirParametros(consulta, parametros) {
    let indice = 0;
    let resultado = '';
    let dentroCadena = false;

    for (let i = 0; i < consulta.length; i++) {
        const caracter = consulta[i];

        if (caracter === "'") {
            if (dentroCadena && consulta[i + 1] === "'") {
                resultado += "''";
                i++;
                continue;
            }

            dentroCadena = !dentroCadena;
            resultado += caracter;
            continue;
        }

        if (caracter === '?' && !dentroCadena) {
            if (indice >= parametros.length) {
                throw new Error(
                    'La consulta contiene más ? que parámetros recibidos'
                );
            }

            resultado += `@p${indice}`;
            indice++;
            continue;
        }

        resultado += caracter;
    }

    if (indice !== parametros.length) {
        throw new Error(
            `Cantidad de parámetros incorrecta. Consulta: ${indice}, recibidos: ${parametros.length}`
        );
    }

    return resultado;
}

/* =========================================================
   EJECUTAR CONSULTA PARAMETRIZADA
   ========================================================= */

async function ejecutarConsulta(consulta, parametros = []) {
    try {
        const pool = await obtenerPool();
        const request = pool.request();

        parametros.forEach((valor, indice) => {
            request.input(`p${indice}`, valor === undefined ? null : valor);
        });

        const consultaConvertida =
            convertirParametros(consulta, parametros);

        const resultado =
            await request.query(consultaConvertida);

        if (resultado.recordset) {
            return resultado.recordset;
        }

        return [];
    } catch (error) {
        console.error('');
        console.error('❌ ERROR SQL');
        console.error(error.message);
        console.error('');

        throw error;
    }
}

module.exports = {
    ejecutarConsulta,
    obtenerPool
};
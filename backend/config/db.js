require('dotenv').config();

const sql =
    require('msnodesqlv8');


/* =========================================================
   VARIABLES DE ENTORNO
   ========================================================= */

const SERVER =
    String(
        process.env.DB_SERVER || ''
    ).trim();


const DATABASE =
    String(
        process.env.DB_DATABASE || ''
    ).trim();


/* =========================================================
   VALIDACIÓN
   ========================================================= */

if (
    !SERVER
) {

    throw new Error(
        'DB_SERVER no está configurado en el archivo .env'
    );

}


if (
    !DATABASE
) {

    throw new Error(
        'DB_DATABASE no está configurado en el archivo .env'
    );

}


/* =========================================================
   CONEXIÓN SQL SERVER
   ========================================================= */

const connectionString =
    `Driver={ODBC Driver 18 for SQL Server};` +
    `Server=${SERVER};` +
    `Database=${DATABASE};` +
    `Trusted_Connection=Yes;` +
    `TrustServerCertificate=Yes;`;


/* =========================================================
   EJECUTAR CONSULTA PARAMETRIZADA
   ========================================================= */

function ejecutarConsulta(
    consulta,
    parametros = []
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            sql.query(
                connectionString,
                consulta,
                parametros,

                (
                    error,
                    resultados
                ) => {

                    if (
                        error
                    ) {

                        console.log('');

                        console.log(
                            '❌ Error ejecutando consulta SQL'
                        );

                        console.error(
                            error.message ||
                            error
                        );

                        reject(
                            error
                        );

                        return;

                    }


                    resolve(
                        resultados || []
                    );

                }
            );

        }
    );

}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {

    ejecutarConsulta,

    connectionString

};
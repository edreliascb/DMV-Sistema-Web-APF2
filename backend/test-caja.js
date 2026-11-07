require('dotenv').config();

const {
    ejecutarConsulta
} = require('./config/db');


async function probarCaja() {

    console.log('');
    console.log('==========================================');
    console.log('PRUEBA DEL MÓDULO CAJA');
    console.log('==========================================');


    /* =====================================================
       1. COLUMNAS DE CAJA
       ===================================================== */

    try {

        console.log('');
        console.log('1. COLUMNAS DE LA TABLA Caja');

        const columnasCaja =
            await ejecutarConsulta(
                `
                SELECT
                    COLUMN_NAME,
                    DATA_TYPE

                FROM INFORMATION_SCHEMA.COLUMNS

                WHERE
                    TABLE_NAME = 'Caja'

                ORDER BY
                    ORDINAL_POSITION
                `
            );

        console.table(columnasCaja);

    } catch (error) {

        console.log('❌ Error leyendo estructura de Caja');

        console.dir(
            error,
            {
                depth: null
            }
        );

    }


    /* =====================================================
       2. COLUMNAS DE MOVIMIENTOS
       ===================================================== */

    try {

        console.log('');
        console.log(
            '2. COLUMNAS DE LA TABLA MovimientosCaja'
        );

        const columnasMovimientos =
            await ejecutarConsulta(
                `
                SELECT
                    COLUMN_NAME,
                    DATA_TYPE

                FROM INFORMATION_SCHEMA.COLUMNS

                WHERE
                    TABLE_NAME = 'MovimientosCaja'

                ORDER BY
                    ORDINAL_POSITION
                `
            );

        console.table(
            columnasMovimientos
        );

    } catch (error) {

        console.log(
            '❌ Error leyendo estructura de MovimientosCaja'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );

    }


    /* =====================================================
       3. DATOS DE CAJA
       ===================================================== */

    try {

        console.log('');
        console.log('3. REGISTROS DE Caja');

        const cajas =
            await ejecutarConsulta(
                `
                SELECT TOP 10
                    *

                FROM Caja

                ORDER BY
                    id_caja DESC
                `
            );

        console.table(cajas);

    } catch (error) {

        console.log(
            '❌ ERROR CONSULTANDO Caja'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );

    }


    /* =====================================================
       4. MOVIMIENTOS
       ===================================================== */

    try {

        console.log('');
        console.log(
            '4. REGISTROS DE MovimientosCaja'
        );

        const movimientos =
            await ejecutarConsulta(
                `
                SELECT TOP 10
                    *

                FROM MovimientosCaja
                `
            );

        console.table(
            movimientos
        );

    } catch (error) {

        console.log(
            '❌ ERROR CONSULTANDO MovimientosCaja'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );

    }


    /* =====================================================
       5. PROBAR CONSULTA QUE USA LA API
       ===================================================== */

    try {

        console.log('');
        console.log(
            '5. PROBANDO CAJA ABIERTA'
        );

        const cajas =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_caja,
                    fecha_apertura,
                    fecha_cierre,
                    saldo_inicial,
                    saldo_final,
                    estado

                FROM Caja

                WHERE
                    estado = 'ABIERTA'

                ORDER BY
                    id_caja DESC
                `
            );


        console.log('');
        console.log(
            '✅ Consulta de caja ejecutada'
        );

        console.table(cajas);


        if (
            cajas.length > 0
        ) {

            console.log('');
            console.log(
                '6. PROBANDO RESUMEN DE MOVIMIENTOS'
            );


            const resumen =
                await ejecutarConsulta(
                    `
                    SELECT

                        ISNULL(
                            SUM(
                                CASE
                                    WHEN tipo = 'INGRESO'
                                    THEN monto
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS ingresos,

                        ISNULL(
                            SUM(
                                CASE
                                    WHEN tipo = 'EGRESO'
                                    THEN monto
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS egresos

                    FROM MovimientosCaja

                    WHERE
                        id_caja = ?
                    `,
                    [
                        cajas[0].id_caja
                    ]
                );


            console.log('');
            console.log(
                '✅ Resumen ejecutado'
            );

            console.table(
                resumen
            );

        }


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR EXACTO DEL MÓDULO CAJA'
        );

        console.log('');
        console.log(
            'Mensaje:',
            error.message
        );

        console.log('');
        console.dir(
            error,
            {
                depth: null
            }
        );

    }


    console.log('');
    console.log('==========================================');
    console.log('FIN DE PRUEBA');
    console.log('==========================================');

    process.exit(0);

}


probarCaja();
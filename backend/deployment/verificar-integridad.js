require('dotenv').config();

const {
    ejecutarConsulta
} = require('../config/db');


async function verificarIntegridad() {

    const resultados = {};


    resultados.ventasCotizacionDuplicadas =
        await ejecutarConsulta(
            `
            SELECT
                id_cotizacion,
                COUNT(*) AS cantidad

            FROM Ventas

            WHERE
                id_cotizacion IS NOT NULL

            GROUP BY
                id_cotizacion

            HAVING
                COUNT(*) > 1
            `
        );


    resultados.detalleCotizacionDuplicado =
        await ejecutarConsulta(
            `
            SELECT
                id_cotizacion,
                id_producto,
                COUNT(*) AS cantidad

            FROM DetalleCotizacion

            GROUP BY
                id_cotizacion,
                id_producto

            HAVING
                COUNT(*) > 1
            `
        );


    resultados.detalleCompraDuplicado =
        await ejecutarConsulta(
            `
            SELECT
                id_compra,
                id_producto,
                COUNT(*) AS cantidad

            FROM DetalleCompra

            GROUP BY
                id_compra,
                id_producto

            HAVING
                COUNT(*) > 1
            `
        );


    resultados.cajasAbiertas =
        await ejecutarConsulta(
            `
            SELECT
                id_caja,
                fecha_apertura,
                saldo_inicial,
                saldo_final

            FROM Caja

            WHERE
                estado = 'ABIERTA'

            ORDER BY
                id_caja DESC
            `
        );


    resultados.stockNegativo =
        await ejecutarConsulta(
            `
            SELECT
                id_producto,
                codigo,
                nombre,
                stock

            FROM Productos

            WHERE
                stock < 0
            `
        );


    const errores = [];


    if (
        resultados.ventasCotizacionDuplicadas.length
    ) {

        errores.push(
            'Existen cotizaciones convertidas en venta más de una vez'
        );

    }


    if (
        resultados.detalleCotizacionDuplicado.length
    ) {

        errores.push(
            'Existen productos repetidos dentro de una misma cotización'
        );

    }


    if (
        resultados.detalleCompraDuplicado.length
    ) {

        errores.push(
            'Existen productos repetidos dentro de una misma compra'
        );

    }


    if (
        resultados.cajasAbiertas.length > 1
    ) {

        errores.push(
            'Existe más de una caja ABIERTA simultáneamente'
        );

    }


    if (
        resultados.stockNegativo.length
    ) {

        errores.push(
            'Existen productos con stock negativo'
        );

    }


    return {
        ok:
            errores.length === 0,

        errores,

        resultados
    };

}


if (
    require.main === module
) {

    (async () => {

        console.log('');
        console.log(
            '=============================================='
        );
        console.log(
            ' DMV - VERIFICACIÓN DE INTEGRIDAD'
        );
        console.log(
            '=============================================='
        );
        console.log('');


        try {

            const estado =
                await verificarIntegridad();


            console.log(
                `Ventas duplicadas por cotización : ${estado.resultados.ventasCotizacionDuplicadas.length}`
            );

            console.log(
                `Detalle cotización duplicado     : ${estado.resultados.detalleCotizacionDuplicado.length}`
            );

            console.log(
                `Detalle compra duplicado         : ${estado.resultados.detalleCompraDuplicado.length}`
            );

            console.log(
                `Cajas abiertas                   : ${estado.resultados.cajasAbiertas.length}`
            );

            console.log(
                `Productos con stock negativo     : ${estado.resultados.stockNegativo.length}`
            );

            console.log('');


            if (
                !estado.ok
            ) {

                for (
                    const error
                    of estado.errores
                ) {

                    console.error(
                        `❌ ${error}`
                    );

                }


                process.exit(1);

            }


            console.log(
                '✅ Integridad previa correcta.'
            );


            process.exit(0);


        } catch (error) {

            console.error(
                '❌ No se pudo verificar la integridad.'
            );

            console.error(
                error.message ||
                error
            );


            process.exit(1);

        }

    })();

}


module.exports = {
    verificarIntegridad
};

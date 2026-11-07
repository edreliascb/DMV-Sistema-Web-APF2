require('dotenv').config();

const {
    ejecutarConsulta
} = require('./config/db');


async function probarCotizacion() {

    const id = 3;

    try {

        console.log('');
        console.log('========================================');
        console.log('PRUEBA DE COTIZACIÓN');
        console.log('ID:', id);
        console.log('========================================');


        /* ================================================
           PRUEBA 1 - CABECERA
           ================================================ */

        console.log('');
        console.log('1. Probando cabecera...');


        const cabecera =
            await ejecutarConsulta(
                `
                SELECT
                    c.id_cotizacion,
                    c.id_cliente,

                    cl.tipo_documento,
                    cl.numero_documento,
                    cl.nombres_razon_social AS cliente,
                    cl.direccion,
                    cl.telefono,
                    cl.correo,

                    c.id_usuario,

                    u.nombres,
                    u.apellidos,

                    c.fecha,
                    c.subtotal,
                    c.igv,
                    c.total,
                    c.estado

                FROM Cotizaciones c

                INNER JOIN Clientes cl
                    ON cl.id_cliente = c.id_cliente

                INNER JOIN Usuarios u
                    ON u.id_usuario = c.id_usuario

                WHERE
                    c.id_cotizacion = ?
                `,
                [
                    id
                ]
            );


        console.log('');
        console.log('✅ CABECERA CORRECTA');

        console.table(
            cabecera
        );


        /* ================================================
           PRUEBA 2 - DETALLE
           ================================================ */

        console.log('');
        console.log('2. Probando detalle...');


        const detalle =
            await ejecutarConsulta(
                `
                SELECT
                    dc.id_detalle,
                    dc.id_cotizacion,
                    dc.id_producto,

                    p.codigo,
                    p.nombre AS producto,

                    dc.cantidad,
                    dc.precio_unitario,
                    dc.subtotal,

                    p.stock

                FROM DetalleCotizacion dc

                INNER JOIN Productos p
                    ON p.id_producto = dc.id_producto

                WHERE
                    dc.id_cotizacion = ?

                ORDER BY
                    dc.id_detalle ASC
                `,
                [
                    id
                ]
            );


        console.log('');
        console.log('✅ DETALLE CORRECTO');

        console.table(
            detalle
        );


        console.log('');
        console.log('========================================');
        console.log('✅ COTIZACIÓN COMPLETA CORRECTAMENTE');
        console.log('========================================');


        process.exit(0);


    } catch (error) {

        console.log('');
        console.log('========================================');
        console.log('❌ ERROR EN LA PRUEBA');
        console.log('========================================');

        console.log('');
        console.log('Mensaje:');

        console.log(
            error.message
        );


        console.log('');
        console.log('Error completo:');

        console.dir(
            error,
            {
                depth: null
            }
        );


        process.exit(1);

    }

}


probarCotizacion();
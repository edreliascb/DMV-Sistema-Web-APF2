const {
    ejecutarConsulta
} = require('../config/db');

const { construirPdfCotizacion } = require('../services/documentos.service');


/* =========================================================
   REDONDEAR A 2 DECIMALES
   ========================================================= */

function redondear(valor) {

    return Number(
        Number(valor).toFixed(2)
    );

}


async function actualizarCotizacionesVencidas() {

    await ejecutarConsulta(`
        UPDATE Cotizaciones
        SET estado = 'VENCIDA'
        WHERE fecha_vencimiento IS NOT NULL
          AND CAST(fecha_vencimiento AS DATE) < CAST(GETDATE() AS DATE)
          AND estado IN ('PENDIENTE','APROBADA')
    `);

}


/* =========================================================
   LISTAR COTIZACIONES
   ========================================================= */

async function listarCotizaciones(req, res) {

    try {

        await actualizarCotizacionesVencidas();

        const buscar =
            String(req.query.buscar || '').trim();

        const texto =
            `%${buscar}%`;


        const cotizaciones =
            await ejecutarConsulta(
                `
                SELECT
                    c.id_cotizacion,
                    c.id_cliente,

                    cl.numero_documento,
                    cl.nombres_razon_social AS cliente,

                    c.id_usuario,

                    CONCAT(
                        u.nombres,
                        ' ',
                        u.apellidos
                    ) AS usuario_registro,

                    c.fecha,
                    c.subtotal,
                    c.igv,
                    c.total,
                    c.estado,
                    c.validez_dias,
                    c.fecha_vencimiento,
                    c.observaciones,
                    CASE
                        WHEN c.fecha_vencimiento IS NOT NULL
                         AND CAST(c.fecha_vencimiento AS DATE) < CAST(GETDATE() AS DATE)
                         AND c.estado IN ('PENDIENTE','APROBADA')
                        THEN 1 ELSE 0
                    END AS esta_vencida,

                    (
                        SELECT COUNT(*)

                        FROM DetalleCotizacion dc

                        WHERE
                            dc.id_cotizacion =
                            c.id_cotizacion
                    ) AS cantidad_productos

                FROM Cotizaciones c

                INNER JOIN Clientes cl
                    ON cl.id_cliente =
                    c.id_cliente

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    c.id_usuario

                WHERE
                    CAST(c.id_cotizacion AS VARCHAR(20)) LIKE ?
                    OR cl.numero_documento LIKE ?
                    OR cl.nombres_razon_social LIKE ?
                    OR c.estado LIKE ?

                ORDER BY
                    c.id_cotizacion DESC
                `,
                [
                    texto,
                    texto,
                    texto,
                    texto
                ]
            );


        return res.status(200).json({

            success: true,

            cantidad:
                cotizaciones.length,

            cotizaciones

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR LISTANDO COTIZACIONES'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener las cotizaciones'

        });

    }

}


/* =========================================================
   OBTENER COTIZACIÓN POR ID
   ========================================================= */

async function obtenerCotizacion(req, res) {

    try {

        await actualizarCotizacionesVencidas();

        const id =
            Number(req.params.id);


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de cotización inválido'

            });

        }


        /* =================================================
           CABECERA
           ========================================================= */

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

                    CONCAT(
                        u.nombres,
                        ' ',
                        u.apellidos
                    ) AS usuario_registro,

                    c.fecha,
                    c.subtotal,
                    c.igv,
                    c.total,
                    c.estado,
                    c.validez_dias,
                    c.fecha_vencimiento,
                    c.observaciones,
                    c.condiciones_comerciales

                FROM Cotizaciones c

                INNER JOIN Clientes cl
                    ON cl.id_cliente =
                    c.id_cliente

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    c.id_usuario

                WHERE
                    c.id_cotizacion = ?
                `,
                [
                    id
                ]
            );


        if (
            cabecera.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cotización no encontrada'

            });

        }


        /* =================================================
           DETALLE

           IMPORTANTE:
           No usamos dc.id_detalle porque esa columna
           no existe en tu tabla actual.
           ========================================================= */

        const detalle =
            await ejecutarConsulta(
                `
                SELECT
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
                    ON p.id_producto =
                    dc.id_producto

                WHERE
                    dc.id_cotizacion = ?

                ORDER BY
                    dc.id_producto ASC
                `,
                [
                    id
                ]
            );


        return res.status(200).json({

            success: true,

            cotizacion: {

                ...cabecera[0],

                detalle

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR OBTENIENDO COTIZACIÓN'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener la cotización',

            detalle:
                error.message || 'Error desconocido'

        });

    }

}


/* =========================================================
   REGISTRAR COTIZACIÓN
   ========================================================= */

async function registrarCotizacion(req, res) {

    let idCotizacionCreada =
        null;


    try {

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            'REGISTRANDO COTIZACIÓN'
        );

        console.log(
            '========================================'
        );


        const {

            id_cliente,
            productos,
            validez_dias = 15,
            observaciones = '',
            condiciones_comerciales = ''

        } = req.body;


        const idCliente =
            Number(id_cliente);

        const validezDias = Number(validez_dias);

        if (!Number.isInteger(validezDias) || validezDias < 1 || validezDias > 90) {
            return res.status(400).json({ success: false, mensaje: 'La vigencia debe estar entre 1 y 90 días' });
        }

        const observacionesFinal = String(observaciones || '').trim().slice(0, 1000) || null;
        const condicionesFinal = String(condiciones_comerciales || '').trim().slice(0, 1000) || null;


        /* =================================================
           VALIDAR CLIENTE
           ========================================================= */

        if (
            !Number.isInteger(idCliente) ||
            idCliente <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Cliente inválido'

            });

        }


        const cliente =
            await ejecutarConsulta(
                `
                SELECT
                    id_cliente,
                    nombres_razon_social,
                    estado

                FROM Clientes

                WHERE
                    id_cliente = ?
                `,
                [
                    idCliente
                ]
            );


        if (
            cliente.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cliente no encontrado'

            });

        }


        if (
            !cliente[0].estado
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El cliente se encuentra desactivado'

            });

        }


        console.log(
            '✅ Cliente:',
            cliente[0].nombres_razon_social
        );


        /* =================================================
           VALIDAR PRODUCTOS
           ========================================================= */

        if (
            !Array.isArray(productos) ||
            productos.length === 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Debe agregar por lo menos un producto'

            });

        }


        const idsUtilizados =
            new Set();


        const detalleFinal =
            [];


        let subtotalGeneral =
            0;


        for (
            const item
            of productos
        ) {

            const idProducto =
                Number(item.id_producto);


            const cantidad =
                Number(item.cantidad);


            if (
                !Number.isInteger(idProducto) ||
                idProducto <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'Existe un producto inválido'

                });

            }


            if (
                !Number.isInteger(cantidad) ||
                cantidad <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'La cantidad debe ser un número entero mayor a 0'

                });

            }


            if (
                idsUtilizados.has(
                    idProducto
                )
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        `El producto ${idProducto} está repetido`

                });

            }


            idsUtilizados.add(
                idProducto
            );


            const productosEncontrados =
                await ejecutarConsulta(
                    `
                    SELECT
                        id_producto,
                        codigo,
                        nombre,
                        precio,
                        stock,
                        estado

                    FROM Productos

                    WHERE
                        id_producto = ?
                    `,
                    [
                        idProducto
                    ]
                );


            if (
                productosEncontrados.length === 0
            ) {

                return res.status(404).json({

                    success: false,

                    mensaje:
                        `Producto ${idProducto} no encontrado`

                });

            }


            const producto =
                productosEncontrados[0];


            if (
                !producto.estado
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        `El producto ${producto.nombre} está desactivado`

                });

            }


            const precio =
                Number(
                    producto.precio
                );


            const subtotalProducto =
                redondear(
                    precio *
                    cantidad
                );


            subtotalGeneral =
                subtotalGeneral +
                subtotalProducto;


            detalleFinal.push({

                id_producto:
                    idProducto,

                codigo:
                    producto.codigo,

                producto:
                    producto.nombre,

                cantidad,

                precio_unitario:
                    precio,

                subtotal:
                    subtotalProducto

            });


            console.log(
                `✅ Producto: ${producto.nombre} x ${cantidad}`
            );

        }


        /* =================================================
           CALCULAR TOTALES
           ========================================================= */

        subtotalGeneral =
            redondear(
                subtotalGeneral
            );


        const igv =
            redondear(
                subtotalGeneral *
                0.18
            );


        const total =
            redondear(
                subtotalGeneral +
                igv
            );


        console.log(
            'Subtotal:',
            subtotalGeneral
        );

        console.log(
            'IGV:',
            igv
        );

        console.log(
            'Total:',
            total
        );


        /* =================================================
           USUARIO AUTENTICADO
           ========================================================= */

        const idUsuario =
            Number(
                req.usuario.id_usuario
            );


        if (
            !Number.isInteger(idUsuario) ||
            idUsuario <= 0
        ) {

            return res.status(401).json({

                success: false,

                mensaje:
                    'Usuario autenticado inválido'

            });

        }


        /* =================================================
           TRANSACCIÓN: CABECERA + DETALLE
           ========================================================= */

        const detalleSql =
            [];

        const parametrosTransaccion = [
            idCliente,
            idUsuario,
            subtotalGeneral,
            igv,
            total,
            validezDias,
            validezDias,
            observacionesFinal,
            condicionesFinal
        ];


        for (
            const detalle
            of detalleFinal
        ) {

            detalleSql.push(
                `
                IF NOT EXISTS
                (
                    SELECT 1
                    FROM Productos WITH (HOLDLOCK)
                    WHERE id_producto = ?
                      AND estado = 1
                )
                BEGIN
                    THROW 51011,
                    'Producto inexistente o desactivado durante el registro de la cotizacion',
                    1;
                END;

                INSERT INTO DetalleCotizacion
                (
                    id_cotizacion,
                    id_producto,
                    cantidad,
                    precio_unitario,
                    subtotal
                )
                VALUES
                (
                    @id_cotizacion,
                    ?,
                    ?,
                    ?,
                    ?
                );
                `
            );

            parametrosTransaccion.push(
                detalle.id_producto,
                detalle.id_producto,
                detalle.cantidad,
                detalle.precio_unitario,
                detalle.subtotal
            );

        }


        const resultadoTransaccion =
            await ejecutarConsulta(
                `
                SET NOCOUNT ON;
                SET XACT_ABORT ON;

                BEGIN TRY

                    BEGIN TRANSACTION;

                    DECLARE @id_cotizacion INT;


                    IF NOT EXISTS
                    (
                        SELECT 1
                        FROM Clientes WITH (HOLDLOCK)
                        WHERE id_cliente = ?
                          AND estado = 1
                    )
                    BEGIN
                        THROW 51010,
                        'Cliente inexistente o desactivado durante el registro de la cotizacion',
                        1;
                    END;


                    INSERT INTO Cotizaciones
                    (
                        id_cliente,
                        id_usuario,
                        fecha,
                        subtotal,
                        igv,
                        total,
                        estado,
                        validez_dias,
                        fecha_vencimiento,
                        observaciones,
                        condiciones_comerciales
                    )
                    VALUES
                    (
                        ?,
                        ?,
                        GETDATE(),
                        ?,
                        ?,
                        ?,
                        'PENDIENTE',
                        ?,
                        DATEADD(DAY, ?, CAST(GETDATE() AS DATE)),
                        ?,
                        ?
                    );


                    SET @id_cotizacion =
                        SCOPE_IDENTITY();


                    ${detalleSql.join('\n')}


                    COMMIT TRANSACTION;


                    SELECT
                        @id_cotizacion
                            AS id_cotizacion;

                END TRY

                BEGIN CATCH

                    IF @@TRANCOUNT > 0
                        ROLLBACK TRANSACTION;

                    THROW;

                END CATCH;
                `,
                [
                    idCliente,
                    ...parametrosTransaccion
                ]
            );


        if (
            !resultadoTransaccion ||
            resultadoTransaccion.length === 0
        ) {

            throw new Error(
                'No se pudo obtener el ID de la cotización'
            );

        }


        idCotizacionCreada =
            Number(
                resultadoTransaccion[0].id_cotizacion
            );


        console.log(
            '✅ Cotización creada de forma transaccional:',
            idCotizacionCreada
        );


        console.log('');
        console.log(
            '✅ COTIZACIÓN REGISTRADA CORRECTAMENTE'
        );


        return res.status(201).json({

            success: true,

            mensaje:
                'Cotización registrada correctamente',

            cotizacion: {

                id_cotizacion:
                    idCotizacionCreada,

                id_cliente:
                    idCliente,

                cliente:
                    cliente[0].nombres_razon_social,

                subtotal:
                    subtotalGeneral,

                igv,

                total,

                estado:
                    'PENDIENTE',

                validez_dias:
                    validezDias,

                productos:
                    detalleFinal

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR REGISTRANDO COTIZACIÓN'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );


        const respuestaError = {

            success: false,

            mensaje:
                'Error al registrar la cotización'

        };


        if (
            process.env.NODE_ENV !== 'production'
        ) {

            respuestaError.detalle =
                error.message ||
                'Error desconocido';

        }


        return res.status(500).json(
            respuestaError
        );

    }

}


/* =========================================================
   ACTUALIZAR ESTADO
   ========================================================= */

async function actualizarEstadoCotizacion(
    req,
    res
) {

    try {

        const id =
            Number(
                req.params.id
            );


        const estado =
            String(
                req.body.estado || ''
            )
                .trim()
                .toUpperCase();


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de cotización inválido'

            });

        }


        const estadosPermitidos = [

            'PENDIENTE',
            'APROBADA',
            'RECHAZADA',
            'ANULADA'

        ];


        if (
            !estadosPermitidos.includes(
                estado
            )
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Estado de cotización inválido'

            });

        }


        await actualizarCotizacionesVencidas();

        const cotizacion =
            await ejecutarConsulta(
                `
                SELECT
                    id_cotizacion,
                    estado

                FROM Cotizaciones

                WHERE
                    id_cotizacion = ?
                `,
                [
                    id
                ]
            );


        if (
            cotizacion.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cotización no encontrada'

            });

        }



        if (
            String(cotizacion[0].estado).toUpperCase() === 'VENCIDA' &&
            !['RECHAZADA','ANULADA'].includes(estado)
        ) {
            return res.status(409).json({
                success: false,
                mensaje: 'No se puede reactivar una cotización vencida. Genere una nueva cotización con vigencia actual.'
            });
        }

        if (
            String(
                cotizacion[0].estado
            ).toUpperCase() ===
            'VENDIDA'
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Una cotización vendida ya no puede cambiar de estado'

            });

        }


        const cambios = await ejecutarConsulta(`
            UPDATE Cotizaciones SET estado = ?
            OUTPUT INSERTED.id_cotizacion
            WHERE id_cotizacion = ? AND estado = ? AND estado <> 'VENDIDA';
            `,[estado,id,cotizacion[0].estado]);
        if (!cambios.length) return res.status(409).json({success:false,mensaje:'La cotización cambió. Actualiza antes de continuar.'});


        return res.status(200).json({

            success: true,

            mensaje:
                'Estado de cotización actualizado correctamente',

            id_cotizacion:
                id,

            estado

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR ACTUALIZANDO COTIZACIÓN'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al actualizar la cotización',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


async function descargarPdfCotizacion(req, res) {

    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, mensaje: 'ID de cotización inválido' });
        }

        await actualizarCotizacionesVencidas();

        const cabecera = await ejecutarConsulta(`
            SELECT
                c.*,
                cl.tipo_documento,
                cl.numero_documento,
                cl.nombres_razon_social AS cliente,
                cl.direccion,
                cl.telefono,
                cl.correo
            FROM Cotizaciones c
            INNER JOIN Clientes cl ON cl.id_cliente = c.id_cliente
            WHERE c.id_cotizacion = ?
        `, [id]);

        if (!cabecera.length) {
            return res.status(404).json({ success: false, mensaje: 'Cotización no encontrada' });
        }

        const detalles = await ejecutarConsulta(`
            SELECT dc.*, p.codigo, p.nombre AS producto
            FROM DetalleCotizacion dc
            INNER JOIN Productos p ON p.id_producto = dc.id_producto
            WHERE dc.id_cotizacion = ?
            ORDER BY dc.id_producto
        `, [id]);

        const pdf = construirPdfCotizacion({ cotizacion: cabecera[0], detalles });
        const numero = String(id).padStart(6, '0');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="Cotizacion-DMV-${numero}.pdf"`);
        res.setHeader('Content-Length', pdf.length);
        return res.status(200).send(pdf);

    } catch (error) {
        console.error('Error generando PDF de cotización:', error.message || error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo generar el PDF de la cotización' });
    }
}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {

    listarCotizaciones,
    obtenerCotizacion,
    registrarCotizacion,
    actualizarEstadoCotizacion,
    descargarPdfCotizacion

};
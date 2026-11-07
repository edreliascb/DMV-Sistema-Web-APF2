const {
    ejecutarConsulta
} = require('../config/db');

const {
    normalizarMetodoPago,
    requiereCaja,
    asegurarEsquemaPagos
} = require('../services/pagos.service');

const {
    asegurarEsquemaInventario,
    registrarMovimientoKardex,
    eliminarMovimientosReferencia
} = require('../services/inventario.service');

const {
    asegurarEsquemaFinanzas
} = require('../services/finanzas.service');


function redondear(valor) {

    return Number(
        Number(valor).toFixed(2)
    );

}


/* =========================================================
   LISTAR COMPRAS
   ========================================================= */

async function listarCompras(req, res) {

    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaFinanzas();

        const buscar =
            String(req.query.buscar || '').trim();

        const texto =
            `%${buscar}%`;


        const compras =
            await ejecutarConsulta(
                `
                SELECT
                    c.id_compra,
                    c.id_proveedor,

                    p.ruc_documento,
                    p.razon_social AS proveedor,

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
                    c.metodo_pago,
                    c.estado,
                    c.id_orden_compra,
                    c.id_recepcion_compra,
                    c.stock_aplicado,
                    c.total_pagado,
                    c.saldo_pendiente,
                    c.fecha_vencimiento,
                    c.estado_pago,
                    c.total_pagado,
                    c.saldo_pendiente,
                    c.fecha_vencimiento,
                    c.estado_pago,

                    ISNULL(
                        (
                            SELECT SUM(dc.cantidad)
                            FROM DetalleCompra dc
                            WHERE dc.id_compra = c.id_compra
                        ),
                        0
                    ) AS cantidad_productos

                FROM Compras c

                INNER JOIN Proveedores p
                    ON p.id_proveedor =
                    c.id_proveedor

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    c.id_usuario

                WHERE
                    CAST(
                        c.id_compra
                        AS VARCHAR(20)
                    ) LIKE ?

                    OR p.ruc_documento LIKE ?

                    OR p.razon_social LIKE ?

                    OR c.estado LIKE ?

                ORDER BY
                    c.id_compra DESC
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
                compras.length,

            compras

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener las compras'

        });

    }

}


/* =========================================================
   OBTENER COMPRA
   ========================================================= */

async function obtenerCompra(req, res) {

    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaFinanzas();

        const id =
            Number(req.params.id);


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de compra inválido'

            });

        }


        const cabecera =
            await ejecutarConsulta(
                `
                SELECT
                    c.id_compra,
                    c.id_proveedor,

                    p.ruc_documento,
                    p.razon_social AS proveedor,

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
                    c.metodo_pago,
                    c.estado,
                    c.id_orden_compra,
                    c.id_recepcion_compra,
                    c.stock_aplicado

                FROM Compras c

                INNER JOIN Proveedores p
                    ON p.id_proveedor =
                    c.id_proveedor

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    c.id_usuario

                WHERE
                    c.id_compra = ?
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
                    'Compra no encontrada'

            });

        }


        const detalle =
            await ejecutarConsulta(
                `
                SELECT
                    dc.id_compra,
                    dc.id_producto,

                    p.codigo,
                    p.nombre AS producto,

                    dc.cantidad,
                    dc.costo_unitario,
                    dc.subtotal

                FROM DetalleCompra dc

                INNER JOIN Productos p
                    ON p.id_producto =
                    dc.id_producto

                WHERE
                    dc.id_compra = ?

                ORDER BY
                    dc.id_producto ASC
                `,
                [
                    id
                ]
            );


        return res.status(200).json({

            success: true,

            compra: {

                ...cabecera[0],

                detalle

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR OBTENIENDO COMPRA'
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
                'Error al obtener la compra',

            detalle:
                error.message
        });

    }

}


/* =========================================================
   REGISTRAR COMPRA
   ========================================================= */

async function registrarCompra(req, res) {

    let idMovimientoCaja =
        null;

    let idCajaMovimiento =
        null;

    let idCompraCreada =
        null;

    const stockModificado =
        [];


    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaFinanzas();


        const {

            id_proveedor,
            productos,
            metodo_pago

        } = req.body;


        const metodoPago =
            normalizarMetodoPago(
                metodo_pago
            );


        if (
            !metodoPago
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Método de pago inválido'

            });

        }


        const idProveedor =
            Number(id_proveedor);


        if (
            !Number.isInteger(idProveedor) ||
            idProveedor <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Proveedor inválido'

            });

        }


        const proveedores =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor,
                    razon_social,
                    estado

                FROM Proveedores

                WHERE
                    id_proveedor = ?
                `,
                [
                    idProveedor
                ]
            );


        if (
            proveedores.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Proveedor no encontrado'

            });

        }


        if (
            !proveedores[0].estado
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El proveedor está desactivado'

            });

        }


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


        const detalleFinal =
            [];

        const idsUtilizados =
            new Set();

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

            const costo =
                Number(item.costo_unitario);


            if (
                !Number.isInteger(idProducto) ||
                idProducto <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'Producto inválido'

                });

            }


            if (
                !Number.isInteger(cantidad) ||
                cantidad <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'La cantidad debe ser mayor a 0'

                });

            }


            if (
                !Number.isFinite(costo) ||
                costo < 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'El costo unitario es inválido'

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


            const producto =
                await ejecutarConsulta(
                    `
                    SELECT
                        id_producto,
                        codigo,
                        nombre,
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
                producto.length === 0
            ) {

                return res.status(404).json({

                    success: false,

                    mensaje:
                        `Producto ${idProducto} no encontrado`

                });

            }


            const subtotalProducto =
                redondear(
                    cantidad *
                    costo
                );


            subtotalGeneral +=
                subtotalProducto;


            detalleFinal.push({

                id_producto:
                    idProducto,

                producto:
                    producto[0].nombre,

                cantidad,

                costo_unitario:
                    costo,

                subtotal:
                    subtotalProducto

            });

        }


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


        const idUsuario =
            Number(
                req.usuario.id_usuario
            );


        /* =================================================
           VALIDAR CAJA PARA PAGOS NO CRÉDITO
           ========================================================= */

        let cajaPago =
            null;


        if (
            requiereCaja(
                metodoPago
            )
        ) {

            const cajas =
                await ejecutarConsulta(
                    `
                    SELECT TOP 1
                        id_caja,
                        saldo_inicial

                    FROM Caja

                    WHERE
                        estado = 'ABIERTA'

                    ORDER BY
                        id_caja DESC
                    `
                );


            if (
                cajas.length === 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'Debe abrir una caja antes de registrar una compra pagada. Si la compra queda pendiente, seleccione CREDITO.'

                });

            }


            const caja =
                cajas[0];


            const resumen =
                await ejecutarConsulta(
                    `
                    SELECT
                        ISNULL(
                            SUM(
                                CASE
                                    WHEN tipo_movimiento = 'INGRESO'
                                        THEN monto
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS ingresos,

                        ISNULL(
                            SUM(
                                CASE
                                    WHEN tipo_movimiento = 'EGRESO'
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
                        caja.id_caja
                    ]
                );


            const saldoActual =
                Number(
                    caja.saldo_inicial || 0
                )
                + Number(
                    resumen[0]?.ingresos || 0
                )
                - Number(
                    resumen[0]?.egresos || 0
                );


            if (
                total > saldoActual
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'Saldo insuficiente en caja para registrar esta compra',

                    saldo_actual:
                        saldoActual,

                    monto_compra:
                        total

                });

            }


            cajaPago = {

                id_caja:
                    Number(
                        caja.id_caja
                    ),

                saldo_actual:
                    saldoActual

            };

        }


        /* =================================================
           TRANSACCIÓN: COMPRA + STOCK + KARDEX + CAJA
           ========================================================= */

        const detalleSql =
            [];

        const parametrosTransaccion = [
            requiereCaja(
                metodoPago
            )
                ? 1
                : 0,

            metodoPago,
            total,
            idUsuario,
            idProveedor,
            idProveedor,
            subtotalGeneral,
            igv
        ];


        detalleFinal.forEach(
            (
                detalle,
                indice
            ) => {

                detalleSql.push(
                    `
                    DECLARE @stock_anterior_${indice} INT;


                    SELECT
                        @stock_anterior_${indice} =
                            stock

                    FROM Productos
                        WITH (UPDLOCK, HOLDLOCK)

                    WHERE
                        id_producto = ?
                        AND estado = 1;


                    IF @stock_anterior_${indice} IS NULL
                    BEGIN

                        THROW 52010,
                        'Producto inexistente o desactivado durante el registro de la compra',
                        1;

                    END;


                    INSERT INTO DetalleCompra
                    (
                        id_compra,
                        id_producto,
                        cantidad,
                        costo_unitario,
                        subtotal
                    )
                    VALUES
                    (
                        @id_compra,
                        ?,
                        ?,
                        ?,
                        ?
                    );


                    UPDATE Productos

                    SET
                        stock =
                            stock + ?

                    WHERE
                        id_producto = ?;


                    INSERT INTO KardexInventario
                    (
                        id_producto,
                        id_usuario,
                        tipo_movimiento,
                        cantidad,
                        stock_anterior,
                        stock_nuevo,
                        referencia_tipo,
                        referencia_id,
                        descripcion,
                        fecha
                    )
                    VALUES
                    (
                        ?,
                        @id_usuario,
                        'ENTRADA_COMPRA',
                        ?,
                        @stock_anterior_${indice},
                        @stock_anterior_${indice} + ?,
                        'COMPRA',
                        @id_compra,
                        CONCAT(
                            'Entrada por compra #',
                            @id_compra
                        ),
                        GETDATE()
                    );
                    `
                );


                parametrosTransaccion.push(
                    detalle.id_producto,
                    detalle.id_producto,
                    detalle.cantidad,
                    detalle.costo_unitario,
                    detalle.subtotal,
                    detalle.cantidad,
                    detalle.id_producto,
                    detalle.id_producto,
                    detalle.cantidad,
                    detalle.cantidad
                );

            }
        );


        const resultadoCompra =
            await ejecutarConsulta(
                `
                SET NOCOUNT ON;
                SET XACT_ABORT ON;

                BEGIN TRY

                    BEGIN TRANSACTION;


                    DECLARE @requiere_caja BIT = ?;
                    DECLARE @metodo_pago VARCHAR(30) = ?;
                    DECLARE @total DECIMAL(12,2) = ?;

                    DECLARE @id_compra INT;
                    DECLARE @id_caja INT = NULL;
                    DECLARE @id_usuario INT = ?;

                    DECLARE @saldo_actual
                        DECIMAL(12,2) = NULL;


                    IF NOT EXISTS
                    (
                        SELECT 1
                        FROM Proveedores WITH (HOLDLOCK)
                        WHERE id_proveedor = ?
                          AND estado = 1
                    )
                    BEGIN

                        THROW 52001,
                        'Proveedor inexistente o desactivado durante el registro de la compra',
                        1;

                    END;


                    IF @requiere_caja = 1
                    BEGIN

                        SELECT TOP 1
                            @id_caja =
                                id_caja

                        FROM Caja
                            WITH (UPDLOCK, HOLDLOCK)

                        WHERE
                            estado = 'ABIERTA'

                        ORDER BY
                            id_caja DESC;


                        IF @id_caja IS NULL
                        BEGIN

                            THROW 52002,
                            'Debe abrir una caja antes de registrar una compra pagada',
                            1;

                        END;


                        SELECT
                            @saldo_actual =
                                c.saldo_inicial
                                + ISNULL(
                                    SUM(
                                        CASE
                                            WHEN m.tipo_movimiento = 'INGRESO'
                                                THEN m.monto
                                            WHEN m.tipo_movimiento = 'EGRESO'
                                                THEN -m.monto
                                            ELSE 0
                                        END
                                    ),
                                    0
                                )

                        FROM Caja c

                        LEFT JOIN MovimientosCaja m
                            ON m.id_caja =
                                c.id_caja

                        WHERE
                            c.id_caja =
                                @id_caja

                        GROUP BY
                            c.saldo_inicial;


                        IF ISNULL(
                            @saldo_actual,
                            0
                        ) < @total
                        BEGIN

                            THROW 52003,
                            'Saldo insuficiente en caja para registrar esta compra',
                            1;

                        END;

                    END;


                    INSERT INTO Compras
                    (
                        id_proveedor,
                        id_usuario,
                        fecha,
                        subtotal,
                        igv,
                        total,
                        metodo_pago,
                        estado,
                        total_pagado,
                        saldo_pendiente,
                        estado_pago
                    )
                    VALUES
                    (
                        ?,
                        @id_usuario,
                        GETDATE(),
                        ?,
                        ?,
                        @total,
                        @metodo_pago,
                        'REGISTRADA',
                        CASE
                            WHEN @metodo_pago = 'CREDITO'
                                THEN 0
                            ELSE @total
                        END,
                        CASE
                            WHEN @metodo_pago = 'CREDITO'
                                THEN @total
                            ELSE 0
                        END,
                        CASE
                            WHEN @metodo_pago = 'CREDITO'
                                THEN 'PENDIENTE'
                            ELSE 'PAGADO'
                        END
                    );


                    SET @id_compra =
                        SCOPE_IDENTITY();


                    ${detalleSql.join('\n')}


                    IF @requiere_caja = 1
                    BEGIN

                        INSERT INTO MovimientosCaja
                        (
                            id_caja,
                            id_usuario,
                            tipo_movimiento,
                            concepto,
                            monto,
                            fecha,
                            metodo_pago,
                            referencia_tipo,
                            referencia_id
                        )
                        VALUES
                        (
                            @id_caja,
                            @id_usuario,
                            'EGRESO',
                            CONCAT(
                                'COMPRA #',
                                @id_compra,
                                ' - ',
                                @metodo_pago
                            ),
                            @total,
                            GETDATE(),
                            @metodo_pago,
                            'COMPRA',
                            @id_compra
                        );


                        UPDATE Caja

                        SET
                            saldo_final =
                                @saldo_actual
                                - @total

                        WHERE
                            id_caja =
                                @id_caja;

                    END;


                    COMMIT TRANSACTION;


                    SELECT
                        @id_compra
                            AS id_compra;

                END TRY

                BEGIN CATCH

                    IF @@TRANCOUNT > 0
                        ROLLBACK TRANSACTION;

                    THROW;

                END CATCH;
                `,
                parametrosTransaccion
            );


        if (
            !resultadoCompra ||
            resultadoCompra.length === 0
        ) {

            throw new Error(
                'No se pudo obtener el ID de la compra'
            );

        }


        idCompraCreada =
            Number(
                resultadoCompra[0].id_compra
            );


        const productosActualizados =
            await ejecutarConsulta(
                `
                SELECT
                    p.id_producto,
                    p.codigo,
                    p.nombre,
                    p.stock

                FROM Productos p

                INNER JOIN DetalleCompra dc
                    ON dc.id_producto =
                        p.id_producto

                WHERE
                    dc.id_compra = ?
                `,
                [
                    idCompraCreada
                ]
            );


        return res.status(201).json({

            success: true,

            mensaje:
                'Compra registrada correctamente',

            compra: {

                id_compra:
                    idCompraCreada,

                proveedor:
                    proveedores[0].razon_social,

                subtotal:
                    subtotalGeneral,

                igv,

                total,

                estado:
                    'REGISTRADA',

                metodo_pago:
                    metodoPago,

                registrado_en_caja:
                    Boolean(cajaPago),

                productos:
                    productosActualizados

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR REGISTRANDO COMPRA'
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
                'Error al registrar la compra'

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


module.exports = {

    listarCompras,
    obtenerCompra,
    registrarCompra

};
const {
    ejecutarConsulta
} = require('../config/db');

const {
    normalizarMetodoPago,
    requiereCaja,
    asegurarEsquemaPagos
} = require('../services/pagos.service');

const {
    asegurarEsquemaInventario
} = require('../services/inventario.service');

const {
    asegurarEsquemaVentasServicios
} = require('../services/ventas-servicios.service');

const {
    asegurarEsquemaFinanzas
} = require('../services/finanzas.service');


/* =========================================================
   LISTAR VENTAS
   ========================================================= */

async function listarVentas(req, res) {

    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaVentasServicios();
        await asegurarEsquemaFinanzas();

        const buscar =
            String(req.query.buscar || '').trim();

        const texto =
            `%${buscar}%`;


        const ventas =
            await ejecutarConsulta(
                `
                SELECT
                    v.id_venta,
                    v.id_cliente,
                    v.id_cotizacion,
                    v.id_servicio,
                    v.origen,

                    cl.numero_documento,
                    cl.nombres_razon_social AS cliente,

                    v.id_usuario,

                    CONCAT(
                        u.nombres,
                        ' ',
                        u.apellidos
                    ) AS usuario_registro,

                    v.fecha,
                    v.subtotal,
                    v.igv,
                    v.total,
                    v.metodo_pago,
                    v.estado

                FROM Ventas v

                INNER JOIN Clientes cl
                    ON cl.id_cliente =
                    v.id_cliente

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    v.id_usuario

                WHERE
                    CAST(v.id_venta AS VARCHAR(20)) LIKE ?
                    OR ISNULL(
                        CAST(v.id_cotizacion AS VARCHAR(20)),
                        ''
                    ) LIKE ?
                    OR ISNULL(
                        CAST(v.id_servicio AS VARCHAR(20)),
                        ''
                    ) LIKE ?
                    OR cl.numero_documento LIKE ?
                    OR cl.nombres_razon_social LIKE ?
                    OR v.estado LIKE ?

                ORDER BY
                    v.id_venta DESC
                `,
                [
                    texto,
                    texto,
                    texto,
                    texto,
                    texto,
                    texto
                ]
            );


        return res.status(200).json({

            success: true,

            cantidad:
                ventas.length,

            ventas

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR LISTANDO VENTAS'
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
                'Error al obtener las ventas',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


/* =========================================================
   OBTENER VENTA POR ID
   ========================================================= */

async function obtenerVenta(req, res) {

    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaVentasServicios();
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
                    'ID de venta inválido'

            });

        }


        const cabecera =
            await ejecutarConsulta(
                `
                SELECT
                    v.id_venta,
                    v.id_cotizacion,
                    v.id_servicio,
                    v.origen,
                    v.id_cliente,

                    cl.tipo_documento,
                    cl.numero_documento,
                    cl.nombres_razon_social AS cliente,
                    cl.direccion,
                    cl.telefono,
                    cl.correo,

                    v.id_usuario,

                    CONCAT(
                        u.nombres,
                        ' ',
                        u.apellidos
                    ) AS usuario_registro,

                    v.fecha,
                    v.subtotal,
                    v.igv,
                    v.total,
                    v.metodo_pago,
                    v.estado

                FROM Ventas v

                INNER JOIN Clientes cl
                    ON cl.id_cliente =
                    v.id_cliente

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    v.id_usuario

                WHERE
                    v.id_venta = ?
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
                    'Venta no encontrada'

            });

        }


        /*
            No usamos id_detalle para evitar el mismo
            problema que tuvimos con DetalleCotizacion.
        */

        const detalle =
            await ejecutarConsulta(
                `
                SELECT
                    1 AS orden_tipo,
                    'PRODUCTO' AS tipo_item,
                    dv.id_venta,
                    dv.id_producto,
                    CAST(NULL AS INT) AS id_servicio,
                    p.codigo,
                    p.nombre AS producto,
                    'NIU' AS unidad_medida,
                    CAST(dv.cantidad AS DECIMAL(12,2)) AS cantidad,
                    dv.precio_unitario,
                    dv.subtotal
                FROM DetalleVenta dv
                INNER JOIN Productos p
                    ON p.id_producto = dv.id_producto
                WHERE dv.id_venta = ?

                UNION ALL

                SELECT
                    2 AS orden_tipo,
                    'SERVICIO' AS tipo_item,
                    dvs.id_venta,
                    CAST(NULL AS INT) AS id_producto,
                    dvs.id_servicio,
                    CONCAT('SERV-', ISNULL(CAST(dvs.id_servicio AS VARCHAR(20)), 'GENERAL')) AS codigo,
                    dvs.descripcion AS producto,
                    dvs.unidad_medida,
                    dvs.cantidad,
                    dvs.precio_unitario,
                    dvs.subtotal
                FROM DetalleVentaServicio dvs
                WHERE dvs.id_venta = ?

                ORDER BY
                    orden_tipo ASC,
                    producto ASC
                `,
                [
                    id,
                    id
                ]
            );


        return res.status(200).json({

            success: true,

            venta: {

                ...cabecera[0],

                detalle

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR OBTENIENDO VENTA'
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
                'Error al obtener la venta',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


/* =========================================================
   CREAR VENTA DESDE COTIZACIÓN
   ========================================================= */

async function crearVentaDesdeCotizacion(
    req,
    res
) {

    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaVentasServicios();
        await asegurarEsquemaFinanzas();


        const idCotizacion =
            Number(req.params.id);


        const idUsuario =
            Number(
                req.usuario.id_usuario
            );


        const metodoPago =
            normalizarMetodoPago(
                req.body?.metodo_pago
            );


        if (
            !Number.isInteger(idCotizacion) ||
            idCotizacion <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de cotización inválido'

            });

        }


        if (
            !metodoPago
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Método de pago inválido'

            });

        }


        /* =================================================
           VERIFICAR SI YA EXISTE LA VENTA
           ================================================= */

        const ventaExistente =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    v.id_venta,
                    v.id_cotizacion,
                    v.id_cliente,
                    v.subtotal,
                    v.igv,
                    v.total,
                    v.metodo_pago,
                    v.estado,
                    v.total_pagado,
                    v.saldo_pendiente,
                    v.fecha_vencimiento,
                    v.estado_pago,
                    v.total_pagado,
                    v.saldo_pendiente,
                    v.fecha_vencimiento,
                    v.estado_pago,
                    cl.nombres_razon_social AS cliente

                FROM Ventas v

                INNER JOIN Clientes cl
                    ON cl.id_cliente = v.id_cliente

                WHERE
                    v.id_cotizacion = ?
                `,
                [
                    idCotizacion
                ]
            );


        if (
            ventaExistente.length > 0
        ) {

            const venta =
                ventaExistente[0];


            const productos =
                await ejecutarConsulta(
                    `
                    SELECT
                        p.id_producto,
                        p.codigo,
                        p.nombre,
                        p.stock

                    FROM Productos p

                    INNER JOIN DetalleVenta dv
                        ON dv.id_producto = p.id_producto

                    WHERE
                        dv.id_venta = ?
                    `,
                    [
                        venta.id_venta
                    ]
                );


            return res.status(200).json({

                success: true,

                mensaje:
                    'La cotización ya fue convertida en venta',

                ya_existia: true,

                venta: {

                    ...venta,

                    registrado_en_caja:
                        requiereCaja(
                            String(
                                venta.metodo_pago || 'EFECTIVO'
                            ).toUpperCase()
                        ),

                    productos

                }

            });

        }


        /* =================================================
           OBTENER COTIZACIÓN Y VALIDAR STOCK
           ================================================= */

        const cotizaciones =
            await ejecutarConsulta(
                `
                SELECT
                    c.id_cotizacion,
                    c.id_cliente,
                    c.subtotal,
                    c.igv,
                    c.total,
                    c.estado,
                    cl.nombres_razon_social AS cliente

                FROM Cotizaciones c

                INNER JOIN Clientes cl
                    ON cl.id_cliente = c.id_cliente

                WHERE
                    c.id_cotizacion = ?
                `,
                [
                    idCotizacion
                ]
            );


        if (
            cotizaciones.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cotización no encontrada'

            });

        }


        const cotizacion =
            cotizaciones[0];


        if (
            String(cotizacion.estado)
                .toUpperCase() !== 'APROBADA'
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    `La cotización debe estar APROBADA. Estado actual: ${cotizacion.estado}`

            });

        }


        const detalles =
            await ejecutarConsulta(
                `
                SELECT
                    dc.id_producto,
                    dc.cantidad,
                    dc.precio_unitario,
                    dc.subtotal,
                    p.codigo,
                    p.nombre,
                    p.stock,
                    p.estado

                FROM DetalleCotizacion dc

                INNER JOIN Productos p
                    ON p.id_producto = dc.id_producto

                WHERE
                    dc.id_cotizacion = ?
                `,
                [
                    idCotizacion
                ]
            );


        if (
            detalles.length === 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'La cotización no contiene productos'

            });

        }


        for (
            const detalle
            of detalles
        ) {

            if (
                !detalle.estado
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        `El producto ${detalle.nombre} está desactivado`

                });

            }


            if (
                Number(detalle.stock) <
                Number(detalle.cantidad)
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        `Stock insuficiente para ${detalle.nombre}`,

                    producto:
                        detalle.nombre,

                    stock_disponible:
                        detalle.stock,

                    cantidad_solicitada:
                        detalle.cantidad

                });

            }

        }


        /* =================================================
           TRANSACCIÓN: VENTA + STOCK + CAJA
           ================================================= */

        await ejecutarConsulta(
            `
            SET NOCOUNT ON;
            SET XACT_ABORT ON;

            BEGIN TRY

                BEGIN TRANSACTION;

                DECLARE @id_cotizacion INT = ?;
                DECLARE @id_usuario INT = ?;
                DECLARE @metodo_pago VARCHAR(30) = ?;
                DECLARE @id_venta INT;
                DECLARE @id_caja INT;
                DECLARE @total_venta DECIMAL(12,2);
                DECLARE @saldo_actual DECIMAL(12,2);


                IF NOT EXISTS
                (
                    SELECT 1
                    FROM Cotizaciones WITH (UPDLOCK, HOLDLOCK)
                    WHERE id_cotizacion = @id_cotizacion
                      AND estado = 'APROBADA'
                      AND
                      (
                          fecha_vencimiento IS NULL
                          OR CAST(fecha_vencimiento AS DATE) >= CAST(GETDATE() AS DATE)
                      )
                )
                BEGIN
                    THROW 50001,
                    'La cotizacion no esta aprobada o se encuentra vencida',
                    1;
                END;


                IF EXISTS
                (
                    SELECT 1
                    FROM Ventas WITH (UPDLOCK, HOLDLOCK)
                    WHERE id_cotizacion = @id_cotizacion
                )
                BEGIN
                    THROW 50002,
                    'La cotizacion ya tiene una venta',
                    1;
                END;


                -- Mantener bloqueadas las filas de productos hasta el COMMIT.
                DECLARE @stock_guard DECIMAL(38,0);
                SELECT @stock_guard = SUM(CONVERT(DECIMAL(38,0), p.stock))
                FROM DetalleCotizacion dc WITH (HOLDLOCK)
                INNER JOIN Productos p WITH (UPDLOCK, HOLDLOCK) ON p.id_producto = dc.id_producto
                WHERE dc.id_cotizacion = @id_cotizacion;

                IF EXISTS
                (
                    SELECT 1
                    FROM DetalleCotizacion dc WITH (HOLDLOCK)
                    INNER JOIN Productos p WITH (UPDLOCK, HOLDLOCK)
                        ON p.id_producto = dc.id_producto
                    WHERE dc.id_cotizacion = @id_cotizacion
                      AND
                      (
                          p.stock < dc.cantidad
                          OR p.estado = 0
                      )
                )
                BEGIN
                    THROW 50003,
                    'Stock insuficiente o producto inactivo',
                    1;
                END;


                IF NOT EXISTS (SELECT 1 FROM DetalleCotizacion WITH (HOLDLOCK) WHERE id_cotizacion=@id_cotizacion)
                    THROW 50003, 'Cotizacion sin productos', 1;
                IF EXISTS (SELECT id_producto FROM DetalleCotizacion WITH (HOLDLOCK) WHERE id_cotizacion=@id_cotizacion GROUP BY id_producto HAVING COUNT(*)>1)
                    THROW 50003, 'Detalle duplicado; revise la cotizacion', 1;
                IF @metodo_pago <> 'CREDITO'
                BEGIN

                    SELECT TOP 1
                        @id_caja = id_caja
                    FROM Caja WITH (UPDLOCK, HOLDLOCK)
                    WHERE estado = 'ABIERTA'
                    ORDER BY id_caja DESC;


                    IF @id_caja IS NULL
                    BEGIN
                        THROW 50004,
                        'Debe abrir una caja antes de registrar una venta pagada',
                        1;
                    END;

                END;


                INSERT INTO Ventas
                (
                    id_cliente,
                    id_usuario,
                    id_cotizacion,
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
                SELECT
                    id_cliente,
                    @id_usuario,
                    id_cotizacion,
                    GETDATE(),
                    subtotal,
                    igv,
                    total,
                    @metodo_pago,
                    'COMPLETADA',
                    CASE WHEN @metodo_pago='CREDITO' THEN 0 ELSE total END,
                    CASE WHEN @metodo_pago='CREDITO' THEN total ELSE 0 END,
                    CASE WHEN @metodo_pago='CREDITO' THEN 'PENDIENTE' ELSE 'PAGADO' END
                FROM Cotizaciones
                WHERE id_cotizacion = @id_cotizacion;


                SET @id_venta = SCOPE_IDENTITY();


                SELECT
                    @total_venta = total
                FROM Ventas
                WHERE id_venta = @id_venta;


                INSERT INTO DetalleVenta
                (
                    id_venta,
                    id_producto,
                    cantidad,
                    precio_unitario,
                    subtotal
                )
                SELECT
                    @id_venta,
                    id_producto,
                    cantidad,
                    precio_unitario,
                    subtotal
                FROM DetalleCotizacion
                WHERE id_cotizacion = @id_cotizacion;


                UPDATE p
                SET
                    p.stock =
                        p.stock - dc.cantidad
                FROM Productos p
                INNER JOIN DetalleCotizacion dc
                    ON dc.id_producto = p.id_producto
                WHERE dc.id_cotizacion = @id_cotizacion;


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
                SELECT
                    dc.id_producto,
                    @id_usuario,
                    'SALIDA_VENTA',
                    dc.cantidad,
                    p.stock + dc.cantidad,
                    p.stock,
                    'VENTA',
                    @id_venta,
                    CONCAT(
                        'Salida por venta #',
                        @id_venta
                    ),
                    GETDATE()
                FROM DetalleCotizacion dc
                INNER JOIN Productos p
                    ON p.id_producto = dc.id_producto
                WHERE dc.id_cotizacion = @id_cotizacion;


                UPDATE Cotizaciones
                SET estado = 'VENDIDA'
                WHERE id_cotizacion = @id_cotizacion;


                IF @metodo_pago <> 'CREDITO'
                BEGIN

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
                        ON m.id_caja = c.id_caja
                    WHERE c.id_caja = @id_caja
                    GROUP BY c.saldo_inicial;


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
                        'INGRESO',
                        CONCAT(
                            'VENTA #',
                            @id_venta,
                            ' - ',
                            @metodo_pago
                        ),
                        @total_venta,
                        GETDATE(),
                        @metodo_pago,
                        'VENTA',
                        @id_venta
                    );


                    UPDATE Caja
                    SET saldo_final =
                        @saldo_actual + @total_venta
                    WHERE id_caja = @id_caja;

                END;


                COMMIT TRANSACTION;

            END TRY

            BEGIN CATCH

                IF @@TRANCOUNT > 0
                    ROLLBACK TRANSACTION;

                THROW;

            END CATCH;
            `,
            [
                idCotizacion,
                idUsuario,
                metodoPago
            ]
        );


        const ventaCreada =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    v.id_venta,
                    v.id_cotizacion,
                    v.id_cliente,
                    v.subtotal,
                    v.igv,
                    v.total,
                    v.metodo_pago,
                    v.estado,
                    cl.nombres_razon_social AS cliente

                FROM Ventas v

                INNER JOIN Clientes cl
                    ON cl.id_cliente = v.id_cliente

                WHERE
                    v.id_cotizacion = ?

                ORDER BY
                    v.id_venta DESC
                `,
                [
                    idCotizacion
                ]
            );


        if (
            ventaCreada.length === 0
        ) {

            throw new Error(
                'La transacción terminó pero no se encontró la venta'
            );

        }


        const venta =
            ventaCreada[0];


        const productosActualizados =
            await ejecutarConsulta(
                `
                SELECT
                    p.id_producto,
                    p.codigo,
                    p.nombre,
                    p.stock

                FROM Productos p

                INNER JOIN DetalleVenta dv
                    ON dv.id_producto = p.id_producto

                WHERE
                    dv.id_venta = ?
                `,
                [
                    venta.id_venta
                ]
            );


        return res.status(201).json({

            success: true,

            mensaje:
                requiereCaja(metodoPago)
                    ? 'Venta registrada y movimiento de caja generado correctamente'
                    : 'Venta registrada a crédito correctamente',

            ya_existia: false,

            venta: {

                ...venta,

                registrado_en_caja:
                    requiereCaja(metodoPago),

                productos:
                    productosActualizados

            }

        });


    } catch (error) {

        console.error(
            '❌ ERROR CREANDO VENTA',
            error
        );


        const mensaje =
            String(
                error?.message || ''
            );


        if (
            mensaje.includes(
                'Debe abrir una caja'
            )
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Debe abrir una caja antes de registrar una venta pagada. Si la operación es al crédito, seleccione CREDITO.'

            });

        }


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al registrar la venta'

        });

    }

}


/* =========================================================
   CREAR VENTA DESDE SERVICIO TÉCNICO
   Servicio finalizado -> Venta -> Caja -> Inventario
   ========================================================= */

async function crearVentaDesdeServicio(
    req,
    res
) {

    try {

        await asegurarEsquemaPagos();
        await asegurarEsquemaInventario();
        await asegurarEsquemaVentasServicios();
        await asegurarEsquemaFinanzas();

        const idServicio = Number(req.params.id);
        const idUsuario = Number(req.usuario.id_usuario);
        const metodoPago = normalizarMetodoPago(req.body?.metodo_pago);
        const precioServicio = Number(req.body?.precio_servicio);
        const descripcionFacturable = String(req.body?.descripcion_facturable || '').trim();
        const productosEntrada = Array.isArray(req.body?.productos)
            ? req.body.productos
            : [];

        if (!Number.isInteger(idServicio) || idServicio <= 0) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de servicio inválido'
            });
        }

        if (!metodoPago) {
            return res.status(400).json({
                success: false,
                mensaje: 'Método de pago inválido'
            });
        }

        if (
            !Number.isFinite(precioServicio) ||
            precioServicio <= 0 ||
            precioServicio > 99999999
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'El valor del servicio sin IGV debe ser mayor a 0'
            });
        }

        if (productosEntrada.length > 50) {
            return res.status(400).json({
                success: false,
                mensaje: 'No se permiten más de 50 productos adicionales por servicio'
            });
        }

        const ids = new Set();
        const productos = [];

        for (const item of productosEntrada) {
            const idProducto = Number(item?.id_producto);
            const cantidad = Number(item?.cantidad);

            if (
                !Number.isInteger(idProducto) ||
                idProducto <= 0 ||
                !Number.isInteger(cantidad) ||
                cantidad <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    mensaje: 'Existe un producto adicional inválido'
                });
            }

            if (ids.has(idProducto)) {
                return res.status(400).json({
                    success: false,
                    mensaje: `El producto ${idProducto} está repetido`
                });
            }

            ids.add(idProducto);
            productos.push({
                id_producto: idProducto,
                cantidad
            });
        }

        /* Idempotencia: un servicio solo puede originar una venta. */
        const existente = await ejecutarConsulta(
            `
            SELECT TOP 1
                v.id_venta,
                v.id_servicio,
                v.id_cliente,
                v.subtotal,
                v.igv,
                v.total,
                v.metodo_pago,
                v.estado,
                v.origen,
                c.nombres_razon_social AS cliente
            FROM Ventas v
            INNER JOIN Clientes c
                ON c.id_cliente = v.id_cliente
            WHERE v.id_servicio = ?
            `,
            [idServicio]
        );

        if (existente.length) {
            return res.status(200).json({
                success: true,
                ya_existia: true,
                mensaje: 'El servicio ya tiene una venta asociada',
                venta: existente[0]
            });
        }

        const valoresItems = productos.length
            ? productos.map(() => '(?, ?)').join(', ')
            : '';

        const parametrosItems = productos.flatMap(item => [
            item.id_producto,
            item.cantidad
        ]);

        const insercionItems = productos.length
            ? `INSERT INTO @items (id_producto, cantidad) VALUES ${valoresItems};`
            : '';

        await ejecutarConsulta(
            `
            SET NOCOUNT ON;
            SET XACT_ABORT ON;

            DECLARE @id_servicio INT = ?;
            DECLARE @id_usuario INT = ?;
            DECLARE @metodo_pago VARCHAR(30) = ?;
            DECLARE @precio_servicio DECIMAL(12,2) = ?;
            DECLARE @descripcion_facturable VARCHAR(1000) = NULLIF(LTRIM(RTRIM(?)), '');

            DECLARE @id_cliente INT;
            DECLARE @estado_servicio VARCHAR(30);
            DECLARE @descripcion_servicio VARCHAR(1000);
            DECLARE @id_venta INT;
            DECLARE @id_caja INT;
            DECLARE @subtotal_productos DECIMAL(12,2) = 0;
            DECLARE @subtotal_total DECIMAL(12,2) = 0;
            DECLARE @igv DECIMAL(12,2) = 0;
            DECLARE @total DECIMAL(12,2) = 0;
            DECLARE @saldo_actual DECIMAL(12,2) = 0;

            DECLARE @items TABLE (
                id_producto INT NOT NULL PRIMARY KEY,
                cantidad INT NOT NULL
            );

            ${insercionItems}

            BEGIN TRY
                BEGIN TRANSACTION;

                SELECT
                    @id_cliente = s.id_cliente,
                    @estado_servicio = UPPER(LTRIM(RTRIM(s.estado))),
                    @descripcion_servicio = s.descripcion
                FROM Servicios s WITH (UPDLOCK, HOLDLOCK)
                WHERE s.id_servicio = @id_servicio;

                IF @id_cliente IS NULL
                    THROW 52001, 'Servicio no encontrado', 1;

                IF @estado_servicio <> 'FINALIZADO'
                    THROW 52002, 'Solo se puede cobrar un servicio FINALIZADO', 1;

                IF EXISTS (
                    SELECT 1
                    FROM Ventas WITH (UPDLOCK, HOLDLOCK)
                    WHERE id_servicio = @id_servicio
                )
                    THROW 52003, 'El servicio ya tiene una venta asociada', 1;

                DECLARE @stock_guard DECIMAL(38,0);
                SELECT @stock_guard = SUM(CONVERT(DECIMAL(38,0), p.stock))
                FROM @items i INNER JOIN Productos p WITH (UPDLOCK, HOLDLOCK) ON p.id_producto=i.id_producto;

                IF EXISTS (
                    SELECT 1
                    FROM @items i
                    LEFT JOIN Productos p WITH (UPDLOCK, HOLDLOCK)
                        ON p.id_producto = i.id_producto
                    WHERE p.id_producto IS NULL
                       OR p.estado = 0
                )
                    THROW 52004, 'Uno de los productos adicionales no existe o está inactivo', 1;

                IF EXISTS (
                    SELECT 1
                    FROM @items i
                    INNER JOIN Productos p WITH (UPDLOCK, HOLDLOCK)
                        ON p.id_producto = i.id_producto
                    WHERE p.stock < i.cantidad
                )
                    THROW 52005, 'Stock insuficiente para uno de los productos adicionales', 1;

                SELECT
                    @subtotal_productos = ISNULL(
                        SUM(
                            ROUND(
                                CAST(p.precio AS DECIMAL(12,2)) * i.cantidad,
                                2
                            )
                        ),
                        0
                    )
                FROM @items i
                INNER JOIN Productos p
                    ON p.id_producto = i.id_producto;

                SET @subtotal_total = ROUND(@precio_servicio + @subtotal_productos, 2);
                SET @igv = ROUND(@subtotal_total * 0.18, 2);
                SET @total = ROUND(@subtotal_total + @igv, 2);

                IF @metodo_pago <> 'CREDITO'
                BEGIN
                    SELECT TOP 1
                        @id_caja = id_caja
                    FROM Caja WITH (UPDLOCK, HOLDLOCK)
                    WHERE estado = 'ABIERTA'
                    ORDER BY id_caja DESC;

                    IF @id_caja IS NULL
                        THROW 52006, 'Debe abrir una caja antes de cobrar el servicio', 1;
                END;

                INSERT INTO Ventas (
                    id_cliente,
                    id_usuario,
                    id_cotizacion,
                    id_servicio,
                    origen,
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
                VALUES (
                    @id_cliente,
                    @id_usuario,
                    NULL,
                    @id_servicio,
                    'SERVICIO',
                    GETDATE(),
                    @subtotal_total,
                    @igv,
                    @total,
                    @metodo_pago,
                    'COMPLETADA',
                    CASE WHEN @metodo_pago='CREDITO' THEN 0 ELSE @total END,
                    CASE WHEN @metodo_pago='CREDITO' THEN @total ELSE 0 END,
                    CASE WHEN @metodo_pago='CREDITO' THEN 'PENDIENTE' ELSE 'PAGADO' END
                );

                SET @id_venta = CAST(SCOPE_IDENTITY() AS INT);

                INSERT INTO DetalleVentaServicio (
                    id_venta,
                    id_servicio,
                    descripcion,
                    cantidad,
                    precio_unitario,
                    subtotal,
                    unidad_medida
                )
                VALUES (
                    @id_venta,
                    @id_servicio,
                    COALESCE(
                        @descripcion_facturable,
                        @descripcion_servicio,
                        CONCAT('Servicio técnico #', @id_servicio)
                    ),
                    1,
                    @precio_servicio,
                    @precio_servicio,
                    'ZZ'
                );

                INSERT INTO DetalleVenta (
                    id_venta,
                    id_producto,
                    cantidad,
                    precio_unitario,
                    subtotal
                )
                SELECT
                    @id_venta,
                    i.id_producto,
                    i.cantidad,
                    p.precio,
                    ROUND(p.precio * i.cantidad, 2)
                FROM @items i
                INNER JOIN Productos p
                    ON p.id_producto = i.id_producto;

                UPDATE p
                SET p.stock = p.stock - i.cantidad
                FROM Productos p
                INNER JOIN @items i
                    ON i.id_producto = p.id_producto;

                INSERT INTO KardexInventario (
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
                SELECT
                    i.id_producto,
                    @id_usuario,
                    'SALIDA_SERVICIO',
                    i.cantidad,
                    p.stock + i.cantidad,
                    p.stock,
                    'SERVICIO',
                    @id_servicio,
                    CONCAT(
                        'Producto utilizado/cobrado en servicio #',
                        @id_servicio,
                        ' / venta #',
                        @id_venta
                    ),
                    GETDATE()
                FROM @items i
                INNER JOIN Productos p
                    ON p.id_producto = i.id_producto;

                IF @metodo_pago <> 'CREDITO'
                BEGIN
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
                        ON m.id_caja = c.id_caja
                    WHERE c.id_caja = @id_caja
                    GROUP BY c.saldo_inicial;

                    INSERT INTO MovimientosCaja (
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
                    VALUES (
                        @id_caja,
                        @id_usuario,
                        'INGRESO',
                        CONCAT(
                            'VENTA SERVICIO #',
                            @id_venta,
                            ' / SERVICIO #',
                            @id_servicio,
                            ' - ',
                            @metodo_pago
                        ),
                        @total,
                        GETDATE(),
                        @metodo_pago,
                        'VENTA',
                        @id_venta
                    );

                    UPDATE Caja
                    SET saldo_final = @saldo_actual + @total
                    WHERE id_caja = @id_caja;
                END;

                COMMIT TRANSACTION;

            END TRY
            BEGIN CATCH
                IF @@TRANCOUNT > 0
                    ROLLBACK TRANSACTION;
                THROW;
            END CATCH;
            `,
            [
                idServicio,
                idUsuario,
                metodoPago,
                Number(precioServicio.toFixed(2)),
                descripcionFacturable,
                ...parametrosItems
            ]
        );

        const ventas = await ejecutarConsulta(
            `
            SELECT TOP 1
                v.id_venta,
                v.id_servicio,
                v.id_cliente,
                v.origen,
                v.subtotal,
                v.igv,
                v.total,
                v.metodo_pago,
                v.estado,
                v.fecha,
                c.nombres_razon_social AS cliente
            FROM Ventas v
            INNER JOIN Clientes c
                ON c.id_cliente = v.id_cliente
            WHERE v.id_servicio = ?
            ORDER BY v.id_venta DESC
            `,
            [idServicio]
        );

        if (!ventas.length) {
            throw new Error(
                'La transacción terminó pero no se encontró la venta del servicio'
            );
        }

        const venta = ventas[0];

        return res.status(201).json({
            success: true,
            ya_existia: false,
            mensaje: requiereCaja(metodoPago)
                ? 'Servicio cobrado, venta registrada y caja actualizada correctamente'
                : 'Servicio registrado como venta a crédito correctamente',
            venta: {
                ...venta,
                registrado_en_caja: requiereCaja(metodoPago)
            }
        });

    } catch (error) {

        console.error(
            '❌ ERROR COBRANDO SERVICIO',
            error
        );

        const mensaje = String(error?.message || '');

        const erroresNegocio = [
            'Servicio no encontrado',
            'Solo se puede cobrar un servicio FINALIZADO',
            'El servicio ya tiene una venta asociada',
            'Uno de los productos adicionales no existe o está inactivo',
            'Stock insuficiente para uno de los productos adicionales',
            'Debe abrir una caja antes de cobrar el servicio'
        ];

        const conocido = erroresNegocio.find(
            texto => mensaje.includes(texto)
        );

        if (conocido) {
            return res.status(
                conocido.includes('ya tiene')
                    ? 409
                    : 400
            ).json({
                success: false,
                mensaje: conocido
            });
        }

        return res.status(500).json({
            success: false,
            mensaje: 'Error al registrar el cobro del servicio'
        });
    }
}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {

    listarVentas,
    obtenerVenta,
    crearVentaDesdeCotizacion,
    crearVentaDesdeServicio

};

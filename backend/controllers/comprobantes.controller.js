const {
    ejecutarConsulta
} = require('../config/db');

const {
    obtenerConfiguracionSUNAT,
    construirXMLUBL,
    hashDocumento,
    enviarComprobanteSUNAT,
    construirPDFBasico
} = require('../services/sunat.service');

const {
    asegurarEsquemaVentasServicios
} = require('../services/ventas-servicios.service');


let inicializacion = null;


function asegurarEsquemaComprobantes() {

    if (!inicializacion) {

        inicializacion = ejecutarConsulta(
            `
            IF OBJECT_ID(N'dbo.ComprobantesElectronicos', N'U') IS NULL
            BEGIN
                CREATE TABLE ComprobantesElectronicos (
                    id_comprobante INT IDENTITY(1,1) PRIMARY KEY,
                    id_venta INT NOT NULL,
                    id_usuario INT NOT NULL,
                    tipo_comprobante VARCHAR(10) NOT NULL,
                    serie VARCHAR(4) NOT NULL,
                    correlativo INT NOT NULL,
                    fecha_emision DATETIME NOT NULL DEFAULT GETDATE(),
                    moneda VARCHAR(3) NOT NULL DEFAULT 'PEN',
                    subtotal DECIMAL(12,2) NOT NULL,
                    igv DECIMAL(12,2) NOT NULL,
                    total DECIMAL(12,2) NOT NULL,
                    estado_sunat VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
                    modo_envio VARCHAR(20) NOT NULL DEFAULT 'SIMULACION',
                    codigo_respuesta VARCHAR(50) NULL,
                    mensaje_respuesta VARCHAR(1200) NULL,
                    ticket VARCHAR(120) NULL,
                    xml_generado NVARCHAR(MAX) NULL,
                    hash_documento VARCHAR(128) NULL,
                    fecha_envio DATETIME NULL,
                    fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),

                    CONSTRAINT FK_ComprobantesElectronicos_Venta
                        FOREIGN KEY (id_venta)
                        REFERENCES Ventas(id_venta),

                    CONSTRAINT FK_ComprobantesElectronicos_Usuario
                        FOREIGN KEY (id_usuario)
                        REFERENCES Usuarios(id_usuario),

                    CONSTRAINT UQ_ComprobantesElectronicos_Venta
                        UNIQUE (id_venta),

                    CONSTRAINT UQ_ComprobantesElectronicos_Numero
                        UNIQUE (tipo_comprobante, serie, correlativo),

                    CONSTRAINT CK_ComprobantesElectronicos_Tipo
                        CHECK (tipo_comprobante IN ('BOLETA', 'FACTURA')),

                    CONSTRAINT CK_ComprobantesElectronicos_Estado
                        CHECK (estado_sunat IN ('PENDIENTE', 'PENDIENTE_RESUMEN', 'EN_RESUMEN', 'ACEPTADO', 'RECHAZADO', 'ERROR')),

                    CONSTRAINT CK_ComprobantesElectronicos_Modo
                        CHECK (modo_envio IN ('SIMULACION', 'BETA', 'PRODUCCION'))
                );

                CREATE INDEX IX_ComprobantesElectronicos_Fecha
                    ON ComprobantesElectronicos(fecha_emision);

                CREATE INDEX IX_ComprobantesElectronicos_Estado
                    ON ComprobantesElectronicos(estado_sunat);
            END;

            IF COL_LENGTH('dbo.ComprobantesElectronicos', 'xml_firmado') IS NULL
                ALTER TABLE dbo.ComprobantesElectronicos ADD xml_firmado NVARCHAR(MAX) NULL;

            IF COL_LENGTH('dbo.ComprobantesElectronicos', 'cdr_xml') IS NULL
                ALTER TABLE dbo.ComprobantesElectronicos ADD cdr_xml NVARCHAR(MAX) NULL;

            IF COL_LENGTH('dbo.ComprobantesElectronicos', 'cdr_zip_base64') IS NULL
                ALTER TABLE dbo.ComprobantesElectronicos ADD cdr_zip_base64 NVARCHAR(MAX) NULL;

            IF COL_LENGTH('dbo.ComprobantesElectronicos', 'nombre_archivo_sunat') IS NULL
                ALTER TABLE dbo.ComprobantesElectronicos ADD nombre_archivo_sunat VARCHAR(180) NULL;

            IF COL_LENGTH('dbo.ComprobantesElectronicos', 'observaciones_sunat') IS NULL
                ALTER TABLE dbo.ComprobantesElectronicos ADD observaciones_sunat NVARCHAR(MAX) NULL;

            IF OBJECT_ID(N'dbo.CK_ComprobantesElectronicos_Estado', N'C') IS NOT NULL
                ALTER TABLE dbo.ComprobantesElectronicos DROP CONSTRAINT CK_ComprobantesElectronicos_Estado;

            ALTER TABLE dbo.ComprobantesElectronicos WITH NOCHECK
            ADD CONSTRAINT CK_ComprobantesElectronicos_Estado
            CHECK (estado_sunat IN ('PENDIENTE','PENDIENTE_RESUMEN','EN_RESUMEN','ACEPTADO','RECHAZADO','ERROR'));

            UPDATE dbo.ComprobantesElectronicos
            SET estado_sunat = 'PENDIENTE_RESUMEN'
            WHERE tipo_comprobante = 'BOLETA'
              AND estado_sunat = 'PENDIENTE';
            `
        )
            .catch(
                error => {
                    inicializacion = null;
                    throw error;
                }
            );

    }

    return inicializacion;

}


function idValido(valor) {

    const id = Number(valor);

    return Number.isInteger(id) && id > 0
        ? id
        : null;

}


function normalizarTipo(valor) {

    const tipo = String(valor || '')
        .trim()
        .toUpperCase();

    return [
        'BOLETA',
        'FACTURA'
    ].includes(tipo)
        ? tipo
        : null;

}


async function obtenerVentaCompleta(idVenta) {

    await asegurarEsquemaVentasServicios();

    const ventas =
        await ejecutarConsulta(
            `
            SELECT
                v.id_venta,
                v.id_cliente,
                v.id_usuario,
                v.id_cotizacion,
                v.fecha,
                v.subtotal,
                v.igv,
                v.total,
                v.metodo_pago,
                v.estado,

                c.tipo_documento,
                c.numero_documento,
                c.nombres_razon_social AS cliente,
                c.direccion,
                c.telefono,
                c.correo

            FROM Ventas v

            INNER JOIN Clientes c
                ON c.id_cliente = v.id_cliente

            WHERE v.id_venta = ?
            `,
            [
                idVenta
            ]
        );


    if (!ventas.length) {
        return null;
    }


    const detalles =
        await ejecutarConsulta(
            `
            SELECT
                1 AS orden_tipo,
                'PRODUCTO' AS tipo_item,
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

            ORDER BY orden_tipo ASC, producto ASC
            `,
            [
                idVenta,
                idVenta
            ]
        );


    return {
        venta:
            ventas[0],
        detalles
    };

}


async function obtenerComprobantePorId(idComprobante) {

    const filas =
        await ejecutarConsulta(
            `
            SELECT
                ce.*,
                CONCAT(
                    ce.serie,
                    '-',
                    RIGHT(
                        '00000000' + CAST(ce.correlativo AS VARCHAR(8)),
                        8
                    )
                ) AS numero_completo,
                c.tipo_documento,
                c.numero_documento,
                c.nombres_razon_social AS cliente,
                c.direccion AS cliente_direccion,
                v.metodo_pago,
                v.estado AS estado_venta,
                CONCAT(u.nombres, ' ', u.apellidos) AS usuario_emision

            FROM ComprobantesElectronicos ce

            INNER JOIN Ventas v
                ON v.id_venta = ce.id_venta

            INNER JOIN Clientes c
                ON c.id_cliente = v.id_cliente

            INNER JOIN Usuarios u
                ON u.id_usuario = ce.id_usuario

            WHERE ce.id_comprobante = ?
            `,
            [
                idComprobante
            ]
        );

    return filas[0] || null;

}


async function listarComprobantes(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const buscar =
            String(req.query.buscar || '')
                .trim();

        const estado =
            String(req.query.estado || '')
                .trim()
                .toUpperCase();

        const texto =
            `%${buscar}%`;


        const filas =
            await ejecutarConsulta(
                `
                SELECT
                    ce.id_comprobante,
                    ce.id_venta,
                    ce.tipo_comprobante,
                    ce.serie,
                    ce.correlativo,
                    CONCAT(
                        ce.serie,
                        '-',
                        RIGHT(
                            '00000000' + CAST(ce.correlativo AS VARCHAR(8)),
                            8
                        )
                    ) AS numero_completo,
                    ce.fecha_emision,
                    ce.subtotal,
                    ce.igv,
                    ce.total,
                    ce.estado_sunat,
                    ce.modo_envio,
                    ce.codigo_respuesta,
                    ce.mensaje_respuesta,
                    ce.ticket,
                    ce.hash_documento,
                    ce.fecha_envio,
                    CASE WHEN ce.cdr_xml IS NULL THEN 0 ELSE 1 END AS tiene_cdr,
                    c.tipo_documento,
                    c.numero_documento,
                    c.nombres_razon_social AS cliente,
                    v.metodo_pago

                FROM ComprobantesElectronicos ce

                INNER JOIN Ventas v
                    ON v.id_venta = ce.id_venta

                INNER JOIN Clientes c
                    ON c.id_cliente = v.id_cliente

                WHERE
                    (
                        ? = ''
                        OR CONCAT(ce.serie, '-', ce.correlativo) LIKE ?
                        OR CAST(ce.id_venta AS VARCHAR(20)) LIKE ?
                        OR c.numero_documento LIKE ?
                        OR c.nombres_razon_social LIKE ?
                        OR ce.tipo_comprobante LIKE ?
                    )
                    AND
                    (
                        ? = ''
                        OR ce.estado_sunat = ?
                    )

                ORDER BY
                    ce.id_comprobante DESC
                `,
                [
                    buscar,
                    texto,
                    texto,
                    texto,
                    texto,
                    texto,
                    estado,
                    estado
                ]
            );


        const resumen =
            filas.reduce(
                (acc, item) => {

                    acc.total += 1;

                    const clave =
                        String(item.estado_sunat || 'PENDIENTE')
                            .toLowerCase();

                    if (['pendiente_resumen', 'en_resumen'].includes(clave)) {
                        acc.pendiente += 1;
                    } else if (
                        Object.prototype.hasOwnProperty.call(
                            acc,
                            clave
                        )
                    ) {
                        acc[clave] += 1;
                    }

                    return acc;

                },
                {
                    total: 0,
                    pendiente: 0,
                    aceptado: 0,
                    rechazado: 0,
                    error: 0
                }
            );


        return res.status(200).json({
            success: true,
            cantidad:
                filas.length,
            resumen,
            configuracion:
                obtenerConfiguracionSUNAT(),
            comprobantes:
                filas
        });

    } catch (error) {

        console.error(
            'Error listando comprobantes:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'Error al obtener los comprobantes electrónicos'
        });

    }

}


async function ventasDisponibles(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const ventas =
            await ejecutarConsulta(
                `
                SELECT TOP 100
                    v.id_venta,
                    v.fecha,
                    v.total,
                    v.metodo_pago,
                    c.tipo_documento,
                    c.numero_documento,
                    c.nombres_razon_social AS cliente

                FROM Ventas v

                INNER JOIN Clientes c
                    ON c.id_cliente = v.id_cliente

                LEFT JOIN ComprobantesElectronicos ce
                    ON ce.id_venta = v.id_venta

                WHERE
                    ce.id_comprobante IS NULL
                    AND v.estado = 'COMPLETADA'

                ORDER BY
                    v.id_venta DESC
                `
            );


        return res.status(200).json({
            success: true,
            cantidad:
                ventas.length,
            ventas
        });

    } catch (error) {

        console.error(
            'Error obteniendo ventas disponibles:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'No se pudieron obtener las ventas disponibles'
        });

    }

}


async function obtenerComprobante(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const id =
            idValido(
                req.params.id
            );

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje:
                    'ID de comprobante inválido'
            });
        }


        const comprobante =
            await obtenerComprobantePorId(
                id
            );

        if (!comprobante) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Comprobante no encontrado'
            });
        }


        const ventaCompleta =
            await obtenerVentaCompleta(
                comprobante.id_venta
            );


        return res.status(200).json({
            success: true,
            configuracion:
                obtenerConfiguracionSUNAT(),
            comprobante,
            detalles:
                ventaCompleta?.detalles || []
        });

    } catch (error) {

        console.error(
            'Error obteniendo comprobante:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'Error al obtener el comprobante'
        });

    }

}


async function emitirComprobante(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const idVenta =
            idValido(
                req.body?.id_venta
            );

        const tipo =
            normalizarTipo(
                req.body?.tipo_comprobante
            );


        if (!idVenta || !tipo) {

            return res.status(400).json({
                success: false,
                mensaje:
                    'Venta y tipo de comprobante son obligatorios'
            });

        }


        const existente =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_comprobante
                FROM ComprobantesElectronicos
                WHERE id_venta = ?
                `,
                [
                    idVenta
                ]
            );


        if (existente.length) {

            return res.status(409).json({
                success: false,
                mensaje:
                    'La venta ya tiene un comprobante electrónico emitido',
                id_comprobante:
                    existente[0].id_comprobante
            });

        }


        const ventaCompleta =
            await obtenerVentaCompleta(
                idVenta
            );


        if (!ventaCompleta) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Venta no encontrada'
            });
        }


        const {
            venta,
            detalles
        } = ventaCompleta;


        if (
            String(venta.estado || '')
                .toUpperCase() !== 'COMPLETADA'
        ) {
            return res.status(400).json({
                success: false,
                mensaje:
                    'Solo se puede emitir comprobante para una venta completada'
            });
        }


        if (!detalles.length) {
            return res.status(400).json({
                success: false,
                mensaje:
                    'La venta no contiene detalle de productos'
            });
        }


        if (
            tipo === 'FACTURA'
            &&
            (
                String(venta.tipo_documento || '')
                    .toUpperCase() !== 'RUC'
                ||
                !/^\d{11}$/.test(
                    String(
                        venta.numero_documento || ''
                    )
                )
            )
        ) {

            return res.status(400).json({
                success: false,
                mensaje:
                    'Para emitir una factura el cliente debe tener un RUC válido de 11 dígitos'
            });

        }


        const config =
            obtenerConfiguracionSUNAT();

        const serie =
            tipo === 'FACTURA'
                ? config.serie_factura
                : config.serie_boleta;


        const idUsuario =
            Number(
                req.usuario.id_usuario
            );


        const insertados =
            await ejecutarConsulta(
                `
                SET NOCOUNT ON;
                SET XACT_ABORT ON;

                BEGIN TRY
                    BEGIN TRANSACTION;

                    DECLARE @tipo VARCHAR(10) = ?;
                    DECLARE @serie VARCHAR(4) = ?;
                    DECLARE @id_venta INT = ?;
                    DECLARE @id_usuario INT = ?;
                    DECLARE @modo VARCHAR(20) = ?;
                    DECLARE @correlativo INT;

                    IF EXISTS (
                        SELECT 1
                        FROM ComprobantesElectronicos WITH (UPDLOCK, HOLDLOCK)
                        WHERE id_venta = @id_venta
                    )
                    BEGIN
                        THROW 51001,
                        'La venta ya tiene comprobante',
                        1;
                    END;

                    SELECT
                        @correlativo =
                            ISNULL(MAX(correlativo), 0) + 1
                    FROM ComprobantesElectronicos WITH (UPDLOCK, HOLDLOCK)
                    WHERE tipo_comprobante = @tipo
                      AND serie = @serie;

                    INSERT INTO ComprobantesElectronicos (
                        id_venta,
                        id_usuario,
                        tipo_comprobante,
                        serie,
                        correlativo,
                        fecha_emision,
                        moneda,
                        subtotal,
                        igv,
                        total,
                        estado_sunat,
                        modo_envio
                    )
                    SELECT
                        v.id_venta,
                        @id_usuario,
                        @tipo,
                        @serie,
                        @correlativo,
                        GETDATE(),
                        'PEN',
                        v.subtotal,
                        v.igv,
                        v.total,
                        CASE WHEN @tipo = 'BOLETA' THEN 'PENDIENTE_RESUMEN' ELSE 'PENDIENTE' END,
                        @modo
                    FROM Ventas v
                    WHERE v.id_venta = @id_venta;

                    DECLARE @id_comprobante INT =
                        CAST(SCOPE_IDENTITY() AS INT);

                    COMMIT TRANSACTION;

                    SELECT
                        id_comprobante,
                        id_venta,
                        tipo_comprobante,
                        serie,
                        correlativo,
                        fecha_emision,
                        subtotal,
                        igv,
                        total,
                        estado_sunat,
                        modo_envio
                    FROM ComprobantesElectronicos
                    WHERE id_comprobante = @id_comprobante;

                END TRY
                BEGIN CATCH
                    IF @@TRANCOUNT > 0
                        ROLLBACK TRANSACTION;
                    THROW;
                END CATCH;
                `,
                [
                    tipo,
                    serie,
                    idVenta,
                    idUsuario,
                    config.modo
                ]
            );


        if (!insertados.length) {
            throw new Error(
                'No se pudo crear el comprobante'
            );
        }


        const comprobante =
            insertados[0];


        const xml =
            construirXMLUBL({
                comprobante,
                venta,
                detalles,
                emisor:
                    config
            });

        const hash =
            hashDocumento(
                xml
            );


        await ejecutarConsulta(
            `
            UPDATE ComprobantesElectronicos
            SET
                xml_generado = ?,
                hash_documento = ?,
                fecha_actualizacion = GETDATE()
            WHERE id_comprobante = ?
            `,
            [
                xml,
                hash,
                comprobante.id_comprobante
            ]
        );


        return res.status(201).json({
            success: true,
            mensaje:
                'Comprobante electrónico generado correctamente',
            advertencia:
                config.modo === 'SIMULACION'
                    ? 'Está en modo SIMULACION. Todavía no se envía a SUNAT real.'
                    : null,
            comprobante: {
                ...comprobante,
                numero_completo:
                    `${serie}-${String(comprobante.correlativo).padStart(8, '0')}`,
                hash_documento:
                    hash
            }
        });

    } catch (error) {

        console.error(
            'Error emitiendo comprobante:',
            error
        );

        const duplicado =
            String(error.message || '')
                .toLowerCase()
                .includes('ya tiene comprobante');

        return res
            .status(
                duplicado
                    ? 409
                    : 500
            )
            .json({
                success: false,
                mensaje:
                    duplicado
                        ? 'La venta ya tiene un comprobante electrónico'
                        : 'No se pudo generar el comprobante electrónico'
            });

    }

}


async function enviarComprobante(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const id =
            idValido(
                req.params.id
            );

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje:
                    'ID de comprobante inválido'
            });
        }


        const comprobante =
            await obtenerComprobantePorId(
                id
            );

        if (!comprobante) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Comprobante no encontrado'
            });
        }


        if (
            comprobante.estado_sunat === 'ACEPTADO'
        ) {
            return res.status(200).json({
                success: true,
                mensaje:
                    'El comprobante ya se encuentra aceptado',
                comprobante
            });
        }

        if (comprobante.tipo_comprobante === 'BOLETA') {
            return res.status(409).json({
                success: false,
                codigo: 'BOLETA_REQUIERE_RESUMEN_DIARIO',
                mensaje:
                    'Las boletas se informan a SUNAT mediante Resumen Diario. Genera y envía el Resumen Diario correspondiente a su fecha de emisión.'
            });
        }


        if (!comprobante.xml_generado) {
            return res.status(409).json({
                success: false,
                mensaje:
                    'El comprobante no tiene XML generado'
            });
        }


        let resultado;

        try {

            resultado =
                await enviarComprobanteSUNAT({
                    comprobante,
                    xml:
                        comprobante.xml_generado
                });

        } catch (sunatError) {

            const status =
                Number(
                    sunatError.status || 500
                );

            await ejecutarConsulta(
                `
                UPDATE ComprobantesElectronicos
                SET
                    estado_sunat = 'ERROR',
                    codigo_respuesta = ?,
                    mensaje_respuesta = ?,
                    fecha_actualizacion = GETDATE()
                WHERE id_comprobante = ?
                `,
                [
                    sunatError.code || 'ERROR_ENVIO',
                    String(sunatError.message || 'Error de envío').slice(0, 1200),
                    id
                ]
            );

            return res.status(status).json({
                success: false,
                mensaje:
                    sunatError.message,
                codigo:
                    sunatError.code || 'ERROR_ENVIO'
            });

        }


        await ejecutarConsulta(
            `
            UPDATE ComprobantesElectronicos
            SET
                estado_sunat = ?,
                modo_envio = ?,
                codigo_respuesta = ?,
                mensaje_respuesta = ?,
                ticket = ?,
                hash_documento = ?,
                xml_firmado = ?,
                cdr_xml = ?,
                cdr_zip_base64 = ?,
                nombre_archivo_sunat = ?,
                observaciones_sunat = ?,
                fecha_envio = GETDATE(),
                fecha_actualizacion = GETDATE()
            WHERE id_comprobante = ?
            `,
            [
                resultado.estado,
                resultado.modo,
                resultado.codigo,
                resultado.mensaje,
                resultado.ticket || null,
                resultado.hash || comprobante.hash_documento,
                resultado.xmlFirmado || null,
                resultado.cdrXml || null,
                resultado.cdrZipBase64 || null,
                resultado.nombreArchivo || null,
                Array.isArray(resultado.observaciones)
                    ? resultado.observaciones.join(' | ')
                    : null,
                id
            ]
        );


        const actualizado =
            await obtenerComprobantePorId(
                id
            );


        return res.status(200).json({
            success: true,
            mensaje:
                resultado.mensaje,
            comprobante:
                actualizado
        });

    } catch (error) {

        console.error(
            'Error enviando comprobante:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'Error al procesar el envío del comprobante'
        });

    }

}


async function descargarXML(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const id =
            idValido(
                req.params.id
            );

        const comprobante =
            id
                ? await obtenerComprobantePorId(id)
                : null;


        if (!comprobante) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Comprobante no encontrado'
            });
        }


        const xmlDescarga =
            comprobante.xml_firmado ||
            comprobante.xml_generado;

        if (!xmlDescarga) {
            return res.status(409).json({
                success: false,
                mensaje:
                    'El comprobante no tiene XML generado'
            });
        }


        const nombre =
            `${comprobante.tipo_comprobante}-${comprobante.numero_completo}.xml`;

        res.setHeader(
            'Content-Type',
            'application/xml; charset=utf-8'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${nombre}"`
        );

        return res.send(
            xmlDescarga
        );

    } catch (error) {

        console.error(
            'Error descargando XML:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'No se pudo generar la descarga XML'
        });

    }

}


async function descargarCDR(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const id =
            idValido(
                req.params.id
            );

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje:
                    'ID de comprobante inválido'
            });
        }

        const comprobante =
            await obtenerComprobantePorId(
                id
            );

        if (!comprobante) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Comprobante no encontrado'
            });
        }

        if (!comprobante.cdr_zip_base64) {
            return res.status(409).json({
                success: false,
                mensaje:
                    'SUNAT todavía no ha devuelto un CDR para este comprobante'
            });
        }

        const nombreBase =
            comprobante.nombre_archivo_sunat
                ? String(comprobante.nombre_archivo_sunat).replace(/\.zip$/i, '')
                : `${comprobante.tipo_comprobante}-${comprobante.numero_completo}`;

        res.setHeader(
            'Content-Type',
            'application/zip'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="R-${nombreBase}.zip"`
        );

        return res.end(
            Buffer.from(
                comprobante.cdr_zip_base64,
                'base64'
            )
        );

    } catch (error) {

        console.error(
            'Error descargando CDR:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'No se pudo descargar el CDR'
        });

    }

}


async function descargarPDF(req, res) {

    try {

        await asegurarEsquemaComprobantes();

        const id =
            idValido(
                req.params.id
            );

        const comprobante =
            id
                ? await obtenerComprobantePorId(id)
                : null;


        if (!comprobante) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Comprobante no encontrado'
            });
        }


        const ventaCompleta =
            await obtenerVentaCompleta(
                comprobante.id_venta
            );


        if (!ventaCompleta) {
            return res.status(404).json({
                success: false,
                mensaje:
                    'Venta asociada no encontrada'
            });
        }


        const pdf =
            construirPDFBasico({
                comprobante,
                venta:
                    ventaCompleta.venta,
                detalles:
                    ventaCompleta.detalles,
                emisor:
                    obtenerConfiguracionSUNAT()
            });


        const nombre =
            `${comprobante.tipo_comprobante}-${comprobante.numero_completo}.pdf`;

        res.setHeader(
            'Content-Type',
            'application/pdf'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${nombre}"`
        );

        return res.end(
            pdf
        );

    } catch (error) {

        console.error(
            'Error descargando PDF:',
            error
        );

        return res.status(500).json({
            success: false,
            mensaje:
                'No se pudo generar el PDF del comprobante'
        });

    }

}


async function configuracionSUNAT(req, res) {

    return res.status(200).json({
        success: true,
        configuracion:
            obtenerConfiguracionSUNAT(),
        nota:
            'Integración oficial SEE - Del Contribuyente. BETA usa el servicio oficial de pruebas; PRODUCCION tiene efecto tributario real.'
    });

}


module.exports = {
    asegurarEsquemaComprobantes,
    listarComprobantes,
    ventasDisponibles,
    obtenerComprobante,
    emitirComprobante,
    enviarComprobante,
    descargarXML,
    descargarCDR,
    descargarPDF,
    configuracionSUNAT
};

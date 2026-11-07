require('dotenv').config();

const {
    ejecutarConsulta
} = require('../config/db');

const {
    asegurarEsquemaVentasServicios
} = require('../services/ventas-servicios.service');

const {
    asegurarEsquemaFinanzas
} = require('../services/finanzas.service');

const {
    asegurarEsquemaAbastecimiento
} = require('../services/abastecimiento.service');

const {
    asegurarEsquemaAlmacen
} = require('../services/almacen.service');

const {
    asegurarEsquemaGRE
} = require('../services/gre-schema.service');


async function existeColumna(tabla, columna) {

    const filas = await ejecutarConsulta(
        `
        SELECT
            CASE
                WHEN COL_LENGTH(?, ?) IS NULL THEN 0
                ELSE 1
            END AS existe
        `,
        [
            `dbo.${tabla}`,
            columna
        ]
    );

    return Number(filas?.[0]?.existe || 0) === 1;
}


async function existeTabla(tabla) {

    const filas = await ejecutarConsulta(
        `
        SELECT
            CASE
                WHEN OBJECT_ID(?, 'U') IS NULL THEN 0
                ELSE 1
            END AS existe
        `,
        [
            `dbo.${tabla}`
        ]
    );

    return Number(filas?.[0]?.existe || 0) === 1;
}


async function ejecutarPaso(nombre, fn) {

    process.stdout.write(`• ${nombre}... `);

    try {
        await fn();
        console.log('OK');
    } catch (error) {
        console.log('ERROR');
        throw error;
    }
}


async function migrar() {

    console.log('');
    console.log('==============================================');
    console.log(' DMV SUMINISTROS E INGENIERÍA - APF3');
    console.log(' MIGRACIÓN / REPARACIÓN DE BASE DE DATOS');
    console.log('==============================================');
    console.log('');


    await ejecutarPaso(
        'Verificar columna Ventas.metodo_pago',
        async () => {

            const existe = await existeColumna(
                'Ventas',
                'metodo_pago'
            );

            if (!existe) {
                await ejecutarConsulta(
                    `
                    ALTER TABLE dbo.Ventas
                    ADD metodo_pago VARCHAR(30) NULL
                    `
                );
            }

            await ejecutarConsulta(
                `
                UPDATE dbo.Ventas
                SET metodo_pago = 'EFECTIVO'
                WHERE metodo_pago IS NULL
                   OR LTRIM(RTRIM(metodo_pago)) = ''
                `
            );

            await ejecutarConsulta(
                `
                IF NOT EXISTS (
                    SELECT 1
                    FROM sys.default_constraints dc
                    INNER JOIN sys.columns c
                        ON c.default_object_id = dc.object_id
                    INNER JOIN sys.tables t
                        ON t.object_id = c.object_id
                    INNER JOIN sys.schemas s
                        ON s.schema_id = t.schema_id
                    WHERE s.name = 'dbo'
                      AND t.name = 'Ventas'
                      AND c.name = 'metodo_pago'
                )
                BEGIN
                    ALTER TABLE dbo.Ventas
                    ADD CONSTRAINT DF_Ventas_MetodoPago
                    DEFAULT 'EFECTIVO' FOR metodo_pago;
                END
                `
            );
        }
    );


    await ejecutarPaso(
        'Verificar columna Compras.metodo_pago',
        async () => {

            const existe = await existeColumna(
                'Compras',
                'metodo_pago'
            );

            if (!existe) {
                await ejecutarConsulta(
                    `
                    ALTER TABLE dbo.Compras
                    ADD metodo_pago VARCHAR(30) NULL
                    `
                );
            }

            await ejecutarConsulta(
                `
                UPDATE dbo.Compras
                SET metodo_pago = 'EFECTIVO'
                WHERE metodo_pago IS NULL
                   OR LTRIM(RTRIM(metodo_pago)) = ''
                `
            );

            await ejecutarConsulta(
                `
                IF NOT EXISTS (
                    SELECT 1
                    FROM sys.default_constraints dc
                    INNER JOIN sys.columns c
                        ON c.default_object_id = dc.object_id
                    INNER JOIN sys.tables t
                        ON t.object_id = c.object_id
                    INNER JOIN sys.schemas s
                        ON s.schema_id = t.schema_id
                    WHERE s.name = 'dbo'
                      AND t.name = 'Compras'
                      AND c.name = 'metodo_pago'
                )
                BEGIN
                    ALTER TABLE dbo.Compras
                    ADD CONSTRAINT DF_Compras_MetodoPago
                    DEFAULT 'EFECTIVO' FOR metodo_pago;
                END
                `
            );
        }
    );


    await ejecutarPaso(
        'Verificar tabla ComprobantesElectronicos',
        async () => {

            const existe = await existeTabla(
                'ComprobantesElectronicos'
            );

            if (!existe) {

                await ejecutarConsulta(
                    `
                    CREATE TABLE dbo.ComprobantesElectronicos (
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
                            REFERENCES dbo.Ventas(id_venta),

                        CONSTRAINT FK_ComprobantesElectronicos_Usuario
                            FOREIGN KEY (id_usuario)
                            REFERENCES dbo.Usuarios(id_usuario),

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
                    )
                    `
                );
            }

            await ejecutarConsulta(
                `
                IF NOT EXISTS (
                    SELECT 1
                    FROM sys.indexes
                    WHERE object_id = OBJECT_ID('dbo.ComprobantesElectronicos')
                      AND name = 'IX_ComprobantesElectronicos_Fecha'
                )
                BEGIN
                    CREATE INDEX IX_ComprobantesElectronicos_Fecha
                        ON dbo.ComprobantesElectronicos(fecha_emision);
                END
                `
            );

            await ejecutarConsulta(
                `
                IF NOT EXISTS (
                    SELECT 1
                    FROM sys.indexes
                    WHERE object_id = OBJECT_ID('dbo.ComprobantesElectronicos')
                      AND name = 'IX_ComprobantesElectronicos_Estado'
                )
                BEGIN
                    CREATE INDEX IX_ComprobantesElectronicos_Estado
                        ON dbo.ComprobantesElectronicos(estado_sunat);
                END
                `
            );
        }
    );


    await ejecutarPaso(
        'Actualizar estados SUNAT y Resumen Diario',
        async () => {
            await ejecutarConsulta(`
                IF OBJECT_ID(N'dbo.CK_ComprobantesElectronicos_Estado', N'C') IS NOT NULL
                    ALTER TABLE dbo.ComprobantesElectronicos DROP CONSTRAINT CK_ComprobantesElectronicos_Estado;

                ALTER TABLE dbo.ComprobantesElectronicos WITH NOCHECK
                ADD CONSTRAINT CK_ComprobantesElectronicos_Estado
                CHECK (estado_sunat IN ('PENDIENTE','PENDIENTE_RESUMEN','EN_RESUMEN','ACEPTADO','RECHAZADO','ERROR'));

                UPDATE dbo.ComprobantesElectronicos
                SET estado_sunat = 'PENDIENTE_RESUMEN'
                WHERE tipo_comprobante = 'BOLETA'
                  AND estado_sunat = 'PENDIENTE';

                IF OBJECT_ID(N'dbo.ResumenesDiariosSUNAT', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ResumenesDiariosSUNAT (
                        id_resumen INT IDENTITY(1,1) PRIMARY KEY,
                        id_usuario INT NOT NULL,
                        fecha_documentos DATE NOT NULL,
                        fecha_generacion DATETIME NOT NULL DEFAULT GETDATE(),
                        secuencia INT NOT NULL,
                        identificador VARCHAR(40) NOT NULL,
                        nombre_archivo VARCHAR(180) NULL,
                        modo_envio VARCHAR(20) NOT NULL,
                        estado VARCHAR(20) NOT NULL DEFAULT 'GENERADO',
                        ticket VARCHAR(120) NULL,
                        status_code VARCHAR(10) NULL,
                        codigo_respuesta VARCHAR(50) NULL,
                        mensaje_respuesta NVARCHAR(1500) NULL,
                        xml_generado NVARCHAR(MAX) NULL,
                        xml_firmado NVARCHAR(MAX) NULL,
                        hash_documento VARCHAR(128) NULL,
                        cdr_xml NVARCHAR(MAX) NULL,
                        cdr_zip_base64 NVARCHAR(MAX) NULL,
                        intentos_envio INT NOT NULL DEFAULT 0,
                        intentos_consulta INT NOT NULL DEFAULT 0,
                        fecha_envio DATETIME NULL,
                        fecha_ultima_consulta DATETIME NULL,
                        fecha_proxima_consulta DATETIME NULL,
                        fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),
                        CONSTRAINT FK_ResumenesDiariosSUNAT_Usuario
                            FOREIGN KEY (id_usuario) REFERENCES dbo.Usuarios(id_usuario),
                        CONSTRAINT UQ_ResumenesDiariosSUNAT_Identificador UNIQUE (identificador),
                        CONSTRAINT UQ_ResumenesDiariosSUNAT_FechaSecuencia UNIQUE (fecha_documentos, secuencia),
                        CONSTRAINT CK_ResumenesDiariosSUNAT_Estado CHECK (
                            estado IN ('GENERADO','ENVIADO','PROCESANDO','ACEPTADO','RECHAZADO','ERROR')
                        )
                    );
                    CREATE INDEX IX_ResumenesDiariosSUNAT_Fecha ON dbo.ResumenesDiariosSUNAT(fecha_documentos);
                    CREATE INDEX IX_ResumenesDiariosSUNAT_Estado ON dbo.ResumenesDiariosSUNAT(estado);
                END;

                IF OBJECT_ID(N'dbo.ResumenDiarioDetalleSUNAT', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.ResumenDiarioDetalleSUNAT (
                        id_detalle INT IDENTITY(1,1) PRIMARY KEY,
                        id_resumen INT NOT NULL,
                        id_comprobante INT NOT NULL,
                        condition_code CHAR(1) NOT NULL DEFAULT '1',
                        fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),
                        CONSTRAINT FK_ResumenDiarioDetalleSUNAT_Resumen
                            FOREIGN KEY (id_resumen) REFERENCES dbo.ResumenesDiariosSUNAT(id_resumen),
                        CONSTRAINT FK_ResumenDiarioDetalleSUNAT_Comprobante
                            FOREIGN KEY (id_comprobante) REFERENCES dbo.ComprobantesElectronicos(id_comprobante),
                        CONSTRAINT UQ_ResumenDiarioDetalleSUNAT UNIQUE (id_resumen, id_comprobante),
                        CONSTRAINT CK_ResumenDiarioDetalleSUNAT_Condition CHECK (condition_code IN ('1','2','3'))
                    );
                    CREATE INDEX IX_ResumenDiarioDetalleSUNAT_Comprobante
                        ON dbo.ResumenDiarioDetalleSUNAT(id_comprobante);
                END;
            `);
        }
    );


    await ejecutarPaso(
        'Verificar cuentas por cobrar, cuentas por pagar y cuadre de caja',
        async () => {
            await asegurarEsquemaFinanzas();
        }
    );


    await ejecutarPaso(
        'Verificar integración Servicio -> Venta',
        async () => {
            await asegurarEsquemaVentasServicios();
        }
    );


    await ejecutarPaso(
        'Verificar categorías y cotizaciones profesionales',
        async () => {
            const columnas = [
                ['validez_dias', "ALTER TABLE dbo.Cotizaciones ADD validez_dias INT NULL"],
                ['fecha_vencimiento', "ALTER TABLE dbo.Cotizaciones ADD fecha_vencimiento DATE NULL"],
                ['observaciones', "ALTER TABLE dbo.Cotizaciones ADD observaciones NVARCHAR(1000) NULL"],
                ['condiciones_comerciales', "ALTER TABLE dbo.Cotizaciones ADD condiciones_comerciales NVARCHAR(1000) NULL"]
            ];

            for (const [columna, sql] of columnas) {
                if (!(await existeColumna('Cotizaciones', columna))) {
                    await ejecutarConsulta(sql);
                }
            }

            await ejecutarConsulta(`
                UPDATE dbo.Cotizaciones
                SET validez_dias = 15
                WHERE validez_dias IS NULL OR validez_dias < 1;
            `);

            await ejecutarConsulta(`
                UPDATE dbo.Cotizaciones
                SET fecha_vencimiento = DATEADD(DAY, ISNULL(validez_dias,15), CAST(fecha AS DATE))
                WHERE fecha_vencimiento IS NULL;
            `);

            await ejecutarConsulta(`
                UPDATE dbo.Cotizaciones
                SET estado = 'VENCIDA'
                WHERE fecha_vencimiento < CAST(GETDATE() AS DATE)
                  AND estado IN ('PENDIENTE','APROBADA');
            `);

            await ejecutarConsulta(`
                IF NOT EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE object_id = OBJECT_ID('dbo.Cotizaciones')
                      AND name = 'IX_Cotizaciones_VencimientoEstado'
                )
                CREATE INDEX IX_Cotizaciones_VencimientoEstado
                    ON dbo.Cotizaciones(fecha_vencimiento, estado);
            `);
        }
    );


    await ejecutarPaso(
        'Verificar órdenes de compra, recepciones y evaluación de proveedores',
        async () => {
            await asegurarEsquemaAbastecimiento();
        }
    );


    await ejecutarPaso(
        'Verificar almacenes, transferencias, ajustes e inventario físico',
        async () => {
            await asegurarEsquemaAlmacen();
        }
    );


    await ejecutarPaso(
        'Verificar GRE SUNAT REST y documentos de traslado',
        async () => {
            await asegurarEsquemaGRE();
        }
    );


    await ejecutarPaso(
        'Validar esquema final',
        async () => {

            const ventas = await existeColumna(
                'Ventas',
                'metodo_pago'
            );

            const compras = await existeColumna(
                'Compras',
                'metodo_pago'
            );

            const comprobantes = await existeTabla(
                'ComprobantesElectronicos'
            );

            const ventaServicio = await existeColumna(
                'Ventas',
                'id_servicio'
            );

            const detalleServicio = await existeTabla(
                'DetalleVentaServicio'
            );

            const resumenesSunat = await existeTabla(
                'ResumenesDiariosSUNAT'
            );

            const resumenDetalleSunat = await existeTabla(
                'ResumenDiarioDetalleSUNAT'
            );

            const pagosVentas = await existeTabla('PagosVentas');
            const pagosProveedores = await existeTabla('PagosProveedores');
            const estadoPagoVenta = await existeColumna('Ventas', 'estado_pago');
            const estadoPagoCompra = await existeColumna('Compras', 'estado_pago');
            const cotizacionVigencia = await existeColumna('Cotizaciones', 'validez_dias');
            const cotizacionVencimiento = await existeColumna('Cotizaciones', 'fecha_vencimiento');
            const ordenesCompra = await existeTabla('OrdenesCompra');
            const recepcionesCompra = await existeTabla('RecepcionesCompra');
            const evaluacionesProveedor = await existeTabla('EvaluacionesProveedor');
            const compraRecepcion = await existeColumna('Compras', 'id_recepcion_compra');
            const almacenes = await existeTabla('Almacenes');
            const stockAlmacen = await existeTabla('StockAlmacen');
            const transferenciasAlmacen = await existeTabla('TransferenciasAlmacen');
            const ajustesInventario = await existeTabla('AjustesInventario');
            const inventariosFisicos = await existeTabla('InventariosFisicos');
            const guiasRemision = await existeTabla('GuiasRemisionElectronicas');
            const guiaRemisionDetalle = await existeTabla('GuiaRemisionDetalle');
            const almacenUbigeo = await existeColumna('Almacenes', 'ubigeo');

            if (!ventas || !compras || !comprobantes || !ventaServicio || !detalleServicio || !resumenesSunat || !resumenDetalleSunat || !pagosVentas || !pagosProveedores || !estadoPagoVenta || !estadoPagoCompra || !cotizacionVigencia || !cotizacionVencimiento || !ordenesCompra || !recepcionesCompra || !evaluacionesProveedor || !compraRecepcion || !almacenes || !stockAlmacen || !transferenciasAlmacen || !ajustesInventario || !inventariosFisicos || !guiasRemision || !guiaRemisionDetalle || !almacenUbigeo) {
                throw new Error(
                    'La migración terminó pero el esquema requerido todavía está incompleto.'
                );
            }
        }
    );





    await ejecutarPaso(
        'Optimizar historial de clientes y rendimiento técnico',
        async () => {
            const indices = [
                `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.Servicios') AND name='IX_Servicios_TecnicoFechaEstado') CREATE INDEX IX_Servicios_TecnicoFechaEstado ON dbo.Servicios(id_tecnico,fecha_registro,estado);`,
                `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.Ventas') AND name='IX_Ventas_ClienteFecha') CREATE INDEX IX_Ventas_ClienteFecha ON dbo.Ventas(id_cliente,fecha DESC);`,
                `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.Cotizaciones') AND name='IX_Cotizaciones_ClienteFecha') CREATE INDEX IX_Cotizaciones_ClienteFecha ON dbo.Cotizaciones(id_cliente,fecha DESC);`
            ];
            for (const sql of indices) await ejecutarConsulta(sql);
        }
    );

    console.log('');
    console.log('✅ MIGRACIÓN APF3 COMPLETADA');
    console.log('');
    console.log('Ahora puedes ejecutar:');
    console.log('  npm run dev');
    console.log('  npm run validar');
    console.log('');
}


migrar()
    .then(() => process.exit(0))
    .catch(
        error => {
            console.error('');
            console.error('❌ No se pudo completar la migración APF3');
            console.error(error.message || error);
            console.error('');
            process.exit(1);
        }
    );

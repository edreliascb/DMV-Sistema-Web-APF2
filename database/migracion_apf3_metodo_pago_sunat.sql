USE DMV_APF2_DB;
GO

IF COL_LENGTH('dbo.Ventas', 'metodo_pago') IS NULL
BEGIN
    ALTER TABLE dbo.Ventas
    ADD metodo_pago VARCHAR(30) NULL;
END;
GO

UPDATE dbo.Ventas
SET metodo_pago = 'EFECTIVO'
WHERE metodo_pago IS NULL
   OR LTRIM(RTRIM(metodo_pago)) = '';
GO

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
END;
GO

IF COL_LENGTH('dbo.Compras', 'metodo_pago') IS NULL
BEGIN
    ALTER TABLE dbo.Compras
    ADD metodo_pago VARCHAR(30) NULL;
END;
GO

UPDATE dbo.Compras
SET metodo_pago = 'EFECTIVO'
WHERE metodo_pago IS NULL
   OR LTRIM(RTRIM(metodo_pago)) = '';
GO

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
END;
GO

IF OBJECT_ID(N'dbo.ComprobantesElectronicos', N'U') IS NULL
BEGIN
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
            CHECK (estado_sunat IN ('PENDIENTE', 'ACEPTADO', 'RECHAZADO', 'ERROR')),

        CONSTRAINT CK_ComprobantesElectronicos_Modo
            CHECK (modo_envio IN ('SIMULACION', 'BETA', 'PRODUCCION'))
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE object_id = OBJECT_ID('dbo.ComprobantesElectronicos')
      AND name = 'IX_ComprobantesElectronicos_Fecha'
)
BEGIN
    CREATE INDEX IX_ComprobantesElectronicos_Fecha
        ON dbo.ComprobantesElectronicos(fecha_emision);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE object_id = OBJECT_ID('dbo.ComprobantesElectronicos')
      AND name = 'IX_ComprobantesElectronicos_Estado'
)
BEGIN
    CREATE INDEX IX_ComprobantesElectronicos_Estado
        ON dbo.ComprobantesElectronicos(estado_sunat);
END;
GO

SELECT
    COL_LENGTH('dbo.Ventas', 'metodo_pago') AS ventas_metodo_pago,
    COL_LENGTH('dbo.Compras', 'metodo_pago') AS compras_metodo_pago,
    OBJECT_ID('dbo.ComprobantesElectronicos', 'U') AS comprobantes_tabla;
GO

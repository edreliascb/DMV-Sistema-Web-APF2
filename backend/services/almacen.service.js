const { ejecutarConsulta } = require('../config/db');

let esquemaAlmacenListo = false;

async function asegurarEsquemaAlmacen() {
    if (esquemaAlmacenListo) return;

    await ejecutarConsulta(`
        IF OBJECT_ID(N'dbo.Almacenes', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.Almacenes (
                id_almacen INT IDENTITY(1,1) PRIMARY KEY,
                codigo VARCHAR(20) NOT NULL,
                nombre NVARCHAR(120) NOT NULL,
                direccion NVARCHAR(250) NULL,
                es_principal BIT NOT NULL CONSTRAINT DF_Almacenes_Principal DEFAULT 0,
                estado BIT NOT NULL CONSTRAINT DF_Almacenes_Estado DEFAULT 1,
                fecha_registro DATETIME NOT NULL CONSTRAINT DF_Almacenes_Fecha DEFAULT GETDATE(),
                CONSTRAINT UQ_Almacenes_Codigo UNIQUE (codigo)
            );
            CREATE UNIQUE INDEX UX_Almacenes_Principal
                ON dbo.Almacenes(es_principal)
                WHERE es_principal = 1;
        END;

        IF NOT EXISTS (SELECT 1 FROM dbo.Almacenes WHERE es_principal = 1)
        BEGIN
            INSERT INTO dbo.Almacenes(codigo,nombre,direccion,es_principal,estado)
            VALUES('PRINCIPAL','Almacén Principal','DMV Suministros e Ingeniería',1,1);
        END;

        IF OBJECT_ID(N'dbo.StockAlmacen', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.StockAlmacen (
                id_almacen INT NOT NULL,
                id_producto INT NOT NULL,
                stock INT NOT NULL CONSTRAINT DF_StockAlmacen_Stock DEFAULT 0,
                fecha_actualizacion DATETIME NOT NULL CONSTRAINT DF_StockAlmacen_Fecha DEFAULT GETDATE(),
                CONSTRAINT PK_StockAlmacen PRIMARY KEY (id_almacen,id_producto),
                CONSTRAINT FK_StockAlmacen_Almacen FOREIGN KEY (id_almacen) REFERENCES dbo.Almacenes(id_almacen),
                CONSTRAINT FK_StockAlmacen_Producto FOREIGN KEY (id_producto) REFERENCES dbo.Productos(id_producto),
                CONSTRAINT CK_StockAlmacen_Stock CHECK (stock >= 0)
            );
            CREATE INDEX IX_StockAlmacen_Producto ON dbo.StockAlmacen(id_producto,id_almacen);
        END;

        DECLARE @principal INT = (SELECT TOP 1 id_almacen FROM dbo.Almacenes WHERE es_principal = 1);
        INSERT INTO dbo.StockAlmacen(id_almacen,id_producto,stock)
        SELECT @principal,p.id_producto,p.stock
        FROM dbo.Productos p
        WHERE NOT EXISTS (
            SELECT 1 FROM dbo.StockAlmacen s
            WHERE s.id_almacen=@principal AND s.id_producto=p.id_producto
        );

        IF OBJECT_ID(N'dbo.MovimientosAlmacen', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.MovimientosAlmacen (
                id_movimiento_almacen INT IDENTITY(1,1) PRIMARY KEY,
                id_almacen INT NOT NULL,
                id_producto INT NOT NULL,
                id_usuario INT NULL,
                tipo_movimiento VARCHAR(40) NOT NULL,
                cantidad INT NOT NULL,
                stock_anterior INT NOT NULL,
                stock_nuevo INT NOT NULL,
                referencia_tipo VARCHAR(40) NULL,
                referencia_id INT NULL,
                documento_referencia VARCHAR(80) NULL,
                motivo NVARCHAR(500) NULL,
                fecha DATETIME NOT NULL CONSTRAINT DF_MovAlmacen_Fecha DEFAULT GETDATE(),
                CONSTRAINT FK_MovAlmacen_Almacen FOREIGN KEY(id_almacen) REFERENCES dbo.Almacenes(id_almacen),
                CONSTRAINT FK_MovAlmacen_Producto FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto),
                CONSTRAINT FK_MovAlmacen_Usuario FOREIGN KEY(id_usuario) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT CK_MovAlmacen_Cantidad CHECK (cantidad >= 0),
                CONSTRAINT CK_MovAlmacen_Stocks CHECK (stock_anterior >= 0 AND stock_nuevo >= 0)
            );
            CREATE INDEX IX_MovAlmacen_Fecha ON dbo.MovimientosAlmacen(fecha DESC);
            CREATE INDEX IX_MovAlmacen_ProductoAlmacen ON dbo.MovimientosAlmacen(id_producto,id_almacen,fecha DESC);
        END;

        IF OBJECT_ID(N'dbo.TrazabilidadInventario', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.TrazabilidadInventario (
                id_trazabilidad INT IDENTITY(1,1) PRIMARY KEY,
                id_movimiento_almacen INT NOT NULL,
                lote VARCHAR(80) NULL,
                serie VARCHAR(120) NULL,
                fecha_vencimiento DATE NULL,
                cantidad INT NOT NULL,
                fecha_registro DATETIME NOT NULL CONSTRAINT DF_TrazInv_Fecha DEFAULT GETDATE(),
                CONSTRAINT FK_TrazInv_Mov FOREIGN KEY(id_movimiento_almacen) REFERENCES dbo.MovimientosAlmacen(id_movimiento_almacen),
                CONSTRAINT CK_TrazInv_Cantidad CHECK(cantidad > 0)
            );
            CREATE INDEX IX_TrazInv_LoteSerie ON dbo.TrazabilidadInventario(lote,serie);
        END;

        IF OBJECT_ID(N'dbo.TransferenciasAlmacen', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.TransferenciasAlmacen (
                id_transferencia INT IDENTITY(1,1) PRIMARY KEY,
                numero_transferencia VARCHAR(30) NOT NULL,
                id_almacen_origen INT NOT NULL,
                id_almacen_destino INT NOT NULL,
                id_usuario_solicita INT NOT NULL,
                id_usuario_aprueba INT NULL,
                documento_referencia VARCHAR(80) NULL,
                observaciones NVARCHAR(1000) NULL,
                estado VARCHAR(20) NOT NULL CONSTRAINT DF_Transfer_Estado DEFAULT 'SOLICITADA',
                aprobacion_excepcional BIT NOT NULL CONSTRAINT DF_Transfer_Excep DEFAULT 0,
                fecha_solicitud DATETIME NOT NULL CONSTRAINT DF_Transfer_Fecha DEFAULT GETDATE(),
                fecha_aprobacion DATETIME NULL,
                fecha_aplicacion DATETIME NULL,
                CONSTRAINT UQ_Transfer_Numero UNIQUE(numero_transferencia),
                CONSTRAINT FK_Transfer_Origen FOREIGN KEY(id_almacen_origen) REFERENCES dbo.Almacenes(id_almacen),
                CONSTRAINT FK_Transfer_Destino FOREIGN KEY(id_almacen_destino) REFERENCES dbo.Almacenes(id_almacen),
                CONSTRAINT FK_Transfer_Solicita FOREIGN KEY(id_usuario_solicita) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT FK_Transfer_Aprueba FOREIGN KEY(id_usuario_aprueba) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT CK_Transfer_Almacenes CHECK(id_almacen_origen <> id_almacen_destino),
                CONSTRAINT CK_Transfer_Estado CHECK(estado IN ('SOLICITADA','APROBADA','APLICADA','RECHAZADA','CANCELADA'))
            );
            CREATE INDEX IX_Transfer_EstadoFecha ON dbo.TransferenciasAlmacen(estado,fecha_solicitud DESC);
        END;

        IF OBJECT_ID(N'dbo.TransferenciaAlmacenDetalle', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.TransferenciaAlmacenDetalle (
                id_detalle_transferencia INT IDENTITY(1,1) PRIMARY KEY,
                id_transferencia INT NOT NULL,
                id_producto INT NOT NULL,
                cantidad INT NOT NULL,
                lote VARCHAR(80) NULL,
                serie VARCHAR(120) NULL,
                fecha_vencimiento DATE NULL,
                CONSTRAINT FK_TransferDet_Transfer FOREIGN KEY(id_transferencia) REFERENCES dbo.TransferenciasAlmacen(id_transferencia),
                CONSTRAINT FK_TransferDet_Producto FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto),
                CONSTRAINT CK_TransferDet_Cantidad CHECK(cantidad > 0)
            );
            CREATE INDEX IX_TransferDet_Transfer ON dbo.TransferenciaAlmacenDetalle(id_transferencia);
        END;

        IF OBJECT_ID(N'dbo.AjustesInventario', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.AjustesInventario (
                id_ajuste INT IDENTITY(1,1) PRIMARY KEY,
                numero_ajuste VARCHAR(30) NOT NULL,
                id_almacen INT NOT NULL,
                id_producto INT NOT NULL,
                id_usuario_solicita INT NOT NULL,
                id_usuario_aprueba INT NULL,
                tipo_ajuste VARCHAR(10) NOT NULL,
                cantidad INT NOT NULL,
                motivo NVARCHAR(500) NOT NULL,
                lote VARCHAR(80) NULL,
                serie VARCHAR(120) NULL,
                fecha_vencimiento DATE NULL,
                estado VARCHAR(20) NOT NULL CONSTRAINT DF_Ajuste_Estado DEFAULT 'SOLICITADO',
                aprobacion_excepcional BIT NOT NULL CONSTRAINT DF_Ajuste_Excep DEFAULT 0,
                fecha_solicitud DATETIME NOT NULL CONSTRAINT DF_Ajuste_Fecha DEFAULT GETDATE(),
                fecha_resolucion DATETIME NULL,
                CONSTRAINT UQ_Ajuste_Numero UNIQUE(numero_ajuste),
                CONSTRAINT FK_Ajuste_Almacen FOREIGN KEY(id_almacen) REFERENCES dbo.Almacenes(id_almacen),
                CONSTRAINT FK_Ajuste_Producto FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto),
                CONSTRAINT FK_Ajuste_Solicita FOREIGN KEY(id_usuario_solicita) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT FK_Ajuste_Aprueba FOREIGN KEY(id_usuario_aprueba) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT CK_Ajuste_Tipo CHECK(tipo_ajuste IN ('ENTRADA','SALIDA')),
                CONSTRAINT CK_Ajuste_Cantidad CHECK(cantidad > 0),
                CONSTRAINT CK_Ajuste_Estado CHECK(estado IN ('SOLICITADO','APROBADO','RECHAZADO'))
            );
            CREATE INDEX IX_Ajustes_EstadoFecha ON dbo.AjustesInventario(estado,fecha_solicitud DESC);
        END;

        IF OBJECT_ID(N'dbo.RecepcionCompraDetalle', N'U') IS NOT NULL
        BEGIN
            IF COL_LENGTH('dbo.RecepcionCompraDetalle','lote') IS NULL ALTER TABLE dbo.RecepcionCompraDetalle ADD lote VARCHAR(80) NULL;
            IF COL_LENGTH('dbo.RecepcionCompraDetalle','serie') IS NULL ALTER TABLE dbo.RecepcionCompraDetalle ADD serie VARCHAR(120) NULL;
            IF COL_LENGTH('dbo.RecepcionCompraDetalle','fecha_vencimiento') IS NULL ALTER TABLE dbo.RecepcionCompraDetalle ADD fecha_vencimiento DATE NULL;
        END;

        IF OBJECT_ID(N'dbo.InventariosFisicos', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.InventariosFisicos (
                id_inventario INT IDENTITY(1,1) PRIMARY KEY,
                numero_inventario VARCHAR(30) NOT NULL,
                id_almacen INT NOT NULL,
                id_usuario_crea INT NOT NULL,
                id_usuario_aprueba INT NULL,
                descripcion NVARCHAR(500) NULL,
                estado VARCHAR(30) NOT NULL CONSTRAINT DF_InvFisico_Estado DEFAULT 'EN_CONTEO',
                aprobacion_excepcional BIT NOT NULL CONSTRAINT DF_InvFisico_Excep DEFAULT 0,
                fecha_inicio DATETIME NOT NULL CONSTRAINT DF_InvFisico_Inicio DEFAULT GETDATE(),
                fecha_cierre DATETIME NULL,
                fecha_aprobacion DATETIME NULL,
                CONSTRAINT UQ_InvFisico_Numero UNIQUE(numero_inventario),
                CONSTRAINT FK_InvFisico_Almacen FOREIGN KEY(id_almacen) REFERENCES dbo.Almacenes(id_almacen),
                CONSTRAINT FK_InvFisico_Crea FOREIGN KEY(id_usuario_crea) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT FK_InvFisico_Aprueba FOREIGN KEY(id_usuario_aprueba) REFERENCES dbo.Usuarios(id_usuario),
                CONSTRAINT CK_InvFisico_Estado CHECK(estado IN ('EN_CONTEO','PENDIENTE_APROBACION','APROBADO','CANCELADO'))
            );
            CREATE INDEX IX_InvFisico_EstadoFecha ON dbo.InventariosFisicos(estado,fecha_inicio DESC);
        END;

        IF OBJECT_ID(N'dbo.InventarioFisicoDetalle', N'U') IS NULL
        BEGIN
            CREATE TABLE dbo.InventarioFisicoDetalle (
                id_detalle_inventario INT IDENTITY(1,1) PRIMARY KEY,
                id_inventario INT NOT NULL,
                id_producto INT NOT NULL,
                stock_sistema INT NOT NULL,
                stock_contado INT NULL,
                diferencia AS (CASE WHEN stock_contado IS NULL THEN NULL ELSE stock_contado-stock_sistema END),
                observacion NVARCHAR(500) NULL,
                lote VARCHAR(80) NULL,
                serie VARCHAR(120) NULL,
                fecha_vencimiento DATE NULL,
                CONSTRAINT FK_InvFisicoDet_Inv FOREIGN KEY(id_inventario) REFERENCES dbo.InventariosFisicos(id_inventario),
                CONSTRAINT FK_InvFisicoDet_Prod FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto),
                CONSTRAINT UQ_InvFisicoDet UNIQUE(id_inventario,id_producto),
                CONSTRAINT CK_InvFisicoDet_Stocks CHECK(stock_sistema >= 0 AND (stock_contado IS NULL OR stock_contado >= 0))
            );
            CREATE INDEX IX_InvFisicoDet_Inv ON dbo.InventarioFisicoDetalle(id_inventario);
        END;
    `);

    // Los cambios de stock de los módulos existentes se reflejan en el almacén principal.
    await ejecutarConsulta(`
        IF OBJECT_ID(N'dbo.TR_Productos_Almacen_Insert', N'TR') IS NOT NULL
            DROP TRIGGER dbo.TR_Productos_Almacen_Insert;
    `);
    await ejecutarConsulta(`
        CREATE TRIGGER dbo.TR_Productos_Almacen_Insert
        ON dbo.Productos
        AFTER INSERT
        AS
        BEGIN
            SET NOCOUNT ON;
            DECLARE @principal INT=(SELECT TOP 1 id_almacen FROM dbo.Almacenes WHERE es_principal=1);
            IF @principal IS NULL RETURN;
            INSERT INTO dbo.StockAlmacen(id_almacen,id_producto,stock)
            SELECT a.id_almacen,i.id_producto,CASE WHEN a.id_almacen=@principal THEN i.stock ELSE 0 END
            FROM inserted i
            CROSS JOIN dbo.Almacenes a
            WHERE a.estado=1
              AND NOT EXISTS(SELECT 1 FROM dbo.StockAlmacen s WHERE s.id_almacen=a.id_almacen AND s.id_producto=i.id_producto);
        END;
    `);

    await ejecutarConsulta(`
        IF OBJECT_ID(N'dbo.TR_Productos_Almacen_Update', N'TR') IS NOT NULL
            DROP TRIGGER dbo.TR_Productos_Almacen_Update;
    `);
    await ejecutarConsulta(`
        CREATE TRIGGER dbo.TR_Productos_Almacen_Update
        ON dbo.Productos
        AFTER UPDATE
        AS
        BEGIN
            SET NOCOUNT ON;
            IF TRY_CONVERT(INT, SESSION_CONTEXT(N'DMV_SKIP_ALMACEN_SYNC')) = 1 RETURN;
            IF NOT UPDATE(stock) RETURN;

            DECLARE @principal INT=(SELECT TOP 1 id_almacen FROM dbo.Almacenes WHERE es_principal=1);
            IF @principal IS NULL RETURN;

            UPDATE s
               SET s.stock = s.stock + (i.stock-d.stock),
                   s.fecha_actualizacion = GETDATE()
            FROM dbo.StockAlmacen s
            INNER JOIN inserted i ON i.id_producto=s.id_producto
            INNER JOIN deleted d ON d.id_producto=i.id_producto
            WHERE s.id_almacen=@principal AND i.stock<>d.stock;

            INSERT INTO dbo.MovimientosAlmacen(
                id_almacen,id_producto,id_usuario,tipo_movimiento,cantidad,
                stock_anterior,stock_nuevo,referencia_tipo,referencia_id,documento_referencia,motivo,fecha
            )
            SELECT
                @principal,i.id_producto,NULL,'OPERACION_SISTEMA',ABS(i.stock-d.stock),
                s.stock-(i.stock-d.stock),s.stock,'PRODUCTOS',i.id_producto,NULL,
                'Sincronización automática por operación comercial',GETDATE()
            FROM inserted i
            INNER JOIN deleted d ON d.id_producto=i.id_producto
            INNER JOIN dbo.StockAlmacen s ON s.id_producto=i.id_producto AND s.id_almacen=@principal
            WHERE i.stock<>d.stock;
        END;
    `);

    esquemaAlmacenListo = true;
}

async function contarAdministradoresAlternos(idUsuario) {
    const r = await ejecutarConsulta(`
        SELECT COUNT(*) cantidad
        FROM dbo.Usuarios u
        INNER JOIN dbo.Roles r ON r.id_rol=u.id_rol
        WHERE u.estado=1 AND UPPER(r.nombre)='ADMINISTRADOR' AND u.id_usuario<>?
    `,[Number(idUsuario)]);
    return Number(r[0]?.cantidad||0);
}

module.exports = { asegurarEsquemaAlmacen, contarAdministradoresAlternos };

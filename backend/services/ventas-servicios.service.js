const {
    ejecutarConsulta
} = require('../config/db');

let inicializacion = null;

async function asegurarEsquemaVentasServicios() {

    if (inicializacion) {
        return inicializacion;
    }

    inicializacion = (async () => {

        // SQL Server compila un lote antes de ejecutarlo. Por eso las columnas
        // nuevas deben crearse en consultas separadas antes de ser referenciadas.
        await ejecutarConsulta(
            `
            IF COL_LENGTH('dbo.Ventas', 'id_servicio') IS NULL
            BEGIN
                ALTER TABLE dbo.Ventas
                ADD id_servicio INT NULL;
            END;
            `
        );

        await ejecutarConsulta(
            `
            IF COL_LENGTH('dbo.Ventas', 'origen') IS NULL
            BEGIN
                ALTER TABLE dbo.Ventas
                ADD origen VARCHAR(20) NULL;
            END;
            `
        );

        await ejecutarConsulta(
            `
            UPDATE dbo.Ventas
            SET origen = CASE
                WHEN id_servicio IS NOT NULL THEN 'SERVICIO'
                WHEN id_cotizacion IS NOT NULL THEN 'COTIZACION'
                ELSE 'DIRECTA'
            END
            WHERE origen IS NULL
               OR LTRIM(RTRIM(origen)) = '';
            `
        );

        await ejecutarConsulta(
            `
            IF NOT EXISTS (
                SELECT 1
                FROM sys.foreign_keys
                WHERE name = 'FK_Ventas_Servicios'
                  AND parent_object_id = OBJECT_ID('dbo.Ventas')
            )
            BEGIN
                ALTER TABLE dbo.Ventas
                ADD CONSTRAINT FK_Ventas_Servicios
                    FOREIGN KEY (id_servicio)
                    REFERENCES dbo.Servicios(id_servicio);
            END;
            `
        );

        await ejecutarConsulta(
            `
            IF NOT EXISTS (
                SELECT 1
                FROM sys.indexes
                WHERE name = 'UQ_Ventas_IdServicio'
                  AND object_id = OBJECT_ID('dbo.Ventas')
            )
            BEGIN
                CREATE UNIQUE INDEX UQ_Ventas_IdServicio
                    ON dbo.Ventas(id_servicio)
                    WHERE id_servicio IS NOT NULL;
            END;
            `
        );

        await ejecutarConsulta(
            `
            IF OBJECT_ID(N'dbo.DetalleVentaServicio', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.DetalleVentaServicio (
                    id_detalle_servicio INT IDENTITY(1,1) PRIMARY KEY,
                    id_venta INT NOT NULL,
                    id_servicio INT NULL,
                    descripcion VARCHAR(1000) NOT NULL,
                    cantidad DECIMAL(12,2) NOT NULL DEFAULT 1,
                    precio_unitario DECIMAL(12,2) NOT NULL,
                    subtotal DECIMAL(12,2) NOT NULL,
                    unidad_medida VARCHAR(3) NOT NULL DEFAULT 'ZZ',
                    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),

                    CONSTRAINT FK_DetalleVentaServicio_Venta
                        FOREIGN KEY (id_venta)
                        REFERENCES dbo.Ventas(id_venta),

                    CONSTRAINT FK_DetalleVentaServicio_Servicio
                        FOREIGN KEY (id_servicio)
                        REFERENCES dbo.Servicios(id_servicio),

                    CONSTRAINT CK_DetalleVentaServicio_Cantidad
                        CHECK (cantidad > 0),

                    CONSTRAINT CK_DetalleVentaServicio_Precio
                        CHECK (precio_unitario >= 0),

                    CONSTRAINT CK_DetalleVentaServicio_Subtotal
                        CHECK (subtotal >= 0)
                );
            END;
            `
        );

        await ejecutarConsulta(
            `
            IF NOT EXISTS (
                SELECT 1
                FROM sys.indexes
                WHERE name = 'IX_DetalleVentaServicio_Venta'
                  AND object_id = OBJECT_ID('dbo.DetalleVentaServicio')
            )
            BEGIN
                CREATE INDEX IX_DetalleVentaServicio_Venta
                    ON dbo.DetalleVentaServicio(id_venta);
            END;
            `
        );

        await ejecutarConsulta(
            `
            IF NOT EXISTS (
                SELECT 1
                FROM sys.indexes
                WHERE name = 'IX_DetalleVentaServicio_Servicio'
                  AND object_id = OBJECT_ID('dbo.DetalleVentaServicio')
            )
            BEGIN
                CREATE INDEX IX_DetalleVentaServicio_Servicio
                    ON dbo.DetalleVentaServicio(id_servicio);
            END;
            `
        );

        return true;
    })().catch(error => {
        inicializacion = null;
        throw error;
    });

    return inicializacion;
}

module.exports = {
    asegurarEsquemaVentasServicios
};

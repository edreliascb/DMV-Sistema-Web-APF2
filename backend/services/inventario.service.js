const {
    ejecutarConsulta
} = require('../config/db');


let esquemaInventarioListo = false;


async function asegurarEsquemaInventario() {

    if (esquemaInventarioListo) {
        return;
    }


    await ejecutarConsulta(
        `
        IF COL_LENGTH('Productos', 'stock_minimo') IS NULL
        BEGIN
            ALTER TABLE Productos
            ADD stock_minimo INT NOT NULL
                CONSTRAINT DF_Productos_StockMinimo DEFAULT 5;
        END;


        IF OBJECT_ID('KardexInventario', 'U') IS NULL
        BEGIN
            CREATE TABLE KardexInventario
            (
                id_movimiento INT IDENTITY(1,1) PRIMARY KEY,
                id_producto INT NOT NULL,
                id_usuario INT NULL,
                tipo_movimiento VARCHAR(30) NOT NULL,
                cantidad INT NOT NULL,
                stock_anterior INT NOT NULL,
                stock_nuevo INT NOT NULL,
                referencia_tipo VARCHAR(30) NULL,
                referencia_id INT NULL,
                descripcion VARCHAR(250) NULL,
                fecha DATETIME NOT NULL DEFAULT GETDATE(),

                CONSTRAINT FK_KardexInventario_Producto
                    FOREIGN KEY (id_producto)
                    REFERENCES Productos(id_producto),

                CONSTRAINT FK_KardexInventario_Usuario
                    FOREIGN KEY (id_usuario)
                    REFERENCES Usuarios(id_usuario),

                CONSTRAINT CK_KardexInventario_Cantidad
                    CHECK (cantidad >= 0),

                CONSTRAINT CK_KardexInventario_Stocks
                    CHECK (stock_anterior >= 0 AND stock_nuevo >= 0)
            );

            CREATE INDEX IX_KardexInventario_ProductoFecha
                ON KardexInventario(id_producto, fecha DESC);
        END;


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
            p.id_producto,
            NULL,
            'SALDO_INICIAL',
            p.stock,
            0,
            p.stock,
            'SISTEMA',
            NULL,
            'Saldo inicial registrado al habilitar Kardex',
            GETDATE()
        FROM Productos p
        WHERE NOT EXISTS
        (
            SELECT 1
            FROM KardexInventario k
            WHERE k.id_producto = p.id_producto
        );
        `
    );


    esquemaInventarioListo = true;

}


async function registrarMovimientoKardex({
    id_producto,
    id_usuario = null,
    tipo_movimiento,
    cantidad,
    stock_anterior,
    stock_nuevo,
    referencia_tipo = null,
    referencia_id = null,
    descripcion = null
}) {

    await asegurarEsquemaInventario();


    await ejecutarConsulta(
        `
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
            ?, ?, ?, ?, ?, ?, ?, ?, ?, GETDATE()
        )
        `,
        [
            Number(id_producto),
            id_usuario ? Number(id_usuario) : null,
            String(tipo_movimiento || 'AJUSTE').trim().toUpperCase(),
            Math.abs(Number(cantidad) || 0),
            Number(stock_anterior) || 0,
            Number(stock_nuevo) || 0,
            referencia_tipo
                ? String(referencia_tipo).trim().toUpperCase()
                : null,
            referencia_id !== undefined && referencia_id !== null
                ? Number(referencia_id)
                : null,
            descripcion
                ? String(descripcion).trim().slice(0, 250)
                : null
        ]
    );

}


async function eliminarMovimientosReferencia(
    referenciaTipo,
    referenciaId
) {

    await asegurarEsquemaInventario();


    await ejecutarConsulta(
        `
        DELETE FROM KardexInventario
        WHERE
            referencia_tipo = ?
            AND referencia_id = ?
        `,
        [
            String(referenciaTipo || '').trim().toUpperCase(),
            Number(referenciaId)
        ]
    );

}


module.exports = {
    asegurarEsquemaInventario,
    registrarMovimientoKardex,
    eliminarMovimientosReferencia
};

const { ejecutarConsulta } = require('../config/db');

let inicializacion = null;

async function asegurarEsquemaAbastecimiento() {
  if (inicializacion) return inicializacion;

  inicializacion = (async () => {
    const sentencias = [
      `IF OBJECT_ID('dbo.OrdenesCompra','U') IS NULL
       BEGIN
         CREATE TABLE dbo.OrdenesCompra(
           id_orden INT IDENTITY(1,1) PRIMARY KEY,
           numero_orden VARCHAR(30) NOT NULL,
           id_proveedor INT NOT NULL,
           id_usuario_solicita INT NOT NULL,
           id_usuario_aprueba INT NULL,
           fecha_emision DATETIME NOT NULL DEFAULT GETDATE(),
           fecha_entrega_estimada DATE NULL,
           fecha_aprobacion DATETIME NULL,
           fecha_cierre DATETIME NULL,
           subtotal DECIMAL(12,2) NOT NULL,
           igv DECIMAL(12,2) NOT NULL,
           total DECIMAL(12,2) NOT NULL,
           estado VARCHAR(20) NOT NULL DEFAULT 'SOLICITADA',
           condiciones_pago VARCHAR(300) NULL,
           observaciones VARCHAR(1000) NULL,
           CONSTRAINT UQ_OrdenesCompra_Numero UNIQUE(numero_orden),
           CONSTRAINT FK_OrdenesCompra_Proveedor FOREIGN KEY(id_proveedor) REFERENCES dbo.Proveedores(id_proveedor),
           CONSTRAINT FK_OrdenesCompra_Solicita FOREIGN KEY(id_usuario_solicita) REFERENCES dbo.Usuarios(id_usuario),
           CONSTRAINT FK_OrdenesCompra_Aprueba FOREIGN KEY(id_usuario_aprueba) REFERENCES dbo.Usuarios(id_usuario),
           CONSTRAINT CK_OrdenesCompra_Estado CHECK(estado IN ('SOLICITADA','APROBADA','PARCIAL','RECIBIDA','CANCELADA'))
         );
         CREATE INDEX IX_OrdenesCompra_ProveedorFecha ON dbo.OrdenesCompra(id_proveedor,fecha_emision DESC);
         CREATE INDEX IX_OrdenesCompra_EstadoFecha ON dbo.OrdenesCompra(estado,fecha_emision DESC);
       END;`,
      `IF OBJECT_ID('dbo.OrdenCompraDetalle','U') IS NULL
       BEGIN
         CREATE TABLE dbo.OrdenCompraDetalle(
           id_detalle INT IDENTITY(1,1) PRIMARY KEY,
           id_orden INT NOT NULL,
           id_producto INT NOT NULL,
           cantidad_solicitada INT NOT NULL,
           cantidad_recibida INT NOT NULL DEFAULT 0,
           costo_unitario DECIMAL(12,2) NOT NULL,
           subtotal DECIMAL(12,2) NOT NULL,
           CONSTRAINT FK_OrdenCompraDetalle_Orden FOREIGN KEY(id_orden) REFERENCES dbo.OrdenesCompra(id_orden),
           CONSTRAINT FK_OrdenCompraDetalle_Producto FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto),
           CONSTRAINT UQ_OrdenCompraDetalle UNIQUE(id_orden,id_producto),
           CONSTRAINT CK_OrdenCompraDetalle_Cantidades CHECK(cantidad_solicitada>0 AND cantidad_recibida>=0 AND cantidad_recibida<=cantidad_solicitada),
           CONSTRAINT CK_OrdenCompraDetalle_Costo CHECK(costo_unitario>=0)
         );
         CREATE INDEX IX_OrdenCompraDetalle_Orden ON dbo.OrdenCompraDetalle(id_orden);
       END;`,
      `IF OBJECT_ID('dbo.RecepcionesCompra','U') IS NULL
       BEGIN
         CREATE TABLE dbo.RecepcionesCompra(
           id_recepcion INT IDENTITY(1,1) PRIMARY KEY,
           id_orden INT NOT NULL,
           id_usuario INT NOT NULL,
           fecha_recepcion DATETIME NOT NULL DEFAULT GETDATE(),
           numero_guia VARCHAR(60) NULL,
           estado VARCHAR(25) NOT NULL DEFAULT 'CONFORME',
           observaciones VARCHAR(1000) NULL,
           id_compra INT NULL,
           CONSTRAINT FK_RecepcionesCompra_Orden FOREIGN KEY(id_orden) REFERENCES dbo.OrdenesCompra(id_orden),
           CONSTRAINT FK_RecepcionesCompra_Usuario FOREIGN KEY(id_usuario) REFERENCES dbo.Usuarios(id_usuario),
           CONSTRAINT CK_RecepcionesCompra_Estado CHECK(estado IN ('CONFORME','CON_OBSERVACIONES'))
         );
         CREATE INDEX IX_RecepcionesCompra_OrdenFecha ON dbo.RecepcionesCompra(id_orden,fecha_recepcion DESC);
       END;`,
      `IF OBJECT_ID('dbo.RecepcionCompraDetalle','U') IS NULL
       BEGIN
         CREATE TABLE dbo.RecepcionCompraDetalle(
           id_detalle_recepcion INT IDENTITY(1,1) PRIMARY KEY,
           id_recepcion INT NOT NULL,
           id_detalle_orden INT NOT NULL,
           id_producto INT NOT NULL,
           cantidad_recibida INT NOT NULL,
           estado_calidad VARCHAR(20) NOT NULL DEFAULT 'CONFORME',
           observacion VARCHAR(500) NULL,
           CONSTRAINT FK_RecepcionCompraDetalle_Recepcion FOREIGN KEY(id_recepcion) REFERENCES dbo.RecepcionesCompra(id_recepcion),
           CONSTRAINT FK_RecepcionCompraDetalle_OrdenDetalle FOREIGN KEY(id_detalle_orden) REFERENCES dbo.OrdenCompraDetalle(id_detalle),
           CONSTRAINT FK_RecepcionCompraDetalle_Producto FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto),
           CONSTRAINT CK_RecepcionCompraDetalle_Cantidad CHECK(cantidad_recibida>0),
           CONSTRAINT CK_RecepcionCompraDetalle_Calidad CHECK(estado_calidad IN ('CONFORME','OBSERVADO'))
         );
         CREATE INDEX IX_RecepcionCompraDetalle_Recepcion ON dbo.RecepcionCompraDetalle(id_recepcion);
       END;`,
      `IF OBJECT_ID('dbo.EvaluacionesProveedor','U') IS NULL
       BEGIN
         CREATE TABLE dbo.EvaluacionesProveedor(
           id_evaluacion INT IDENTITY(1,1) PRIMARY KEY,
           id_proveedor INT NOT NULL,
           id_orden INT NULL,
           id_usuario INT NOT NULL,
           calidad TINYINT NOT NULL,
           cumplimiento TINYINT NOT NULL,
           atencion TINYINT NOT NULL,
           precio TINYINT NOT NULL,
           comentario VARCHAR(1000) NULL,
           fecha DATETIME NOT NULL DEFAULT GETDATE(),
           CONSTRAINT FK_EvaluacionesProveedor_Proveedor FOREIGN KEY(id_proveedor) REFERENCES dbo.Proveedores(id_proveedor),
           CONSTRAINT FK_EvaluacionesProveedor_Orden FOREIGN KEY(id_orden) REFERENCES dbo.OrdenesCompra(id_orden),
           CONSTRAINT FK_EvaluacionesProveedor_Usuario FOREIGN KEY(id_usuario) REFERENCES dbo.Usuarios(id_usuario),
           CONSTRAINT CK_EvaluacionesProveedor_Valores CHECK(calidad BETWEEN 1 AND 5 AND cumplimiento BETWEEN 1 AND 5 AND atencion BETWEEN 1 AND 5 AND precio BETWEEN 1 AND 5)
         );
         CREATE INDEX IX_EvaluacionesProveedor_ProveedorFecha ON dbo.EvaluacionesProveedor(id_proveedor,fecha DESC);
       END;`,
      `IF COL_LENGTH('dbo.Compras','id_orden_compra') IS NULL ALTER TABLE dbo.Compras ADD id_orden_compra INT NULL;`,
      `IF COL_LENGTH('dbo.Compras','id_recepcion_compra') IS NULL ALTER TABLE dbo.Compras ADD id_recepcion_compra INT NULL;`,
      `IF COL_LENGTH('dbo.Compras','stock_aplicado') IS NULL ALTER TABLE dbo.Compras ADD stock_aplicado BIT NOT NULL CONSTRAINT DF_Compras_StockAplicado DEFAULT 1;`
    ];

    for (const sql of sentencias) await ejecutarConsulta(sql);

    await ejecutarConsulta(`
      IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name='FK_Compras_OrdenCompra')
        ALTER TABLE dbo.Compras ADD CONSTRAINT FK_Compras_OrdenCompra FOREIGN KEY(id_orden_compra) REFERENCES dbo.OrdenesCompra(id_orden);
      IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name='FK_Compras_RecepcionCompra')
        ALTER TABLE dbo.Compras ADD CONSTRAINT FK_Compras_RecepcionCompra FOREIGN KEY(id_recepcion_compra) REFERENCES dbo.RecepcionesCompra(id_recepcion);
      IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.Compras') AND name='UX_Compras_RecepcionCompra')
        CREATE UNIQUE INDEX UX_Compras_RecepcionCompra ON dbo.Compras(id_recepcion_compra) WHERE id_recepcion_compra IS NOT NULL;
    `);
  })().catch(err => { inicializacion = null; throw err; });

  return inicializacion;
}

function calcularEstadoProveedorMetricas({ promedio = 0, entregas_tarde = 0, recepciones_observadas = 0 }) {
  if (promedio >= 4.5 && Number(entregas_tarde) === 0 && Number(recepciones_observadas) === 0) return 'EXCELENTE';
  if (promedio >= 3.8) return 'BUENO';
  if (promedio >= 3) return 'REGULAR';
  return 'CRITICO';
}

module.exports = {
  asegurarEsquemaAbastecimiento,
  calcularEstadoProveedorMetricas
};

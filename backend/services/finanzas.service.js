const { ejecutarConsulta } = require('../config/db');

let inicializacion = null;

async function asegurarEsquemaFinanzas() {
  if (inicializacion) return inicializacion;

  inicializacion = (async () => {
    const sentencias = [
      `IF COL_LENGTH('dbo.Ventas','total_pagado') IS NULL ALTER TABLE Ventas ADD total_pagado DECIMAL(12,2) NULL;`,
      `IF COL_LENGTH('dbo.Ventas','saldo_pendiente') IS NULL ALTER TABLE Ventas ADD saldo_pendiente DECIMAL(12,2) NULL;`,
      `IF COL_LENGTH('dbo.Ventas','fecha_vencimiento') IS NULL ALTER TABLE Ventas ADD fecha_vencimiento DATE NULL;`,
      `IF COL_LENGTH('dbo.Ventas','estado_pago') IS NULL ALTER TABLE Ventas ADD estado_pago VARCHAR(20) NULL;`,
      `IF COL_LENGTH('dbo.Compras','total_pagado') IS NULL ALTER TABLE Compras ADD total_pagado DECIMAL(12,2) NULL;`,
      `IF COL_LENGTH('dbo.Compras','saldo_pendiente') IS NULL ALTER TABLE Compras ADD saldo_pendiente DECIMAL(12,2) NULL;`,
      `IF COL_LENGTH('dbo.Compras','fecha_vencimiento') IS NULL ALTER TABLE Compras ADD fecha_vencimiento DATE NULL;`,
      `IF COL_LENGTH('dbo.Compras','estado_pago') IS NULL ALTER TABLE Compras ADD estado_pago VARCHAR(20) NULL;`,
      `IF COL_LENGTH('dbo.Caja','saldo_real') IS NULL ALTER TABLE Caja ADD saldo_real DECIMAL(12,2) NULL;`,
      `IF COL_LENGTH('dbo.Caja','diferencia_cierre') IS NULL ALTER TABLE Caja ADD diferencia_cierre DECIMAL(12,2) NULL;`,
      `IF COL_LENGTH('dbo.Caja','observacion_cierre') IS NULL ALTER TABLE Caja ADD observacion_cierre VARCHAR(500) NULL;`,
      `IF COL_LENGTH('dbo.Caja','id_usuario_cierre') IS NULL ALTER TABLE Caja ADD id_usuario_cierre INT NULL;`,
      `IF COL_LENGTH('dbo.MovimientosCaja','metodo_pago') IS NULL ALTER TABLE MovimientosCaja ADD metodo_pago VARCHAR(30) NULL;`,
      `IF COL_LENGTH('dbo.MovimientosCaja','referencia_tipo') IS NULL ALTER TABLE MovimientosCaja ADD referencia_tipo VARCHAR(30) NULL;`,
      `IF COL_LENGTH('dbo.MovimientosCaja','referencia_id') IS NULL ALTER TABLE MovimientosCaja ADD referencia_id INT NULL;`,
      `IF OBJECT_ID('dbo.PagosVentas','U') IS NULL
       BEGIN
         CREATE TABLE PagosVentas(
           id_pago_venta INT IDENTITY(1,1) PRIMARY KEY,
           id_venta INT NOT NULL,
           id_caja INT NOT NULL,
           id_usuario INT NOT NULL,
           metodo_pago VARCHAR(30) NOT NULL,
           monto DECIMAL(12,2) NOT NULL,
           observacion VARCHAR(300) NULL,
           fecha DATETIME NOT NULL DEFAULT GETDATE(),
           CONSTRAINT FK_PagosVentas_Venta FOREIGN KEY(id_venta) REFERENCES Ventas(id_venta),
           CONSTRAINT FK_PagosVentas_Caja FOREIGN KEY(id_caja) REFERENCES Caja(id_caja),
           CONSTRAINT FK_PagosVentas_Usuario FOREIGN KEY(id_usuario) REFERENCES Usuarios(id_usuario),
           CONSTRAINT CK_PagosVentas_Monto CHECK(monto > 0)
         );
         CREATE INDEX IX_PagosVentas_VentaFecha ON PagosVentas(id_venta, fecha DESC);
       END`,
      `IF OBJECT_ID('dbo.PagosProveedores','U') IS NULL
       BEGIN
         CREATE TABLE PagosProveedores(
           id_pago_proveedor INT IDENTITY(1,1) PRIMARY KEY,
           id_compra INT NOT NULL,
           id_caja INT NOT NULL,
           id_usuario INT NOT NULL,
           metodo_pago VARCHAR(30) NOT NULL,
           monto DECIMAL(12,2) NOT NULL,
           observacion VARCHAR(300) NULL,
           fecha DATETIME NOT NULL DEFAULT GETDATE(),
           CONSTRAINT FK_PagosProveedores_Compra FOREIGN KEY(id_compra) REFERENCES Compras(id_compra),
           CONSTRAINT FK_PagosProveedores_Caja FOREIGN KEY(id_caja) REFERENCES Caja(id_caja),
           CONSTRAINT FK_PagosProveedores_Usuario FOREIGN KEY(id_usuario) REFERENCES Usuarios(id_usuario),
           CONSTRAINT CK_PagosProveedores_Monto CHECK(monto > 0)
         );
         CREATE INDEX IX_PagosProveedores_CompraFecha ON PagosProveedores(id_compra, fecha DESC);
       END`
    ];

    for (const sql of sentencias) await ejecutarConsulta(sql);

    await ejecutarConsulta(`
      UPDATE Ventas
      SET total_pagado = CASE WHEN metodo_pago='CREDITO' THEN 0 ELSE total END,
          saldo_pendiente = CASE WHEN metodo_pago='CREDITO' THEN total ELSE 0 END,
          estado_pago = CASE WHEN metodo_pago='CREDITO' THEN 'PENDIENTE' ELSE 'PAGADO' END
      WHERE total_pagado IS NULL OR saldo_pendiente IS NULL OR estado_pago IS NULL;

      UPDATE Compras
      SET total_pagado = CASE WHEN metodo_pago='CREDITO' THEN 0 ELSE total END,
          saldo_pendiente = CASE WHEN metodo_pago='CREDITO' THEN total ELSE 0 END,
          estado_pago = CASE WHEN metodo_pago='CREDITO' THEN 'PENDIENTE' ELSE 'PAGADO' END
      WHERE total_pagado IS NULL OR saldo_pendiente IS NULL OR estado_pago IS NULL;

      UPDATE Ventas
      SET estado_pago = CASE
        WHEN saldo_pendiente <= 0 THEN 'PAGADO'
        WHEN total_pagado > 0 THEN 'PARCIAL'
        WHEN fecha_vencimiento IS NOT NULL AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 'VENCIDO'
        ELSE 'PENDIENTE' END
      WHERE metodo_pago='CREDITO' OR saldo_pendiente > 0;

      UPDATE Compras
      SET estado_pago = CASE
        WHEN saldo_pendiente <= 0 THEN 'PAGADO'
        WHEN total_pagado > 0 THEN 'PARCIAL'
        WHEN fecha_vencimiento IS NOT NULL AND fecha_vencimiento < CAST(GETDATE() AS DATE) THEN 'VENCIDO'
        ELSE 'PENDIENTE' END
      WHERE metodo_pago='CREDITO' OR saldo_pendiente > 0;
    `);
  })().catch(err => { inicializacion = null; throw err; });

  return inicializacion;
}

module.exports = { asegurarEsquemaFinanzas };

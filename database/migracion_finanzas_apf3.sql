USE DMV_APF2_DB;
GO

/* PASO 21 - FINANZAS EMPRESARIALES */
IF COL_LENGTH('dbo.Ventas','total_pagado') IS NULL ALTER TABLE dbo.Ventas ADD total_pagado DECIMAL(12,2) NULL;
IF COL_LENGTH('dbo.Ventas','saldo_pendiente') IS NULL ALTER TABLE dbo.Ventas ADD saldo_pendiente DECIMAL(12,2) NULL;
IF COL_LENGTH('dbo.Ventas','fecha_vencimiento') IS NULL ALTER TABLE dbo.Ventas ADD fecha_vencimiento DATE NULL;
IF COL_LENGTH('dbo.Ventas','estado_pago') IS NULL ALTER TABLE dbo.Ventas ADD estado_pago VARCHAR(20) NULL;
IF COL_LENGTH('dbo.Compras','total_pagado') IS NULL ALTER TABLE dbo.Compras ADD total_pagado DECIMAL(12,2) NULL;
IF COL_LENGTH('dbo.Compras','saldo_pendiente') IS NULL ALTER TABLE dbo.Compras ADD saldo_pendiente DECIMAL(12,2) NULL;
IF COL_LENGTH('dbo.Compras','fecha_vencimiento') IS NULL ALTER TABLE dbo.Compras ADD fecha_vencimiento DATE NULL;
IF COL_LENGTH('dbo.Compras','estado_pago') IS NULL ALTER TABLE dbo.Compras ADD estado_pago VARCHAR(20) NULL;
IF COL_LENGTH('dbo.Caja','saldo_real') IS NULL ALTER TABLE dbo.Caja ADD saldo_real DECIMAL(12,2) NULL;
IF COL_LENGTH('dbo.Caja','diferencia_cierre') IS NULL ALTER TABLE dbo.Caja ADD diferencia_cierre DECIMAL(12,2) NULL;
IF COL_LENGTH('dbo.Caja','observacion_cierre') IS NULL ALTER TABLE dbo.Caja ADD observacion_cierre VARCHAR(500) NULL;
IF COL_LENGTH('dbo.Caja','id_usuario_cierre') IS NULL ALTER TABLE dbo.Caja ADD id_usuario_cierre INT NULL;
IF COL_LENGTH('dbo.MovimientosCaja','metodo_pago') IS NULL ALTER TABLE dbo.MovimientosCaja ADD metodo_pago VARCHAR(30) NULL;
IF COL_LENGTH('dbo.MovimientosCaja','referencia_tipo') IS NULL ALTER TABLE dbo.MovimientosCaja ADD referencia_tipo VARCHAR(30) NULL;
IF COL_LENGTH('dbo.MovimientosCaja','referencia_id') IS NULL ALTER TABLE dbo.MovimientosCaja ADD referencia_id INT NULL;
GO

IF OBJECT_ID('dbo.PagosVentas','U') IS NULL
BEGIN
  CREATE TABLE dbo.PagosVentas(
    id_pago_venta INT IDENTITY(1,1) PRIMARY KEY,
    id_venta INT NOT NULL,
    id_caja INT NOT NULL,
    id_usuario INT NOT NULL,
    metodo_pago VARCHAR(30) NOT NULL,
    monto DECIMAL(12,2) NOT NULL CHECK(monto>0),
    observacion VARCHAR(300) NULL,
    fecha DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_PagosVentas_Venta FOREIGN KEY(id_venta) REFERENCES dbo.Ventas(id_venta),
    CONSTRAINT FK_PagosVentas_Caja FOREIGN KEY(id_caja) REFERENCES dbo.Caja(id_caja),
    CONSTRAINT FK_PagosVentas_Usuario FOREIGN KEY(id_usuario) REFERENCES dbo.Usuarios(id_usuario)
  );
END;
GO

IF OBJECT_ID('dbo.PagosProveedores','U') IS NULL
BEGIN
  CREATE TABLE dbo.PagosProveedores(
    id_pago_proveedor INT IDENTITY(1,1) PRIMARY KEY,
    id_compra INT NOT NULL,
    id_caja INT NOT NULL,
    id_usuario INT NOT NULL,
    metodo_pago VARCHAR(30) NOT NULL,
    monto DECIMAL(12,2) NOT NULL CHECK(monto>0),
    observacion VARCHAR(300) NULL,
    fecha DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_PagosProveedores_Compra FOREIGN KEY(id_compra) REFERENCES dbo.Compras(id_compra),
    CONSTRAINT FK_PagosProveedores_Caja FOREIGN KEY(id_caja) REFERENCES dbo.Caja(id_caja),
    CONSTRAINT FK_PagosProveedores_Usuario FOREIGN KEY(id_usuario) REFERENCES dbo.Usuarios(id_usuario)
  );
END;
GO

SET XACT_ABORT ON; SET NOCOUNT ON;
BEGIN TRY BEGIN TRAN;
DECLARE @lock INT; EXEC @lock=sys.sp_getapplock @Resource='DMV_PROVEEDORES_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 52500,'No se obtuvo bloqueo.',1;
IF OBJECT_ID('dbo.Proveedores','U') IS NULL OR OBJECT_ID('dbo.Compras','U') IS NULL OR OBJECT_ID('dbo.DetalleCompra','U') IS NULL OR OBJECT_ID('dbo.Productos','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL THROW 52501,'Faltan tablas comerciales.',1;
IF OBJECT_ID('dbo.DmvEvaluacionesProveedor','U') IS NULL
CREATE TABLE dbo.DmvEvaluacionesProveedor(id_evaluacion INT IDENTITY PRIMARY KEY,id_compra INT NOT NULL UNIQUE REFERENCES dbo.Compras(id_compra),calidad TINYINT NOT NULL CHECK(calidad BETWEEN 1 AND 5),entrega TINYINT NOT NULL CHECK(entrega BETWEEN 1 AND 5),precio TINYINT NOT NULL CHECK(precio BETWEEN 1 AND 5),atencion TINYINT NOT NULL CHECK(atencion BETWEEN 1 AND 5),nota NVARCHAR(400) NOT NULL,id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME());
IF OBJECT_ID('dbo.DmvOfertasProveedor','U') IS NULL
BEGIN
CREATE TABLE dbo.DmvOfertasProveedor(id_oferta INT IDENTITY PRIMARY KEY,id_proveedor INT NOT NULL REFERENCES dbo.Proveedores(id_proveedor),id_producto INT NOT NULL REFERENCES dbo.Productos(id_producto),costo DECIMAL(12,2) NOT NULL CHECK(costo>0),fecha DATE NOT NULL,vigencia DATE NOT NULL,referencia NVARCHAR(120) NOT NULL,nota NVARCHAR(300) NOT NULL DEFAULT '',id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT CK_DmvOfertaFecha CHECK(vigencia>=fecha),CONSTRAINT UQ_DmvOferta UNIQUE(id_proveedor,id_producto,referencia,fecha));
CREATE INDEX IX_DmvOfertaProducto ON dbo.DmvOfertasProveedor(id_producto,vigencia);
END;
COMMIT; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;

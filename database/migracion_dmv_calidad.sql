SET XACT_ABORT ON; SET NOCOUNT ON;
BEGIN TRY BEGIN TRAN;
DECLARE @lock INT; EXEC @lock=sys.sp_getapplock @Resource='DMV_CALIDAD_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 52600,'No se obtuvo bloqueo.',1;
IF OBJECT_ID('dbo.DetalleCompra','U') IS NULL OR OBJECT_ID('dbo.Compras','U') IS NULL OR OBJECT_ID('dbo.Servicios','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.Productos','U') IS NULL THROW 52601,'Faltan tablas comerciales.',1;
IF OBJECT_ID('dbo.DmvInspecciones','U') IS NULL BEGIN
CREATE TABLE dbo.DmvInspecciones(id_inspeccion INT IDENTITY PRIMARY KEY,id_detalle_compra INT NULL REFERENCES dbo.DetalleCompra(id_detalle_compra),id_servicio INT NULL REFERENCES dbo.Servicios(id_servicio),cantidad INT NULL,defectos INT NULL,resultado VARCHAR(15) NOT NULL CHECK(resultado IN ('CONFORME','NO_CONFORME')),criterio NVARCHAR(200) NOT NULL,nota NVARCHAR(1000) NOT NULL,id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),verificacion NVARCHAR(1000) NULL,cerrado_por INT NULL REFERENCES dbo.Usuarios(id_usuario),cerrado DATETIME2 NULL,
CONSTRAINT CK_DmvInspeccionOrigen CHECK((id_detalle_compra IS NOT NULL AND id_servicio IS NULL AND cantidad IS NOT NULL AND defectos IS NOT NULL AND cantidad>0 AND defectos BETWEEN 0 AND cantidad AND ((defectos=0 AND resultado='CONFORME') OR (defectos>0 AND resultado='NO_CONFORME'))) OR (id_servicio IS NOT NULL AND id_detalle_compra IS NULL AND cantidad IS NULL AND defectos IS NULL)),
CONSTRAINT CK_DmvInspeccionCierre CHECK((cerrado IS NULL AND cerrado_por IS NULL AND verificacion IS NULL) OR (resultado='NO_CONFORME' AND cerrado IS NOT NULL AND cerrado_por IS NOT NULL AND verificacion IS NOT NULL)));
CREATE UNIQUE INDEX UX_DmvInspeccionCompra ON dbo.DmvInspecciones(id_detalle_compra) WHERE id_detalle_compra IS NOT NULL;
CREATE UNIQUE INDEX UX_DmvInspeccionServicio ON dbo.DmvInspecciones(id_servicio) WHERE id_servicio IS NOT NULL;
END;
IF OBJECT_ID('dbo.DmvAccionesCalidad','U') IS NULL BEGIN
CREATE TABLE dbo.DmvAccionesCalidad(id_accion INT IDENTITY PRIMARY KEY,id_inspeccion INT NOT NULL REFERENCES dbo.DmvInspecciones(id_inspeccion),accion NVARCHAR(1000) NOT NULL,id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME());
CREATE INDEX IX_DmvAccionInspeccion ON dbo.DmvAccionesCalidad(id_inspeccion,id_accion);
END;
COMMIT; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;

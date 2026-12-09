SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRAN;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource='DMV_MANTENIMIENTOS_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 51123,'No se obtuvo bloqueo de migracion.',1;
 IF OBJECT_ID('dbo.Servicios','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.DmvTallerRegistros','U') IS NULL OR OBJECT_ID('dbo.DmvTallerCostos','U') IS NULL THROW 51124,'Falta esquema de servicios o fase 15.',1;
 IF OBJECT_ID('dbo.DmvMantenimientos','U') IS NULL
 BEGIN
 CREATE TABLE dbo.DmvMantenimientos(
 id_mantenimiento INT IDENTITY PRIMARY KEY,
 id_servicio INT NOT NULL REFERENCES dbo.Servicios(id_servicio),
 fecha DATE NOT NULL,actividad NVARCHAR(180) NOT NULL,detalle NVARCHAR(1000) NOT NULL,
 estado VARCHAR(15) NOT NULL DEFAULT 'PROGRAMADO',resultado NVARCHAR(1000) NULL,
 creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 cerrado_por INT NULL REFERENCES dbo.Usuarios(id_usuario),cerrado DATETIME2 NULL,
 CONSTRAINT CK_DmvMantenimientos_estado CHECK((estado='PROGRAMADO' AND cerrado IS NULL AND cerrado_por IS NULL AND resultado IS NULL) OR (estado IN ('REALIZADO','CANCELADO') AND cerrado IS NOT NULL AND cerrado_por IS NOT NULL AND resultado IS NOT NULL))
 );
 CREATE INDEX IX_DmvMantenimientos_fecha ON dbo.DmvMantenimientos(estado,fecha,id_mantenimiento);
 CREATE INDEX IX_DmvMantenimientos_servicio ON dbo.DmvMantenimientos(id_servicio);
 END
 COMMIT;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;

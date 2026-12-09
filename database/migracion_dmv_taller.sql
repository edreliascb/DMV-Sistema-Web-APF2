SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRAN;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource='DMV_TALLER_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 51100,'No se obtuvo bloqueo de migracion.',1;
 IF OBJECT_ID('dbo.Servicios','U') IS NULL OR OBJECT_ID('dbo.Productos','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL THROW 51101,'Esquema DMV no encontrado.',1;
 IF OBJECT_ID('dbo.DmvTallerRegistros','U') IS NULL AND OBJECT_ID('dbo.DmvTallerCostos','U') IS NULL
 BEGIN
 CREATE TABLE dbo.DmvTallerRegistros(
 id_registro INT IDENTITY PRIMARY KEY,id_servicio INT NOT NULL REFERENCES dbo.Servicios(id_servicio),
 tipo VARCHAR(20) NOT NULL,detalle NVARCHAR(2000) NOT NULL,garantia_hasta DATE NULL,
 creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT CK_DmvTallerRegistro_tipo CHECK(tipo IN ('EQUIPO','DIAGNOSTICO','TRABAJO','PRUEBA','GARANTIA')),
 CONSTRAINT CK_DmvTallerRegistro_garantia CHECK((tipo='GARANTIA' AND garantia_hasta IS NOT NULL) OR (tipo<>'GARANTIA' AND garantia_hasta IS NULL))
 );
 CREATE TABLE dbo.DmvTallerCostos(
 id_costo INT IDENTITY PRIMARY KEY,id_servicio INT NOT NULL REFERENCES dbo.Servicios(id_servicio),
 tipo VARCHAR(20) NOT NULL,descripcion NVARCHAR(250) NOT NULL,id_producto INT NULL REFERENCES dbo.Productos(id_producto),
 cantidad DECIMAL(12,3) NOT NULL,unitario DECIMAL(14,2) NOT NULL,
 importe AS CONVERT(DECIMAL(19,2),ROUND(cantidad*unitario,2)) PERSISTED,
 fecha DATE NOT NULL,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT CK_DmvTallerCosto CHECK(tipo IN ('REPUESTO','MANO_OBRA','TRANSPORTE','OTRO') AND cantidad>0 AND unitario>=0 AND (id_producto IS NULL OR tipo='REPUESTO'))
 );
 CREATE INDEX IX_DmvTallerRegistros_servicio ON dbo.DmvTallerRegistros(id_servicio,id_registro);
 CREATE INDEX IX_DmvTallerCostos_servicio ON dbo.DmvTallerCostos(id_servicio,id_costo);
 END
 ELSE IF OBJECT_ID('dbo.DmvTallerRegistros','U') IS NULL OR OBJECT_ID('dbo.DmvTallerCostos','U') IS NULL THROW 51102,'Esquema parcial, requiere revision.',1;
 COMMIT;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;

SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRAN;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource='DMV_FICHAS_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 51160,'No se obtuvo bloqueo de migracion.',1;
 IF OBJECT_ID('dbo.Productos','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL THROW 51161,'Falta esquema de productos o usuarios.',1;
 IF OBJECT_ID('dbo.DmvFichasProducto','U') IS NULL
 BEGIN
 CREATE TABLE dbo.DmvFichasProducto(
 id_producto INT PRIMARY KEY REFERENCES dbo.Productos(id_producto),
 marca NVARCHAR(100) NOT NULL,modelo NVARCHAR(100) NOT NULL,fabricante NVARCHAR(120) NOT NULL,material NVARCHAR(160) NOT NULL,
 dimensiones NVARCHAR(160) NOT NULL,peso NVARCHAR(80) NOT NULL,potencia NVARCHAR(100) NOT NULL,tension NVARCHAR(100) NOT NULL,
 capacidad NVARCHAR(160) NOT NULL,garantia NVARCHAR(160) NOT NULL,especificaciones NVARCHAR(2500) NOT NULL,seguridad NVARCHAR(1500) NOT NULL,
 foto VARCHAR(MAX) NULL,version INT NOT NULL DEFAULT 1,actualizado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),actualizado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT CK_DmvFichas_foto CHECK(foto IS NULL OR DATALENGTH(foto)<=240000),CONSTRAINT CK_DmvFichas_version CHECK(version>0)
 );
 END
 COMMIT;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;

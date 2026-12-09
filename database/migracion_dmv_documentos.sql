SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRAN;
 DECLARE @lock INT;
 EXEC @lock=sys.sp_getapplock @Resource='DMV_DOCUMENTOS_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 51900,'No se obtuvo bloqueo de migracion.',1;
 IF OBJECT_ID('dbo.Usuarios','U') IS NULL THROW 51901,'Falta esquema de usuarios.',1;
 IF OBJECT_ID('dbo.DmvDocumentos','U') IS NULL
 CREATE TABLE dbo.DmvDocumentos(
 id_documento INT IDENTITY PRIMARY KEY,titulo NVARCHAR(180) NOT NULL,tipo VARCHAR(25) NOT NULL,referencia NVARCHAR(120) NOT NULL,
 creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),version_actual INT NOT NULL DEFAULT 1,
 CONSTRAINT CK_DmvDoc_tipo CHECK(tipo IN('CONTRATO','ACTA','CERTIFICADO','INFORME_TECNICO','ORDEN_COMPRA','OTRO')),CONSTRAINT CK_DmvDoc_version CHECK(version_actual>0));
 IF OBJECT_ID('dbo.DmvDocumentoVersiones','U') IS NULL
 CREATE TABLE dbo.DmvDocumentoVersiones(
 id_documento INT NOT NULL REFERENCES dbo.DmvDocumentos(id_documento),version INT NOT NULL,nombre_archivo NVARCHAR(180) NOT NULL,contenido VARCHAR(MAX) NOT NULL,
 bytes INT NOT NULL,sha256 CHAR(64) NOT NULL,nota NVARCHAR(500) NOT NULL,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT PK_DmvDocVersion PRIMARY KEY(id_documento,version),CONSTRAINT CK_DmvDocVersion_bytes CHECK(bytes BETWEEN 16 AND 524288 AND DATALENGTH(contenido)<=699052),CONSTRAINT CK_DmvDocVersion_num CHECK(version>0));
 COMMIT;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;

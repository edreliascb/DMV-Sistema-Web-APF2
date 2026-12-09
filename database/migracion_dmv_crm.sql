SET XACT_ABORT ON; SET NOCOUNT ON;
BEGIN TRY BEGIN TRAN;
DECLARE @lock INT; EXEC @lock=sys.sp_getapplock @Resource='DMV_CRM_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 52400,'No se obtuvo bloqueo.',1;
IF OBJECT_ID('dbo.Clientes','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.Cotizaciones','U') IS NULL THROW 52401,'Faltan tablas comerciales.',1;
IF OBJECT_ID('dbo.DmvOportunidades','U') IS NULL
BEGIN
CREATE TABLE dbo.DmvOportunidades(id_oportunidad INT IDENTITY PRIMARY KEY,id_cliente INT NOT NULL REFERENCES dbo.Clientes(id_cliente),id_responsable INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),id_cotizacion INT NULL REFERENCES dbo.Cotizaciones(id_cotizacion),titulo NVARCHAR(160) NOT NULL,monto DECIMAL(12,2) NOT NULL CHECK(monto>=0),estado VARCHAR(20) NOT NULL DEFAULT 'NUEVA' CHECK(estado IN('NUEVA','CONTACTADA','NEGOCIACION','GANADA','PERDIDA')),proxima_fecha DATE NULL,proxima_accion NVARCHAR(180) NOT NULL DEFAULT '',version INT NOT NULL DEFAULT 1,creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),actualizado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME());
CREATE UNIQUE INDEX UX_DmvCrmCot ON dbo.DmvOportunidades(id_cotizacion) WHERE id_cotizacion IS NOT NULL;
CREATE INDEX IX_DmvCrmAgenda ON dbo.DmvOportunidades(estado,proxima_fecha);
END;
IF OBJECT_ID('dbo.DmvCrmEventos','U') IS NULL
CREATE TABLE dbo.DmvCrmEventos(id_evento BIGINT IDENTITY PRIMARY KEY,id_oportunidad INT NOT NULL REFERENCES dbo.DmvOportunidades(id_oportunidad),version INT NOT NULL,estado VARCHAR(20) NOT NULL,canal VARCHAR(20) NOT NULL,nota NVARCHAR(300) NOT NULL,id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT UQ_DmvCrmEvento UNIQUE(id_oportunidad,version));
COMMIT; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;

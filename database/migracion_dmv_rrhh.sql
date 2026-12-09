SET XACT_ABORT ON; SET NOCOUNT ON;
BEGIN TRY
BEGIN TRAN;
DECLARE @lock INT;
EXEC @lock=sys.sp_getapplock @Resource='DMV_RRHH_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 52100,'No se obtuvo bloqueo.',1;
IF OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.DmvProyectos','U') IS NULL OR OBJECT_ID('dbo.Servicios','U') IS NULL THROW 52101,'Faltan tablas de fases previas.',1;
IF OBJECT_ID('dbo.DmvTrabajadores','U') IS NULL
CREATE TABLE dbo.DmvTrabajadores(id_trabajador INT IDENTITY PRIMARY KEY,codigo VARCHAR(30) NOT NULL UNIQUE,nombre NVARCHAR(160) NOT NULL,area NVARCHAR(80) NOT NULL,cargo NVARCHAR(80) NOT NULL,ingreso DATE NOT NULL,horario NVARCHAR(100) NOT NULL,activo BIT NOT NULL DEFAULT 1,version INT NOT NULL DEFAULT 1,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME());
IF OBJECT_ID('dbo.DmvAsistencia','U') IS NULL
CREATE TABLE dbo.DmvAsistencia(id_asistencia INT IDENTITY PRIMARY KEY,id_trabajador INT NOT NULL REFERENCES dbo.DmvTrabajadores(id_trabajador),fecha DATE NOT NULL,entrada TIME(0) NULL,salida TIME(0) NULL,estado VARCHAR(15) NOT NULL,nota NVARCHAR(300) NOT NULL,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT UQ_DmvAsistencia UNIQUE(id_trabajador,fecha),CONSTRAINT CK_DmvAsistencia CHECK((estado='PRESENTE' AND entrada IS NOT NULL AND salida IS NOT NULL AND salida>entrada) OR (estado IN('AUSENTE','JUSTIFICADO') AND entrada IS NULL AND salida IS NULL)));
IF OBJECT_ID('dbo.DmvPermisos','U') IS NULL
CREATE TABLE dbo.DmvPermisos(id_permiso INT IDENTITY PRIMARY KEY,id_trabajador INT NOT NULL REFERENCES dbo.DmvTrabajadores(id_trabajador),tipo VARCHAR(15) NOT NULL,inicio DATE NOT NULL,fin DATE NOT NULL,estado VARCHAR(15) NOT NULL DEFAULT 'PENDIENTE',nota NVARCHAR(300) NOT NULL,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT CK_DmvPermiso CHECK(fin>=inicio AND tipo IN('PERMISO','VACACIONES') AND estado IN('PENDIENTE','APROBADO','RECHAZADO','CANCELADO')));
IF OBJECT_ID('dbo.DmvPersonalActividades','U') IS NULL
CREATE TABLE dbo.DmvPersonalActividades(id_actividad INT IDENTITY PRIMARY KEY,id_trabajador INT NOT NULL REFERENCES dbo.DmvTrabajadores(id_trabajador),titulo NVARCHAR(160) NOT NULL,fecha DATE NOT NULL,estado VARCHAR(15) NOT NULL DEFAULT 'PENDIENTE',id_proyecto INT NULL REFERENCES dbo.DmvProyectos(id_proyecto),id_servicio INT NULL REFERENCES dbo.Servicios(id_servicio),nota NVARCHAR(300) NOT NULL,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT CK_DmvPersonalActividad CHECK(estado IN('PENDIENTE','EN_CURSO','FINALIZADO','CANCELADO') AND (id_proyecto IS NULL OR id_servicio IS NULL)));
COMMIT;
END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;

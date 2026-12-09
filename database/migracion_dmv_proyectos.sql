SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRAN;
 DECLARE @lock INT;
 EXEC @lock = sys.sp_getapplock @Resource='DMV_PROYECTOS_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock < 0 THROW 51000, 'No se obtuvo bloqueo de migracion.', 1;
 IF OBJECT_ID('dbo.Clientes','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.Productos','U') IS NULL THROW 51001,'Esquema DMV no encontrado.',1;
 IF OBJECT_ID('dbo.DmvProyectos','U') IS NULL AND OBJECT_ID('dbo.DmvProyectoActividades','U') IS NULL AND OBJECT_ID('dbo.DmvProyectoCostos','U') IS NULL
 BEGIN
 CREATE TABLE dbo.DmvProyectos (
  id_proyecto INT IDENTITY PRIMARY KEY, nombre NVARCHAR(180) NOT NULL, descripcion NVARCHAR(1000) NOT NULL,
  id_cliente INT NOT NULL REFERENCES dbo.Clientes(id_cliente), id_responsable INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),
  inicio DATE NOT NULL, fin DATE NOT NULL, presupuesto DECIMAL(14,2) NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'PLANIFICADO', creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),
  creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(), actualizado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT CK_DmvProyectos_fechas CHECK(fin>=inicio), CONSTRAINT CK_DmvProyectos_pres CHECK(presupuesto>=0),
  CONSTRAINT CK_DmvProyectos_estado CHECK(estado IN ('PLANIFICADO','EN_CURSO','PAUSADO','FINALIZADO','CANCELADO'))
 );
 CREATE TABLE dbo.DmvProyectoActividades (
  id_actividad INT IDENTITY PRIMARY KEY,id_proyecto INT NOT NULL REFERENCES dbo.DmvProyectos(id_proyecto),
  nombre NVARCHAR(180) NOT NULL,inicio DATE NOT NULL,fin DATE NOT NULL,avance INT NOT NULL DEFAULT 0,
  creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario), actualizado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT CK_DmvProyectoActividad CHECK(fin>=inicio AND avance BETWEEN 0 AND 100)
 );
 CREATE TABLE dbo.DmvProyectoCostos (
  id_costo INT IDENTITY PRIMARY KEY,id_proyecto INT NOT NULL REFERENCES dbo.DmvProyectos(id_proyecto),
  tipo VARCHAR(20) NOT NULL,descripcion NVARCHAR(250) NOT NULL,id_producto INT NULL REFERENCES dbo.Productos(id_producto),
  cantidad DECIMAL(12,3) NOT NULL,unitario DECIMAL(14,2) NOT NULL,
  importe AS CONVERT(DECIMAL(19,2),ROUND(cantidad*unitario,2)) PERSISTED,
  fecha DATE NOT NULL,creado_por INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT CK_DmvProyectoCosto CHECK(tipo IN ('MATERIAL','MANO_OBRA','TRANSPORTE','OTRO') AND cantidad>0 AND unitario>=0 AND (id_producto IS NULL OR tipo='MATERIAL'))
 );
 CREATE INDEX IX_DmvProyectoActividades_proyecto ON dbo.DmvProyectoActividades(id_proyecto,id_actividad);
 CREATE INDEX IX_DmvProyectoCostos_proyecto ON dbo.DmvProyectoCostos(id_proyecto,id_costo);
 END
 ELSE IF OBJECT_ID('dbo.DmvProyectos','U') IS NULL OR OBJECT_ID('dbo.DmvProyectoActividades','U') IS NULL OR OBJECT_ID('dbo.DmvProyectoCostos','U') IS NULL THROW 51002,'Esquema parcial, requiere revision.',1;
 COMMIT;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;

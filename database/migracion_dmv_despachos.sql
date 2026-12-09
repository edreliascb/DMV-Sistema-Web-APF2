SET XACT_ABORT ON; SET NOCOUNT ON;
BEGIN TRY BEGIN TRAN;
DECLARE @lock INT; EXEC @lock=sys.sp_getapplock @Resource='DMV_DESPACHOS_SCHEMA_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 52300,'No se obtuvo bloqueo.',1;
IF OBJECT_ID('dbo.Ventas','U') IS NULL OR OBJECT_ID('dbo.DetalleVenta','U') IS NULL OR OBJECT_ID('dbo.Clientes','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.DmvActivos','U') IS NULL OR OBJECT_ID('dbo.DmvTrabajadores','U') IS NULL THROW 52301,'Faltan ventas, activos o RRHH.',1;
IF OBJECT_ID('dbo.DmvDespachos','U') IS NULL
CREATE TABLE dbo.DmvDespachos(id_despacho INT IDENTITY PRIMARY KEY,id_venta INT NOT NULL UNIQUE REFERENCES dbo.Ventas(id_venta),id_activo INT NOT NULL REFERENCES dbo.DmvActivos(id_activo),id_trabajador INT NOT NULL REFERENCES dbo.DmvTrabajadores(id_trabajador),fecha_programada DATE NOT NULL,destino NVARCHAR(250) NOT NULL,ruta NVARCHAR(120) NOT NULL,estado VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADO',receptor NVARCHAR(120) NULL,entregado DATETIME2 NULL,version INT NOT NULL DEFAULT 1,creado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),actualizado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT CK_DmvDespachoEstado CHECK(estado IN('PROGRAMADO','EN_RUTA','INCIDENCIA','ENTREGADO','CANCELADO') AND ((estado='ENTREGADO' AND receptor IS NOT NULL AND entregado IS NOT NULL) OR (estado<>'ENTREGADO' AND receptor IS NULL AND entregado IS NULL))));
IF OBJECT_ID('dbo.DmvDespachoEventos','U') IS NULL
CREATE TABLE dbo.DmvDespachoEventos(id_evento BIGINT IDENTITY PRIMARY KEY,id_despacho INT NOT NULL REFERENCES dbo.DmvDespachos(id_despacho),version INT NOT NULL,estado VARCHAR(20) NOT NULL,nota NVARCHAR(300) NOT NULL,id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT UQ_DmvDespachoEvento UNIQUE(id_despacho,version));
COMMIT; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;

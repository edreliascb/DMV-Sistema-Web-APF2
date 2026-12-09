SET XACT_ABORT ON; SET NOCOUNT ON;
BEGIN TRY BEGIN TRAN;
DECLARE @lock INT; EXEC @lock=sys.sp_getapplock @Resource='DMV_PORTAL_PROVEEDORES_V1',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 52900,'No se obtuvo bloqueo.',1;
IF OBJECT_ID('dbo.Proveedores','U') IS NULL OR OBJECT_ID('dbo.Usuarios','U') IS NULL OR OBJECT_ID('dbo.OrdenesCompra','U') IS NULL OR OBJECT_ID('dbo.OrdenCompraDetalle','U') IS NULL OR OBJECT_ID('dbo.RecepcionesCompra','U') IS NULL OR OBJECT_ID('dbo.Productos','U') IS NULL THROW 52901,'Esquema DMV no disponible.',1;
IF OBJECT_ID('dbo.DmvPortalProveedores','U') IS NULL AND OBJECT_ID('dbo.DmvPortalProveedoresEventos','U') IS NULL
BEGIN
 CREATE TABLE dbo.DmvPortalProveedores(id_proveedor INT PRIMARY KEY REFERENCES dbo.Proveedores(id_proveedor),clave_hash CHAR(64) NULL,activo BIT NOT NULL DEFAULT 1,sesion_hash CHAR(64) NULL,expira DATETIME2 NULL,actualizado DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),CONSTRAINT CK_DmvPortalProvCred CHECK((activo=1 AND clave_hash IS NOT NULL) OR (activo=0 AND clave_hash IS NULL AND sesion_hash IS NULL AND expira IS NULL)),CONSTRAINT CK_DmvPortalProvSesion CHECK((sesion_hash IS NULL AND expira IS NULL) OR (sesion_hash IS NOT NULL AND expira IS NOT NULL)));
 CREATE UNIQUE INDEX UX_DmvPortalProvClave ON dbo.DmvPortalProveedores(clave_hash) WHERE clave_hash IS NOT NULL;
 CREATE UNIQUE INDEX UX_DmvPortalProvSesion ON dbo.DmvPortalProveedores(sesion_hash) WHERE sesion_hash IS NOT NULL;
 CREATE TABLE dbo.DmvPortalProveedoresEventos(id_evento BIGINT IDENTITY PRIMARY KEY,id_proveedor INT NOT NULL REFERENCES dbo.Proveedores(id_proveedor),id_usuario INT NOT NULL REFERENCES dbo.Usuarios(id_usuario),accion VARCHAR(12) NOT NULL CHECK(accion IN('EMITIR','REVOCAR')),fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME());
END
ELSE IF OBJECT_ID('dbo.DmvPortalProveedores','U') IS NULL OR OBJECT_ID('dbo.DmvPortalProveedoresEventos','U') IS NULL THROW 52902,'Esquema parcial, requiere revision.',1;
COMMIT; END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;

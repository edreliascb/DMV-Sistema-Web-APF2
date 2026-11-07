/* =========================================================
   PROYECTO: DMV SUMINISTROS E INGENIERÍA
   BASE DE DATOS: DMV_APF2_DB
   CURSO INTEGRADOR II - APF2
   ========================================================= */

USE master;
GO

/* =========================================================
   1. CREAR BASE DE DATOS
   ========================================================= */

IF DB_ID('DMV_APF2_DB') IS NULL
BEGIN
    CREATE DATABASE DMV_APF2_DB;
END
GO

USE DMV_APF2_DB;
GO


/* =========================================================
   2. TABLA ROLES
   ========================================================= */

CREATE TABLE Roles (
    id_rol INT IDENTITY(1,1) PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(200),
    estado BIT NOT NULL DEFAULT 1
);
GO


/* =========================================================
   3. TABLA USUARIOS
   ========================================================= */

CREATE TABLE Usuarios (
    id_usuario INT IDENTITY(1,1) PRIMARY KEY,
    id_rol INT NOT NULL,

    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,

    correo VARCHAR(150),
    usuario VARCHAR(80) NOT NULL UNIQUE,

    password_hash VARCHAR(255) NOT NULL,

    estado BIT NOT NULL DEFAULT 1,

    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Usuarios_Roles
        FOREIGN KEY (id_rol)
        REFERENCES Roles(id_rol)
);
GO


/* =========================================================
   4. TABLA CLIENTES
   ========================================================= */

CREATE TABLE Clientes (
    id_cliente INT IDENTITY(1,1) PRIMARY KEY,

    tipo_documento VARCHAR(20),

    numero_documento VARCHAR(20),

    nombres_razon_social VARCHAR(180) NOT NULL,

    direccion VARCHAR(250),

    telefono VARCHAR(30),

    correo VARCHAR(150),

    estado BIT NOT NULL DEFAULT 1,

    fecha_registro DATETIME NOT NULL DEFAULT GETDATE()
);
GO


/* =========================================================
   5. TABLA CATEGORIAS
   ========================================================= */

CREATE TABLE Categorias (
    id_categoria INT IDENTITY(1,1) PRIMARY KEY,

    nombre VARCHAR(100) NOT NULL UNIQUE,

    descripcion VARCHAR(300),

    estado BIT NOT NULL DEFAULT 1
);
GO


/* =========================================================
   6. TABLA PRODUCTOS
   ========================================================= */

CREATE TABLE Productos (
    id_producto INT IDENTITY(1,1) PRIMARY KEY,

    id_categoria INT NULL,

    codigo VARCHAR(50) NOT NULL UNIQUE,

    nombre VARCHAR(180) NOT NULL,

    descripcion VARCHAR(500),

    precio DECIMAL(12,2) NOT NULL DEFAULT 0,

    stock INT NOT NULL DEFAULT 0,

    stock_minimo INT NOT NULL DEFAULT 5,

    estado BIT NOT NULL DEFAULT 1,

    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Productos_Categorias
        FOREIGN KEY (id_categoria)
        REFERENCES Categorias(id_categoria),

    CONSTRAINT CK_Productos_Precio
        CHECK (precio >= 0),

    CONSTRAINT CK_Productos_Stock
        CHECK (stock >= 0),

    CONSTRAINT CK_Productos_StockMinimo
        CHECK (stock_minimo >= 0)
);
GO


/* =========================================================
   6.1 TABLA KARDEX DE INVENTARIO
   ========================================================= */

CREATE TABLE KardexInventario (
    id_movimiento INT IDENTITY(1,1) PRIMARY KEY,

    id_producto INT NOT NULL,

    id_usuario INT NULL,

    tipo_movimiento VARCHAR(30) NOT NULL,

    cantidad INT NOT NULL,

    stock_anterior INT NOT NULL,

    stock_nuevo INT NOT NULL,

    referencia_tipo VARCHAR(30) NULL,

    referencia_id INT NULL,

    descripcion VARCHAR(250) NULL,

    fecha DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_KardexInventario_Producto
        FOREIGN KEY (id_producto)
        REFERENCES Productos(id_producto),

    CONSTRAINT FK_KardexInventario_Usuario
        FOREIGN KEY (id_usuario)
        REFERENCES Usuarios(id_usuario),

    CONSTRAINT CK_KardexInventario_Cantidad
        CHECK (cantidad >= 0),

    CONSTRAINT CK_KardexInventario_Stocks
        CHECK (stock_anterior >= 0 AND stock_nuevo >= 0)
);
GO

CREATE INDEX IX_KardexInventario_ProductoFecha
    ON KardexInventario(id_producto, fecha DESC);
GO


/* =========================================================
   7. TABLA PROVEEDORES
   ========================================================= */

CREATE TABLE Proveedores (
    id_proveedor INT IDENTITY(1,1) PRIMARY KEY,

    ruc_documento VARCHAR(30),

    razon_social VARCHAR(180) NOT NULL,

    direccion VARCHAR(250),

    telefono VARCHAR(30),

    correo VARCHAR(150),

    estado BIT NOT NULL DEFAULT 1,

    fecha_registro DATETIME NOT NULL DEFAULT GETDATE()
);
GO


/* =========================================================
   8. TABLA COTIZACIONES
   ========================================================= */

CREATE TABLE Cotizaciones (
    id_cotizacion INT IDENTITY(1,1) PRIMARY KEY,

    id_cliente INT NOT NULL,

    id_usuario INT NOT NULL,

    fecha DATETIME NOT NULL DEFAULT GETDATE(),

    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,

    igv DECIMAL(12,2) NOT NULL DEFAULT 0,

    total DECIMAL(12,2) NOT NULL DEFAULT 0,

    estado VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',

    validez_dias INT NOT NULL DEFAULT 15,

    fecha_vencimiento DATE NULL,

    observaciones NVARCHAR(1000) NULL,

    condiciones_comerciales NVARCHAR(1000) NULL,

    CONSTRAINT FK_Cotizaciones_Clientes
        FOREIGN KEY (id_cliente)
        REFERENCES Clientes(id_cliente),

    CONSTRAINT FK_Cotizaciones_Usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES Usuarios(id_usuario)
);
GO


/* =========================================================
   9. TABLA DETALLE COTIZACION
   ========================================================= */

CREATE TABLE DetalleCotizacion (
    id_detalle_cotizacion INT IDENTITY(1,1) PRIMARY KEY,

    id_cotizacion INT NOT NULL,

    id_producto INT NOT NULL,

    cantidad INT NOT NULL,

    precio_unitario DECIMAL(12,2) NOT NULL,

    subtotal DECIMAL(12,2) NOT NULL,

    CONSTRAINT FK_DetalleCotizacion_Cotizacion
        FOREIGN KEY (id_cotizacion)
        REFERENCES Cotizaciones(id_cotizacion),

    CONSTRAINT FK_DetalleCotizacion_Producto
        FOREIGN KEY (id_producto)
        REFERENCES Productos(id_producto),

    CONSTRAINT CK_DetalleCotizacion_Cantidad
        CHECK (cantidad > 0)
);
GO


CREATE UNIQUE INDEX UX_DetalleCotizacion_CotizacionProducto
    ON DetalleCotizacion(id_cotizacion, id_producto);
GO


/* =========================================================
   10. TABLA VENTAS
   ========================================================= */

CREATE TABLE Ventas (
    id_venta INT IDENTITY(1,1) PRIMARY KEY,

    id_cliente INT NOT NULL,

    id_usuario INT NOT NULL,

    id_cotizacion INT NULL,

    id_servicio INT NULL,

    origen VARCHAR(20) NOT NULL DEFAULT 'COTIZACION',

    fecha DATETIME NOT NULL DEFAULT GETDATE(),

    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,

    igv DECIMAL(12,2) NOT NULL DEFAULT 0,

    total DECIMAL(12,2) NOT NULL DEFAULT 0,

    metodo_pago VARCHAR(30) NOT NULL DEFAULT 'EFECTIVO',

    estado VARCHAR(30) NOT NULL DEFAULT 'REGISTRADA',

    CONSTRAINT FK_Ventas_Clientes
        FOREIGN KEY (id_cliente)
        REFERENCES Clientes(id_cliente),

    CONSTRAINT FK_Ventas_Usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES Usuarios(id_usuario),

    CONSTRAINT FK_Ventas_Cotizaciones
        FOREIGN KEY (id_cotizacion)
        REFERENCES Cotizaciones(id_cotizacion)
);
GO


CREATE UNIQUE INDEX UX_Ventas_IdCotizacion
    ON Ventas(id_cotizacion)
    WHERE id_cotizacion IS NOT NULL;
GO


/* =========================================================
   11. TABLA DETALLE VENTA
   ========================================================= */

CREATE TABLE DetalleVenta (
    id_detalle_venta INT IDENTITY(1,1) PRIMARY KEY,

    id_venta INT NOT NULL,

    id_producto INT NOT NULL,

    cantidad INT NOT NULL,

    precio_unitario DECIMAL(12,2) NOT NULL,

    subtotal DECIMAL(12,2) NOT NULL,

    CONSTRAINT FK_DetalleVenta_Venta
        FOREIGN KEY (id_venta)
        REFERENCES Ventas(id_venta),

    CONSTRAINT FK_DetalleVenta_Producto
        FOREIGN KEY (id_producto)
        REFERENCES Productos(id_producto),

    CONSTRAINT CK_DetalleVenta_Cantidad
        CHECK (cantidad > 0)
);
GO


/* =========================================================
   12. TABLA SERVICIOS
   ========================================================= */

CREATE TABLE Servicios (
    id_servicio INT IDENTITY(1,1) PRIMARY KEY,

    id_cliente INT NOT NULL,

    id_tecnico INT NULL,

    descripcion VARCHAR(1000) NOT NULL,

    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),

    fecha_atencion DATETIME NULL,

    estado VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',

    observaciones VARCHAR(1000),

    CONSTRAINT FK_Servicios_Clientes
        FOREIGN KEY (id_cliente)
        REFERENCES Clientes(id_cliente),

    CONSTRAINT FK_Servicios_Tecnicos
        FOREIGN KEY (id_tecnico)
        REFERENCES Usuarios(id_usuario)
);
GO


/* =========================================================
   12.1 INTEGRACIÓN SERVICIO -> VENTA
   ========================================================= */

ALTER TABLE Ventas
ADD CONSTRAINT FK_Ventas_Servicios
    FOREIGN KEY (id_servicio)
    REFERENCES Servicios(id_servicio);
GO

CREATE UNIQUE INDEX UQ_Ventas_IdServicio
    ON Ventas(id_servicio)
    WHERE id_servicio IS NOT NULL;
GO

CREATE TABLE DetalleVentaServicio (
    id_detalle_servicio INT IDENTITY(1,1) PRIMARY KEY,
    id_venta INT NOT NULL,
    id_servicio INT NULL,
    descripcion VARCHAR(1000) NOT NULL,
    cantidad DECIMAL(12,2) NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    unidad_medida VARCHAR(3) NOT NULL DEFAULT 'ZZ',
    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_DetalleVentaServicio_Venta
        FOREIGN KEY (id_venta)
        REFERENCES Ventas(id_venta),

    CONSTRAINT FK_DetalleVentaServicio_Servicio
        FOREIGN KEY (id_servicio)
        REFERENCES Servicios(id_servicio),

    CONSTRAINT CK_DetalleVentaServicio_Cantidad
        CHECK (cantidad > 0),

    CONSTRAINT CK_DetalleVentaServicio_Precio
        CHECK (precio_unitario >= 0),

    CONSTRAINT CK_DetalleVentaServicio_Subtotal
        CHECK (subtotal >= 0)
);
GO

CREATE INDEX IX_DetalleVentaServicio_Venta
    ON DetalleVentaServicio(id_venta);
GO

CREATE INDEX IX_DetalleVentaServicio_Servicio
    ON DetalleVentaServicio(id_servicio);
GO


/* =========================================================
   13. TABLA COMPRAS
   ========================================================= */

CREATE TABLE Compras (
    id_compra INT IDENTITY(1,1) PRIMARY KEY,

    id_proveedor INT NOT NULL,

    id_usuario INT NOT NULL,

    fecha DATETIME NOT NULL DEFAULT GETDATE(),

    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,

    igv DECIMAL(12,2) NOT NULL DEFAULT 0,

    total DECIMAL(12,2) NOT NULL DEFAULT 0,

    metodo_pago VARCHAR(30) NOT NULL DEFAULT 'EFECTIVO',

    estado VARCHAR(30) NOT NULL DEFAULT 'REGISTRADA',

    CONSTRAINT FK_Compras_Proveedores
        FOREIGN KEY (id_proveedor)
        REFERENCES Proveedores(id_proveedor),

    CONSTRAINT FK_Compras_Usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES Usuarios(id_usuario)
);
GO


/* =========================================================
   14. TABLA DETALLE COMPRA
   ========================================================= */

CREATE TABLE DetalleCompra (
    id_detalle_compra INT IDENTITY(1,1) PRIMARY KEY,

    id_compra INT NOT NULL,

    id_producto INT NOT NULL,

    cantidad INT NOT NULL,

    costo_unitario DECIMAL(12,2) NOT NULL,

    subtotal DECIMAL(12,2) NOT NULL,

    CONSTRAINT FK_DetalleCompra_Compra
        FOREIGN KEY (id_compra)
        REFERENCES Compras(id_compra),

    CONSTRAINT FK_DetalleCompra_Producto
        FOREIGN KEY (id_producto)
        REFERENCES Productos(id_producto),

    CONSTRAINT CK_DetalleCompra_Cantidad
        CHECK (cantidad > 0)
);
GO


CREATE UNIQUE INDEX UX_DetalleCompra_CompraProducto
    ON DetalleCompra(id_compra, id_producto);
GO


/* =========================================================
   15. TABLA CAJA
   ========================================================= */

CREATE TABLE Caja (
    id_caja INT IDENTITY(1,1) PRIMARY KEY,

    fecha_apertura DATETIME NOT NULL DEFAULT GETDATE(),

    fecha_cierre DATETIME NULL,

    saldo_inicial DECIMAL(12,2) NOT NULL DEFAULT 0,

    saldo_final DECIMAL(12,2) NULL,

    estado VARCHAR(20) NOT NULL DEFAULT 'ABIERTA'
);
GO


CREATE UNIQUE INDEX UX_Caja_UnicaAbierta
    ON Caja(estado)
    WHERE estado = 'ABIERTA';
GO


/* =========================================================
   16. TABLA MOVIMIENTOS DE CAJA
   ========================================================= */

CREATE TABLE MovimientosCaja (
    id_movimiento INT IDENTITY(1,1) PRIMARY KEY,

    id_caja INT NOT NULL,

    id_usuario INT NOT NULL,

    tipo_movimiento VARCHAR(20) NOT NULL,

    concepto VARCHAR(300) NOT NULL,

    monto DECIMAL(12,2) NOT NULL,

    fecha DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_MovimientosCaja_Caja
        FOREIGN KEY (id_caja)
        REFERENCES Caja(id_caja),

    CONSTRAINT FK_MovimientosCaja_Usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES Usuarios(id_usuario),

    CONSTRAINT CK_MovimientosCaja_Tipo
        CHECK (tipo_movimiento IN ('INGRESO', 'EGRESO')),

    CONSTRAINT CK_MovimientosCaja_Monto
        CHECK (monto > 0)
);
GO


/* =========================================================
   17. INSERTAR ROLES
   ========================================================= */

INSERT INTO Roles (
    nombre_rol,
    descripcion
)
VALUES
(
    'ADMINISTRADOR',
    'Acceso completo al sistema'
),
(
    'VENTAS',
    'Gestión de clientes, cotizaciones y ventas'
),
(
    'TECNICO',
    'Gestión de servicios técnicos'
),
(
    'CAJA',
    'Gestión de compras y caja'
);
GO


/* =========================================================
   18. INSERTAR CATEGORIAS
   ========================================================= */

INSERT INTO Categorias (
    nombre,
    descripcion
)
VALUES
(
    'Vibración Industrial',
    'Equipos y componentes relacionados con vibración industrial'
),
(
    'Rodamientos',
    'Rodamientos y chumaceras'
),
(
    'Transmisión de Potencia',
    'Elementos de transmisión de potencia'
);
GO


/* =========================================================
   19. INSERTAR CLIENTE DE PRUEBA
   ========================================================= */

INSERT INTO Clientes (
    tipo_documento,
    numero_documento,
    nombres_razon_social,
    direccion,
    telefono,
    correo
)
VALUES (
    'RUC',
    '20123456789',
    'Cliente Industrial Demo',
    'Lima - Perú',
    '999999999',
    'cliente@demo.pe'
);
GO


/* =========================================================
   20. INSERTAR PRODUCTOS DE PRUEBA
   ========================================================= */

INSERT INTO Productos (
    id_categoria,
    codigo,
    nombre,
    descripcion,
    precio,
    stock
)
VALUES
(
    1,
    'PROD-001',
    'Vibrador Industrial Demo',
    'Producto utilizado para pruebas del sistema',
    250.00,
    20
),
(
    2,
    'PROD-002',
    'Rodamiento Industrial Demo',
    'Rodamiento utilizado para pruebas',
    80.00,
    50
),
(
    3,
    'PROD-003',
    'Acoplamiento Industrial Demo',
    'Elemento de transmisión de potencia',
    150.00,
    30
);
GO


/* =========================================================
   21. INSERTAR PROVEEDOR DE PRUEBA
   ========================================================= */

INSERT INTO Proveedores (
    ruc_documento,
    razon_social,
    direccion,
    telefono,
    correo
)
VALUES
(
    '20987654321',
    'Proveedor Industrial Demo',
    'Lima - Perú',
    '988888888',
    'proveedor@demo.pe'
);
GO


/* =========================================================
   22. CAJA
   La caja se abre desde el sistema web.
   ========================================================= */


/* =========================================================
   23. COMPROBAR TABLAS
   ========================================================= */

SELECT * FROM Roles;
SELECT * FROM Categorias;
SELECT * FROM Clientes;
SELECT * FROM Productos;
SELECT * FROM Proveedores;
SELECT * FROM Caja;
GO


PRINT '==============================================';
PRINT 'BASE DE DATOS DMV_APF2_DB CREADA CORRECTAMENTE';
PRINT '==============================================';
GO

/* =========================================================
   APF3 - SOLICITUDES DE SERVICIO TI
   ========================================================= */

IF OBJECT_ID(N'dbo.SolicitudesTI', N'U') IS NULL
BEGIN

    CREATE TABLE SolicitudesTI (
        id_solicitud INT IDENTITY(1,1) PRIMARY KEY,
        id_solicitante INT NOT NULL,
        id_responsable INT NULL,
        tipo VARCHAR(20) NOT NULL,
        asunto VARCHAR(180) NOT NULL,
        descripcion VARCHAR(1200) NOT NULL,
        prioridad VARCHAR(15) NOT NULL,
        sla_horas INT NOT NULL DEFAULT 24,
        estado VARCHAR(25) NOT NULL DEFAULT 'REGISTRADA',
        solucion VARCHAR(1500) NULL,
        fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),
        fecha_atencion DATETIME NULL,
        fecha_resolucion DATETIME NULL,
        fecha_cierre DATETIME NULL,
        fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_SolicitudesTI_Solicitante
            FOREIGN KEY (id_solicitante)
            REFERENCES Usuarios(id_usuario),

        CONSTRAINT FK_SolicitudesTI_Responsable
            FOREIGN KEY (id_responsable)
            REFERENCES Usuarios(id_usuario),

        CONSTRAINT CK_SolicitudesTI_Tipo
            CHECK (tipo IN ('INFORMACION', 'ACCESO', 'SOPORTE')),

        CONSTRAINT CK_SolicitudesTI_Prioridad
            CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),

        CONSTRAINT CK_SolicitudesTI_Estado
            CHECK (estado IN ('REGISTRADA', 'EN ANALISIS', 'EN ATENCION', 'RESUELTA', 'CERRADA', 'RECHAZADA'))
    );

    CREATE INDEX IX_SolicitudesTI_Solicitante
        ON SolicitudesTI(id_solicitante);

    CREATE INDEX IX_SolicitudesTI_Estado
        ON SolicitudesTI(estado);

END;
GO


/* =========================================================
   APF3 - MÉTODOS DE PAGO E INTEGRACIÓN CON CAJA
   ========================================================= */

IF COL_LENGTH('dbo.Ventas', 'metodo_pago') IS NULL
BEGIN
    ALTER TABLE Ventas
    ADD metodo_pago VARCHAR(30) NULL;
END;
GO

IF COL_LENGTH('dbo.Compras', 'metodo_pago') IS NULL
BEGIN
    ALTER TABLE Compras
    ADD metodo_pago VARCHAR(30) NULL;
END;
GO

UPDATE Ventas
SET metodo_pago = 'EFECTIVO'
WHERE metodo_pago IS NULL OR LTRIM(RTRIM(metodo_pago)) = '';
GO

UPDATE Compras
SET metodo_pago = 'EFECTIVO'
WHERE metodo_pago IS NULL OR LTRIM(RTRIM(metodo_pago)) = '';
GO

/* =========================================================
   APF3 - COMPROBANTES ELECTRÓNICOS / SUNAT
   ========================================================= */

IF OBJECT_ID(N'dbo.ComprobantesElectronicos', N'U') IS NULL
BEGIN

    CREATE TABLE ComprobantesElectronicos (
        id_comprobante INT IDENTITY(1,1) PRIMARY KEY,
        id_venta INT NOT NULL,
        id_usuario INT NOT NULL,
        tipo_comprobante VARCHAR(10) NOT NULL,
        serie VARCHAR(4) NOT NULL,
        correlativo INT NOT NULL,
        fecha_emision DATETIME NOT NULL DEFAULT GETDATE(),
        moneda VARCHAR(3) NOT NULL DEFAULT 'PEN',
        subtotal DECIMAL(12,2) NOT NULL,
        igv DECIMAL(12,2) NOT NULL,
        total DECIMAL(12,2) NOT NULL,
        estado_sunat VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
        modo_envio VARCHAR(20) NOT NULL DEFAULT 'SIMULACION',
        codigo_respuesta VARCHAR(50) NULL,
        mensaje_respuesta VARCHAR(1200) NULL,
        ticket VARCHAR(120) NULL,
        xml_generado NVARCHAR(MAX) NULL,
        hash_documento VARCHAR(128) NULL,
        fecha_envio DATETIME NULL,
        fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_ComprobantesElectronicos_Venta
            FOREIGN KEY (id_venta)
            REFERENCES Ventas(id_venta),

        CONSTRAINT FK_ComprobantesElectronicos_Usuario
            FOREIGN KEY (id_usuario)
            REFERENCES Usuarios(id_usuario),

        CONSTRAINT UQ_ComprobantesElectronicos_Venta
            UNIQUE (id_venta),

        CONSTRAINT UQ_ComprobantesElectronicos_Numero
            UNIQUE (tipo_comprobante, serie, correlativo),

        CONSTRAINT CK_ComprobantesElectronicos_Tipo
            CHECK (tipo_comprobante IN ('BOLETA', 'FACTURA')),

        CONSTRAINT CK_ComprobantesElectronicos_Estado
            CHECK (estado_sunat IN ('PENDIENTE', 'ACEPTADO', 'RECHAZADO', 'ERROR')),

        CONSTRAINT CK_ComprobantesElectronicos_Modo
            CHECK (modo_envio IN ('SIMULACION', 'BETA', 'PRODUCCION'))
    );

    CREATE INDEX IX_ComprobantesElectronicos_Fecha
        ON ComprobantesElectronicos(fecha_emision);

    CREATE INDEX IX_ComprobantesElectronicos_Estado
        ON ComprobantesElectronicos(estado_sunat);

END;
GO


/* =========================================================
   APF3 - AUDITORÍA Y BITÁCORA DEL SISTEMA
   ========================================================= */

IF OBJECT_ID('dbo.AuditoriaSistema', 'U') IS NULL
BEGIN
    CREATE TABLE AuditoriaSistema (
        id_auditoria INT IDENTITY(1,1) PRIMARY KEY,

        id_usuario INT NULL,
        usuario VARCHAR(80) NULL,
        rol VARCHAR(50) NULL,

        modulo VARCHAR(80) NOT NULL,
        accion VARCHAR(80) NOT NULL,

        metodo VARCHAR(10) NULL,
        ruta VARCHAR(250) NULL,
        detalle VARCHAR(500) NULL,

        codigo_http INT NULL,
        ip VARCHAR(100) NULL,
        user_agent VARCHAR(300) NULL,

        fecha DATETIME NOT NULL DEFAULT GETDATE(),

        CONSTRAINT FK_AuditoriaSistema_Usuario
            FOREIGN KEY (id_usuario)
            REFERENCES Usuarios(id_usuario)
    );

    CREATE INDEX IX_AuditoriaSistema_Fecha
        ON AuditoriaSistema(fecha DESC);

    CREATE INDEX IX_AuditoriaSistema_Usuario
        ON AuditoriaSistema(id_usuario, fecha DESC);

    CREATE INDEX IX_AuditoriaSistema_Modulo
        ON AuditoriaSistema(modulo, fecha DESC);
END
GO

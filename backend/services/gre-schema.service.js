const { ejecutarConsulta } = require('../config/db');
let listo=false;
async function asegurarEsquemaGRE(){
 if(listo) return;
 await ejecutarConsulta(`
 IF COL_LENGTH('dbo.Almacenes','ubigeo') IS NULL ALTER TABLE dbo.Almacenes ADD ubigeo VARCHAR(6) NULL;
 IF COL_LENGTH('dbo.Almacenes','codigo_establecimiento_sunat') IS NULL ALTER TABLE dbo.Almacenes ADD codigo_establecimiento_sunat VARCHAR(10) NULL;
 IF OBJECT_ID(N'dbo.GuiasRemisionElectronicas',N'U') IS NULL BEGIN
  CREATE TABLE dbo.GuiasRemisionElectronicas(
   id_guia INT IDENTITY(1,1) PRIMARY KEY, tipo_guia VARCHAR(20) NOT NULL DEFAULT 'REMITENTE', serie VARCHAR(4) NOT NULL, correlativo INT NOT NULL,
   id_venta INT NULL, id_transferencia INT NULL, id_usuario INT NOT NULL, fecha_emision DATETIME NOT NULL DEFAULT GETDATE(), fecha_inicio_traslado DATE NOT NULL,
   motivo_codigo VARCHAR(2) NOT NULL, motivo_descripcion NVARCHAR(150) NULL, modalidad_transporte VARCHAR(2) NOT NULL,
   peso_total_kg DECIMAL(14,3) NOT NULL, destinatario_tipo_doc VARCHAR(2) NOT NULL, destinatario_documento VARCHAR(15) NOT NULL, destinatario_nombre NVARCHAR(250) NOT NULL,
   punto_partida_direccion NVARCHAR(300) NOT NULL, punto_partida_ubigeo VARCHAR(6) NOT NULL, punto_llegada_direccion NVARCHAR(300) NOT NULL, punto_llegada_ubigeo VARCHAR(6) NOT NULL,
   transportista_ruc VARCHAR(11) NULL, transportista_razon_social NVARCHAR(250) NULL, vehiculo_placa VARCHAR(10) NULL,
   conductor_tipo_doc VARCHAR(2) NULL, conductor_documento VARCHAR(15) NULL, conductor_nombres NVARCHAR(120) NULL, conductor_apellidos NVARCHAR(120) NULL, conductor_licencia VARCHAR(20) NULL,
   observaciones NVARCHAR(1000) NULL, estado VARCHAR(30) NOT NULL DEFAULT 'GENERADO', xml_generado NVARCHAR(MAX) NULL, xml_firmado NVARCHAR(MAX) NULL,
   ticket_sunat VARCHAR(100) NULL, cdr_xml NVARCHAR(MAX) NULL, cdr_zip_base64 NVARCHAR(MAX) NULL, codigo_respuesta_sunat VARCHAR(20) NULL, mensaje_sunat NVARCHAR(1000) NULL,
   hash_zip VARCHAR(128) NULL, nombre_archivo VARCHAR(160) NULL, intentos_envio INT NOT NULL DEFAULT 0, intentos_consulta INT NOT NULL DEFAULT 0,
   fecha_envio DATETIME NULL, fecha_respuesta DATETIME NULL, fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),
   CONSTRAINT UQ_GRE_SerieCorrelativo UNIQUE(serie,correlativo),
   CONSTRAINT FK_GRE_Venta FOREIGN KEY(id_venta) REFERENCES dbo.Ventas(id_venta),
   CONSTRAINT FK_GRE_Transfer FOREIGN KEY(id_transferencia) REFERENCES dbo.TransferenciasAlmacen(id_transferencia),
   CONSTRAINT FK_GRE_Usuario FOREIGN KEY(id_usuario) REFERENCES dbo.Usuarios(id_usuario),
   CONSTRAINT CK_GRE_Modalidad CHECK(modalidad_transporte IN('01','02')),
   CONSTRAINT CK_GRE_Peso CHECK(peso_total_kg>0),
   CONSTRAINT CK_GRE_Estado CHECK(estado IN('GENERADO','ENVIADO','PROCESANDO','ACEPTADO','ACEPTADO_OBSERVACION','RECHAZADO','ERROR','BAJA_SOLICITADA'))
  );
  CREATE INDEX IX_GRE_EstadoFecha ON dbo.GuiasRemisionElectronicas(estado,fecha_emision DESC);
  CREATE INDEX IX_GRE_Venta ON dbo.GuiasRemisionElectronicas(id_venta);
 END;
 IF OBJECT_ID(N'dbo.GuiaRemisionDetalle',N'U') IS NULL BEGIN
  CREATE TABLE dbo.GuiaRemisionDetalle(
   id_detalle_guia INT IDENTITY(1,1) PRIMARY KEY, id_guia INT NOT NULL, id_producto INT NULL, codigo VARCHAR(50) NULL,
   descripcion NVARCHAR(300) NOT NULL, unidad_medida VARCHAR(5) NOT NULL DEFAULT 'NIU', cantidad DECIMAL(14,3) NOT NULL,
   CONSTRAINT FK_GREDet_Guia FOREIGN KEY(id_guia) REFERENCES dbo.GuiasRemisionElectronicas(id_guia),
   CONSTRAINT FK_GREDet_Producto FOREIGN KEY(id_producto) REFERENCES dbo.Productos(id_producto), CONSTRAINT CK_GREDet_Cant CHECK(cantidad>0)
  ); CREATE INDEX IX_GREDet_Guia ON dbo.GuiaRemisionDetalle(id_guia);
 END;`);
 listo=true;
}
module.exports={asegurarEsquemaGRE};

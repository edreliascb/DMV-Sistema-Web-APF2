const { ejecutarConsulta } = require('../config/db');
const {
    obtenerConfiguracionSUNAT,
    construirXMLResumenDiario,
    enviarResumenSUNAT,
    consultarTicketSUNAT
} = require('../services/sunat.service');

let inicializacion = null;

function fechaValida(valor) {
    const texto = String(valor || '').trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(texto) ? texto : null;
}

function hoy() {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

async function asegurarEsquemaResumenesSUNAT() {
    if (!inicializacion) {
        inicializacion = ejecutarConsulta(`
            IF OBJECT_ID(N'dbo.ResumenesDiariosSUNAT', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.ResumenesDiariosSUNAT (
                    id_resumen INT IDENTITY(1,1) PRIMARY KEY,
                    id_usuario INT NOT NULL,
                    fecha_documentos DATE NOT NULL,
                    fecha_generacion DATETIME NOT NULL DEFAULT GETDATE(),
                    secuencia INT NOT NULL,
                    identificador VARCHAR(40) NOT NULL,
                    nombre_archivo VARCHAR(180) NULL,
                    modo_envio VARCHAR(20) NOT NULL,
                    estado VARCHAR(20) NOT NULL DEFAULT 'GENERADO',
                    ticket VARCHAR(120) NULL,
                    status_code VARCHAR(10) NULL,
                    codigo_respuesta VARCHAR(50) NULL,
                    mensaje_respuesta NVARCHAR(1500) NULL,
                    xml_generado NVARCHAR(MAX) NULL,
                    xml_firmado NVARCHAR(MAX) NULL,
                    hash_documento VARCHAR(128) NULL,
                    cdr_xml NVARCHAR(MAX) NULL,
                    cdr_zip_base64 NVARCHAR(MAX) NULL,
                    intentos_envio INT NOT NULL DEFAULT 0,
                    intentos_consulta INT NOT NULL DEFAULT 0,
                    fecha_envio DATETIME NULL,
                    fecha_ultima_consulta DATETIME NULL,
                    fecha_proxima_consulta DATETIME NULL,
                    fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),
                    CONSTRAINT FK_ResumenesDiariosSUNAT_Usuario
                        FOREIGN KEY (id_usuario) REFERENCES dbo.Usuarios(id_usuario),
                    CONSTRAINT UQ_ResumenesDiariosSUNAT_Identificador UNIQUE (identificador),
                    CONSTRAINT UQ_ResumenesDiariosSUNAT_FechaSecuencia UNIQUE (fecha_documentos, secuencia),
                    CONSTRAINT CK_ResumenesDiariosSUNAT_Estado CHECK (
                        estado IN ('GENERADO','ENVIADO','PROCESANDO','ACEPTADO','RECHAZADO','ERROR')
                    )
                );
                CREATE INDEX IX_ResumenesDiariosSUNAT_Fecha ON dbo.ResumenesDiariosSUNAT(fecha_documentos);
                CREATE INDEX IX_ResumenesDiariosSUNAT_Estado ON dbo.ResumenesDiariosSUNAT(estado);
            END;

            IF OBJECT_ID(N'dbo.ResumenDiarioDetalleSUNAT', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.ResumenDiarioDetalleSUNAT (
                    id_detalle INT IDENTITY(1,1) PRIMARY KEY,
                    id_resumen INT NOT NULL,
                    id_comprobante INT NOT NULL,
                    condition_code CHAR(1) NOT NULL DEFAULT '1',
                    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),
                    CONSTRAINT FK_ResumenDiarioDetalleSUNAT_Resumen
                        FOREIGN KEY (id_resumen) REFERENCES dbo.ResumenesDiariosSUNAT(id_resumen),
                    CONSTRAINT FK_ResumenDiarioDetalleSUNAT_Comprobante
                        FOREIGN KEY (id_comprobante) REFERENCES dbo.ComprobantesElectronicos(id_comprobante),
                    CONSTRAINT UQ_ResumenDiarioDetalleSUNAT UNIQUE (id_resumen, id_comprobante),
                    CONSTRAINT CK_ResumenDiarioDetalleSUNAT_Condition CHECK (condition_code IN ('1','2','3'))
                );
                CREATE INDEX IX_ResumenDiarioDetalleSUNAT_Comprobante
                    ON dbo.ResumenDiarioDetalleSUNAT(id_comprobante);
            END;
        `).catch(error => {
            inicializacion = null;
            throw error;
        });
    }
    return inicializacion;
}

async function comprobantesDeResumen(idResumen) {
    return ejecutarConsulta(`
        SELECT
            ce.id_comprobante,
            ce.id_venta,
            ce.tipo_comprobante,
            ce.serie,
            ce.correlativo,
            ce.fecha_emision,
            ce.subtotal,
            ce.igv,
            ce.total,
            ce.estado_sunat,
            c.tipo_documento,
            c.numero_documento,
            c.nombres_razon_social AS cliente
        FROM dbo.ResumenDiarioDetalleSUNAT rd
        INNER JOIN dbo.ComprobantesElectronicos ce
            ON ce.id_comprobante = rd.id_comprobante
        INNER JOIN dbo.Ventas v ON v.id_venta = ce.id_venta
        INNER JOIN dbo.Clientes c ON c.id_cliente = v.id_cliente
        WHERE rd.id_resumen = ?
        ORDER BY ce.serie, ce.correlativo
    `, [idResumen]);
}

async function listar(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const filas = await ejecutarConsulta(`
            SELECT TOP 100
                r.*,
                CONCAT(u.nombres, ' ', u.apellidos) AS usuario,
                COUNT(d.id_detalle) AS cantidad_documentos,
                ISNULL(SUM(ce.total), 0) AS total_documentos
            FROM dbo.ResumenesDiariosSUNAT r
            INNER JOIN dbo.Usuarios u ON u.id_usuario = r.id_usuario
            LEFT JOIN dbo.ResumenDiarioDetalleSUNAT d ON d.id_resumen = r.id_resumen
            LEFT JOIN dbo.ComprobantesElectronicos ce ON ce.id_comprobante = d.id_comprobante
            GROUP BY
                r.id_resumen, r.id_usuario, r.fecha_documentos, r.fecha_generacion,
                r.secuencia, r.identificador, r.nombre_archivo, r.modo_envio, r.estado,
                r.ticket, r.status_code, r.codigo_respuesta, r.mensaje_respuesta,
                r.xml_generado, r.xml_firmado, r.hash_documento, r.cdr_xml,
                r.cdr_zip_base64, r.intentos_envio, r.intentos_consulta,
                r.fecha_envio, r.fecha_ultima_consulta, r.fecha_proxima_consulta,
                r.fecha_actualizacion, u.nombres, u.apellidos
            ORDER BY r.id_resumen DESC
        `);
        return res.json({ success: true, resumenes: filas });
    } catch (error) {
        console.error('Error listando Resúmenes SUNAT:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudieron listar los Resúmenes Diarios SUNAT' });
    }
}

async function pendientes(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const fecha = fechaValida(req.query.fecha) || hoy();
        const filas = await ejecutarConsulta(`
            SELECT
                ce.id_comprobante, ce.id_venta, ce.serie, ce.correlativo,
                ce.fecha_emision, ce.subtotal, ce.igv, ce.total, ce.estado_sunat,
                c.tipo_documento, c.numero_documento, c.nombres_razon_social AS cliente
            FROM dbo.ComprobantesElectronicos ce
            INNER JOIN dbo.Ventas v ON v.id_venta = ce.id_venta
            INNER JOIN dbo.Clientes c ON c.id_cliente = v.id_cliente
            WHERE ce.tipo_comprobante = 'BOLETA'
              AND CONVERT(date, ce.fecha_emision) = ?
              AND ce.estado_sunat IN ('PENDIENTE','PENDIENTE_RESUMEN','ERROR')
              AND NOT EXISTS (
                    SELECT 1
                    FROM dbo.ResumenDiarioDetalleSUNAT rd
                    INNER JOIN dbo.ResumenesDiariosSUNAT r ON r.id_resumen = rd.id_resumen
                    WHERE rd.id_comprobante = ce.id_comprobante
                      AND r.estado IN ('GENERADO','ENVIADO','PROCESANDO','ACEPTADO')
              )
            ORDER BY ce.serie, ce.correlativo
        `, [fecha]);
        return res.json({ success: true, fecha, cantidad: filas.length, comprobantes: filas });
    } catch (error) {
        console.error('Error consultando boletas pendientes:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudieron consultar las boletas pendientes de Resumen Diario' });
    }
}

async function generar(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const fecha = fechaValida(req.body?.fecha_documentos) || hoy();
        const config = obtenerConfiguracionSUNAT();
        if (!/^\d{11}$/.test(config.ruc) || !config.razon_social) {
            return res.status(409).json({
                success: false,
                mensaje: 'Configura SUNAT_RUC y SUNAT_RAZON_SOCIAL antes de generar el Resumen Diario.'
            });
        }

        const boletas = await ejecutarConsulta(`
            SELECT
                ce.id_comprobante, ce.id_venta, ce.serie, ce.correlativo,
                ce.fecha_emision, ce.subtotal, ce.igv, ce.total, ce.estado_sunat,
                c.tipo_documento, c.numero_documento, c.nombres_razon_social AS cliente
            FROM dbo.ComprobantesElectronicos ce
            INNER JOIN dbo.Ventas v ON v.id_venta = ce.id_venta
            INNER JOIN dbo.Clientes c ON c.id_cliente = v.id_cliente
            WHERE ce.tipo_comprobante = 'BOLETA'
              AND CONVERT(date, ce.fecha_emision) = ?
              AND ce.estado_sunat IN ('PENDIENTE','PENDIENTE_RESUMEN','ERROR')
              AND NOT EXISTS (
                    SELECT 1
                    FROM dbo.ResumenDiarioDetalleSUNAT rd
                    INNER JOIN dbo.ResumenesDiariosSUNAT r ON r.id_resumen = rd.id_resumen
                    WHERE rd.id_comprobante = ce.id_comprobante
                      AND r.estado IN ('GENERADO','ENVIADO','PROCESANDO','ACEPTADO')
              )
            ORDER BY ce.serie, ce.correlativo
        `, [fecha]);

        if (!boletas.length) {
            return res.status(409).json({ success: false, mensaje: `No existen boletas pendientes para ${fecha}.` });
        }

        const creado = await ejecutarConsulta(`
            SET NOCOUNT ON;
            SET XACT_ABORT ON;
            BEGIN TRANSACTION;
            DECLARE @fecha DATE = ?;
            DECLARE @id_usuario INT = ?;
            DECLARE @secuencia INT;
            SELECT @secuencia = ISNULL(MAX(secuencia), 0) + 1
            FROM dbo.ResumenesDiariosSUNAT WITH (UPDLOCK, HOLDLOCK)
            WHERE fecha_documentos = @fecha;
            DECLARE @identificador VARCHAR(40) = CONCAT('RC-', CONVERT(char(8), @fecha, 112), '-', @secuencia);
            INSERT INTO dbo.ResumenesDiariosSUNAT (
                id_usuario, fecha_documentos, fecha_generacion, secuencia,
                identificador, modo_envio, estado
            )
            OUTPUT INSERTED.id_resumen, INSERTED.fecha_documentos, INSERTED.fecha_generacion,
                   INSERTED.secuencia, INSERTED.identificador, INSERTED.modo_envio, INSERTED.estado
            VALUES (@id_usuario, @fecha, GETDATE(), @secuencia, @identificador, ?, 'GENERADO');
            COMMIT TRANSACTION;
        `, [fecha, Number(req.usuario.id_usuario), config.modo]);

        const resumen = creado[0];
        const xml = construirXMLResumenDiario({ resumen, comprobantes: boletas, emisor: config });

        for (const boleta of boletas) {
            await ejecutarConsulta(`
                INSERT INTO dbo.ResumenDiarioDetalleSUNAT (id_resumen, id_comprobante, condition_code)
                VALUES (?, ?, '1')
            `, [resumen.id_resumen, boleta.id_comprobante]);
        }

        await ejecutarConsulta(`
            UPDATE dbo.ResumenesDiariosSUNAT
            SET xml_generado = ?, fecha_actualizacion = GETDATE()
            WHERE id_resumen = ?
        `, [xml, resumen.id_resumen]);

        await ejecutarConsulta(`
            UPDATE ce
            SET ce.estado_sunat = 'EN_RESUMEN',
                ce.mensaje_respuesta = CONCAT('Incluido en Resumen Diario ', ?),
                ce.fecha_actualizacion = GETDATE()
            FROM dbo.ComprobantesElectronicos ce
            INNER JOIN dbo.ResumenDiarioDetalleSUNAT rd ON rd.id_comprobante = ce.id_comprobante
            WHERE rd.id_resumen = ?
        `, [resumen.identificador, resumen.id_resumen]);

        return res.status(201).json({
            success: true,
            mensaje: `Resumen Diario ${resumen.identificador} generado con ${boletas.length} boleta(s).`,
            resumen: { ...resumen, cantidad_documentos: boletas.length }
        });
    } catch (error) {
        console.error('Error generando Resumen Diario:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo generar el Resumen Diario SUNAT' });
    }
}

async function enviar(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, mensaje: 'ID de Resumen Diario inválido' });
        }

        const filas = await ejecutarConsulta(`SELECT TOP 1 * FROM dbo.ResumenesDiariosSUNAT WHERE id_resumen = ?`, [id]);
        const resumen = filas[0];
        if (!resumen) return res.status(404).json({ success: false, mensaje: 'Resumen Diario no encontrado' });
        if (['ACEPTADO','ENVIADO','PROCESANDO'].includes(resumen.estado)) {
            return res.status(409).json({ success: false, mensaje: 'El Resumen Diario ya fue enviado. Consulta su ticket.' });
        }
        if (!resumen.xml_generado) {
            return res.status(409).json({ success: false, mensaje: 'El Resumen Diario no tiene XML generado.' });
        }

        try {
            const resultado = await enviarResumenSUNAT({ resumen, xml: resumen.xml_generado });
            await ejecutarConsulta(`
                UPDATE dbo.ResumenesDiariosSUNAT
                SET estado = 'ENVIADO', ticket = ?, nombre_archivo = ?, modo_envio = ?,
                    xml_firmado = ?, hash_documento = ?, intentos_envio = intentos_envio + 1,
                    fecha_envio = GETDATE(), fecha_proxima_consulta = DATEADD(SECOND, 5, GETDATE()),
                    mensaje_respuesta = 'Resumen enviado. Pendiente de consulta del ticket.',
                    fecha_actualizacion = GETDATE()
                WHERE id_resumen = ?
            `, [resultado.ticket, resultado.nombreArchivo, resultado.modo, resultado.xmlFirmado, resultado.hash, id]);

            await ejecutarConsulta(`
                UPDATE ce
                SET ce.ticket = ?, ce.modo_envio = ?, ce.mensaje_respuesta = 'Resumen Diario enviado; pendiente de CDR.',
                    ce.fecha_envio = GETDATE(), ce.fecha_actualizacion = GETDATE()
                FROM dbo.ComprobantesElectronicos ce
                INNER JOIN dbo.ResumenDiarioDetalleSUNAT rd ON rd.id_comprobante = ce.id_comprobante
                WHERE rd.id_resumen = ?
            `, [resultado.ticket, resultado.modo, id]);

            return res.json({ success: true, mensaje: 'Resumen Diario enviado correctamente a SUNAT. Se obtuvo ticket.', ticket: resultado.ticket });
        } catch (error) {
            await ejecutarConsulta(`
                UPDATE dbo.ResumenesDiariosSUNAT
                SET estado = 'ERROR', intentos_envio = intentos_envio + 1,
                    codigo_respuesta = ?, mensaje_respuesta = ?, fecha_actualizacion = GETDATE()
                WHERE id_resumen = ?
            `, [String(error.code || 'ERROR_ENVIO'), String(error.message || '').slice(0, 1500), id]);
            return res.status(Number(error.status || 500)).json({ success: false, mensaje: error.message, codigo: error.code || 'ERROR_ENVIO' });
        }
    } catch (error) {
        console.error('Error enviando Resumen Diario:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo procesar el envío del Resumen Diario' });
    }
}

async function consultar(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, mensaje: 'ID de Resumen Diario inválido' });
        }
        const filas = await ejecutarConsulta(`SELECT TOP 1 * FROM dbo.ResumenesDiariosSUNAT WHERE id_resumen = ?`, [id]);
        const resumen = filas[0];
        if (!resumen) return res.status(404).json({ success: false, mensaje: 'Resumen Diario no encontrado' });
        if (!resumen.ticket) return res.status(409).json({ success: false, mensaje: 'El Resumen Diario todavía no tiene ticket SUNAT.' });
        if (resumen.estado === 'ACEPTADO') return res.json({ success: true, mensaje: 'El Resumen Diario ya fue aceptado por SUNAT.', resumen });

        try {
            const resultado = await consultarTicketSUNAT(resumen.ticket);
            const cdr = resultado.cdr;
            const codigo = cdr?.codigo || resultado.statusCode;
            const observaciones = cdr?.notas?.length ? ` | ${cdr.notas.join(' | ')}` : '';
            const mensaje = `${resultado.mensaje}${observaciones}`.slice(0, 1500);

            await ejecutarConsulta(`
                UPDATE dbo.ResumenesDiariosSUNAT
                SET estado = ?, status_code = ?, codigo_respuesta = ?, mensaje_respuesta = ?,
                    cdr_xml = ?, cdr_zip_base64 = ?, intentos_consulta = intentos_consulta + 1,
                    fecha_ultima_consulta = GETDATE(),
                    fecha_proxima_consulta = CASE WHEN ? = 'PROCESANDO' THEN DATEADD(SECOND, 15, GETDATE()) ELSE NULL END,
                    fecha_actualizacion = GETDATE()
                WHERE id_resumen = ?
            `, [resultado.estado, resultado.statusCode, codigo, mensaje, cdr?.cdrXml || null, resultado.cdrZipBase64 || null, resultado.estado, id]);

            if (resultado.estado === 'ACEPTADO') {
                await ejecutarConsulta(`
                    UPDATE ce
                    SET ce.estado_sunat = 'ACEPTADO', ce.codigo_respuesta = '0',
                        ce.mensaje_respuesta = CONCAT('Informado mediante Resumen Diario ', ?),
                        ce.cdr_xml = ?, ce.cdr_zip_base64 = ?, ce.fecha_actualizacion = GETDATE()
                    FROM dbo.ComprobantesElectronicos ce
                    INNER JOIN dbo.ResumenDiarioDetalleSUNAT rd ON rd.id_comprobante = ce.id_comprobante
                    WHERE rd.id_resumen = ?
                `, [resumen.identificador, cdr?.cdrXml || null, resultado.cdrZipBase64 || null, id]);
            } else if (resultado.estado === 'RECHAZADO') {
                await ejecutarConsulta(`
                    UPDATE ce
                    SET ce.estado_sunat = 'PENDIENTE_RESUMEN', ce.codigo_respuesta = ?,
                        ce.mensaje_respuesta = 'Resumen Diario rechazado; corregir y generar un nuevo resumen.',
                        ce.ticket = NULL, ce.fecha_actualizacion = GETDATE()
                    FROM dbo.ComprobantesElectronicos ce
                    INNER JOIN dbo.ResumenDiarioDetalleSUNAT rd ON rd.id_comprobante = ce.id_comprobante
                    WHERE rd.id_resumen = ?
                `, [codigo, id]);
            }

            return res.json({ success: true, mensaje, estado: resultado.estado, status_code: resultado.statusCode });
        } catch (error) {
            await ejecutarConsulta(`
                UPDATE dbo.ResumenesDiariosSUNAT
                SET estado = CASE WHEN estado = 'ENVIADO' THEN 'PROCESANDO' ELSE estado END,
                    intentos_consulta = intentos_consulta + 1, codigo_respuesta = ?, mensaje_respuesta = ?,
                    fecha_ultima_consulta = GETDATE(), fecha_proxima_consulta = DATEADD(SECOND, 30, GETDATE()),
                    fecha_actualizacion = GETDATE()
                WHERE id_resumen = ?
            `, [String(error.code || 'ERROR_CONSULTA'), String(error.message || '').slice(0, 1500), id]);
            return res.status(Number(error.status || 500)).json({ success: false, mensaje: error.message, codigo: error.code || 'ERROR_CONSULTA' });
        }
    } catch (error) {
        console.error('Error consultando ticket SUNAT:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo consultar el ticket SUNAT' });
    }
}

async function obtener(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const id = Number(req.params.id);
        const filas = Number.isInteger(id) && id > 0
            ? await ejecutarConsulta(`SELECT TOP 1 * FROM dbo.ResumenesDiariosSUNAT WHERE id_resumen = ?`, [id])
            : [];
        if (!filas.length) return res.status(404).json({ success: false, mensaje: 'Resumen Diario no encontrado' });
        const documentos = await comprobantesDeResumen(id);
        return res.json({ success: true, resumen: filas[0], documentos });
    } catch (error) {
        console.error('Error obteniendo Resumen Diario:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo obtener el Resumen Diario' });
    }
}

async function descargarXML(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const filas = await ejecutarConsulta(`SELECT TOP 1 * FROM dbo.ResumenesDiariosSUNAT WHERE id_resumen = ?`, [Number(req.params.id)]);
        const r = filas[0];
        if (!r) return res.status(404).json({ success: false, mensaje: 'Resumen Diario no encontrado' });
        const xml = r.xml_firmado || r.xml_generado;
        if (!xml) return res.status(409).json({ success: false, mensaje: 'Resumen Diario sin XML' });
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${r.identificador}.xml"`);
        return res.send(xml);
    } catch (error) {
        return res.status(500).json({ success: false, mensaje: 'No se pudo descargar el XML del Resumen Diario' });
    }
}

async function descargarCDR(req, res) {
    try {
        await asegurarEsquemaResumenesSUNAT();
        const filas = await ejecutarConsulta(`SELECT TOP 1 * FROM dbo.ResumenesDiariosSUNAT WHERE id_resumen = ?`, [Number(req.params.id)]);
        const r = filas[0];
        if (!r) return res.status(404).json({ success: false, mensaje: 'Resumen Diario no encontrado' });
        if (!r.cdr_zip_base64) return res.status(409).json({ success: false, mensaje: 'SUNAT todavía no devolvió CDR para este Resumen Diario' });
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="R-${r.identificador}.zip"`);
        return res.end(Buffer.from(r.cdr_zip_base64, 'base64'));
    } catch (error) {
        return res.status(500).json({ success: false, mensaje: 'No se pudo descargar el CDR del Resumen Diario' });
    }
}

module.exports = {
    asegurarEsquemaResumenesSUNAT,
    listar,
    pendientes,
    generar,
    enviar,
    consultar,
    obtener,
    descargarXML,
    descargarCDR
};

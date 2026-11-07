const { ejecutarConsulta } = require('../config/db');
const {
    obtenerConfiguracionWhatsApp,
    validarConfiguracionEnvio,
    enviarTexto,
    enviarTemplate,
    enviarDocumentoInteligente,
    extraerWamid,
    verificarFirmaWebhook,
    normalizarTelefono
} = require('../services/whatsapp.service');
const { construirPdfCotizacion } = require('../services/documentos.service');
const {
    construirPDFBasico,
    obtenerConfiguracionSUNAT
} = require('../services/sunat.service');
const {
    asegurarEsquemaVentasServicios
} = require('../services/ventas-servicios.service');

let inicializacion = null;

function asegurarEsquemaWhatsApp() {
    if (!inicializacion) {
        inicializacion = ejecutarConsulta(`
            IF OBJECT_ID(N'dbo.WhatsAppMensajes', N'U') IS NULL
            BEGIN
                CREATE TABLE WhatsAppMensajes (
                    id_whatsapp INT IDENTITY(1,1) PRIMARY KEY,
                    wamid VARCHAR(250) NULL,
                    direccion VARCHAR(12) NOT NULL,
                    telefono VARCHAR(20) NOT NULL,
                    id_cliente INT NULL,
                    origen_tipo VARCHAR(30) NULL,
                    origen_id INT NULL,
                    tipo_mensaje VARCHAR(30) NOT NULL,
                    plantilla VARCHAR(120) NULL,
                    contenido_resumen NVARCHAR(800) NULL,
                    estado VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
                    error_codigo VARCHAR(80) NULL,
                    error_mensaje NVARCHAR(1000) NULL,
                    id_usuario INT NULL,
                    fecha_creacion DATETIME NOT NULL DEFAULT GETDATE(),
                    fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),
                    CONSTRAINT FK_WhatsAppMensajes_Cliente
                        FOREIGN KEY (id_cliente) REFERENCES Clientes(id_cliente),
                    CONSTRAINT FK_WhatsAppMensajes_Usuario
                        FOREIGN KEY (id_usuario) REFERENCES Usuarios(id_usuario)
                );
                CREATE INDEX IX_WhatsAppMensajes_Fecha
                    ON WhatsAppMensajes(fecha_creacion DESC);
                CREATE INDEX IX_WhatsAppMensajes_Wamid
                    ON WhatsAppMensajes(wamid);
                CREATE INDEX IX_WhatsAppMensajes_Origen
                    ON WhatsAppMensajes(origen_tipo, origen_id);
            END;
        `).catch(error => {
            inicializacion = null;
            throw error;
        });
    }
    return inicializacion;
}

function idValido(valor) {
    const id = Number(valor);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function truncar(valor, maximo = 800) {
    const t = String(valor ?? '').trim();
    return t ? t.slice(0, maximo) : null;
}

function dinero(valor) {
    const n = Number(valor || 0);
    return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

async function registrarSalida({ telefono, idCliente, origenTipo, origenId, tipoMensaje, plantilla, resumen, idUsuario }) {
    await asegurarEsquemaWhatsApp();
    const rows = await ejecutarConsulta(`
        INSERT INTO WhatsAppMensajes (
            direccion, telefono, id_cliente, origen_tipo, origen_id,
            tipo_mensaje, plantilla, contenido_resumen, estado, id_usuario
        )
        OUTPUT INSERTED.id_whatsapp
        VALUES ('SALIENTE', ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', ?)
    `, [
        telefono,
        idCliente || null,
        origenTipo || null,
        origenId || null,
        tipoMensaje || 'TEXT',
        plantilla || null,
        truncar(resumen),
        idUsuario || null
    ]);
    return rows?.[0]?.id_whatsapp;
}

async function marcarEnviado(id, respuesta) {
    const wamid = extraerWamid(respuesta);
    await ejecutarConsulta(`
        UPDATE WhatsAppMensajes
        SET wamid = ?, estado = 'ENVIADO', error_codigo = NULL,
            error_mensaje = NULL, fecha_actualizacion = GETDATE()
        WHERE id_whatsapp = ?
    `, [wamid, id]);
    return wamid;
}

async function marcarError(id, error) {
    const codigo = error?.meta?.code || error?.code || 'ERROR';
    const mensaje = error?.message || 'Error al enviar mensaje';
    if (id) {
        await ejecutarConsulta(`
            UPDATE WhatsAppMensajes
            SET estado = 'FALLIDO', error_codigo = ?, error_mensaje = ?,
                fecha_actualizacion = GETDATE()
            WHERE id_whatsapp = ?
        `, [String(codigo).slice(0, 80), String(mensaje).slice(0, 1000), id]).catch(() => {});
    }
}

async function ejecutarEnvio({ req, res, telefono, idCliente, origenTipo, origenId, tipoMensaje, plantilla, resumen, enviar }) {
    let idRegistro = null;
    try {
        const normalizado = normalizarTelefono(telefono);
        idRegistro = await registrarSalida({
            telefono: normalizado,
            idCliente,
            origenTipo,
            origenId,
            tipoMensaje,
            plantilla,
            resumen,
            idUsuario: Number(req.usuario?.id_usuario) || null
        });
        const respuestaMeta = await enviar(normalizado);
        const wamid = await marcarEnviado(idRegistro, respuestaMeta);
        return res.status(200).json({
            success: true,
            mensaje: 'WhatsApp aceptado por Meta para procesamiento.',
            id_whatsapp: idRegistro,
            wamid,
            estado: 'ENVIADO'
        });
    } catch (error) {
        await marcarError(idRegistro, error);
        console.error('WhatsApp:', error.message || error);
        return res.status(error.status || 500).json({
            success: false,
            mensaje: error.message || 'No se pudo enviar el mensaje por WhatsApp',
            codigo: error.code || null,
            meta: error.meta || undefined
        });
    }
}

async function configuracion(req, res) {
    await asegurarEsquemaWhatsApp();
    const validacion = validarConfiguracionEnvio();
    return res.status(200).json({
        success: true,
        configuracion: obtenerConfiguracionWhatsApp(),
        faltantes_envio: validacion.faltantes,
        webhook: '/api/whatsapp/webhook',
        nota: 'Integración real con Meta WhatsApp Business Cloud API. No se exponen tokens ni secretos.'
    });
}

async function historial(req, res) {
    try {
        await asegurarEsquemaWhatsApp();
        const buscar = `%${String(req.query.buscar || '').trim()}%`;
        const estado = String(req.query.estado || '').trim().toUpperCase();
        const origen = String(req.query.origen || '').trim().toUpperCase();
        const rows = await ejecutarConsulta(`
            SELECT TOP 200
                w.id_whatsapp, w.wamid, w.direccion, w.telefono,
                w.id_cliente, c.nombres_razon_social AS cliente,
                w.origen_tipo, w.origen_id, w.tipo_mensaje, w.plantilla,
                w.contenido_resumen, w.estado, w.error_codigo, w.error_mensaje,
                w.fecha_creacion, w.fecha_actualizacion,
                CONCAT(u.nombres, ' ', u.apellidos) AS usuario
            FROM WhatsAppMensajes w
            LEFT JOIN Clientes c ON c.id_cliente = w.id_cliente
            LEFT JOIN Usuarios u ON u.id_usuario = w.id_usuario
            WHERE (
                w.telefono LIKE ? OR ISNULL(c.nombres_razon_social, '') LIKE ?
                OR ISNULL(w.wamid, '') LIKE ? OR ISNULL(w.contenido_resumen, '') LIKE ?
            )
            AND (? = '' OR w.estado = ?)
            AND (? = '' OR w.origen_tipo = ?)
            ORDER BY w.id_whatsapp DESC
        `, [buscar, buscar, buscar, buscar, estado, estado, origen, origen]);
        return res.status(200).json({ success: true, cantidad: rows.length, mensajes: rows });
    } catch (error) {
        console.error('Historial WhatsApp:', error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo consultar el historial de WhatsApp' });
    }
}

async function obtenerCotizacionCompleta(id) {
    const c = await ejecutarConsulta(`
        SELECT c.*, cl.tipo_documento, cl.numero_documento,
               cl.nombres_razon_social AS cliente, cl.direccion, cl.telefono, cl.correo
        FROM Cotizaciones c
        INNER JOIN Clientes cl ON cl.id_cliente = c.id_cliente
        WHERE c.id_cotizacion = ?
    `, [id]);
    if (!c.length) return null;
    const detalles = await ejecutarConsulta(`
        SELECT dc.id_producto, p.codigo, p.nombre AS producto,
               dc.cantidad, dc.precio_unitario, dc.subtotal
        FROM DetalleCotizacion dc
        INNER JOIN Productos p ON p.id_producto = dc.id_producto
        WHERE dc.id_cotizacion = ?
        ORDER BY p.nombre
    `, [id]);
    return { cotizacion: c[0], detalles };
}

async function enviarCotizacion(req, res) {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ success: false, mensaje: 'ID de cotización inválido' });
    try {
        const data = await obtenerCotizacionCompleta(id);
        if (!data) return res.status(404).json({ success: false, mensaje: 'Cotización no encontrada' });
        if (!data.cotizacion.telefono) return res.status(409).json({ success: false, mensaje: 'El cliente no tiene teléfono registrado' });
        const pdf = construirPdfCotizacion(data);
        const numero = String(id).padStart(6, '0');
        const filename = `Cotizacion-DMV-${numero}.pdf`;
        const template = obtenerConfiguracionWhatsApp().templates.cotizacion;
        const resumen = `Cotización ${numero} - S/ ${dinero(data.cotizacion.total)}`;
        return ejecutarEnvio({
            req, res,
            telefono: data.cotizacion.telefono,
            idCliente: data.cotizacion.id_cliente,
            origenTipo: 'COTIZACION', origenId: id,
            tipoMensaje: 'DOCUMENTO', plantilla: template, resumen,
            enviar: telefono => enviarDocumentoInteligente({
                telefono,
                templateName: template,
                bodyParams: [data.cotizacion.cliente, numero, dinero(data.cotizacion.total)],
                buffer: pdf,
                filename,
                caption: `DMV - Cotización ${numero} por S/ ${dinero(data.cotizacion.total)}`
            })
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, mensaje: 'No se pudo preparar la cotización para WhatsApp' });
    }
}

async function enviarVenta(req, res) {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ success: false, mensaje: 'ID de venta inválido' });
    const rows = await ejecutarConsulta(`
        SELECT v.id_venta, v.id_cliente, v.total, v.metodo_pago, v.estado,
               c.nombres_razon_social AS cliente, c.telefono
        FROM Ventas v
        INNER JOIN Clientes c ON c.id_cliente = v.id_cliente
        WHERE v.id_venta = ?
    `, [id]);
    if (!rows.length) return res.status(404).json({ success: false, mensaje: 'Venta no encontrada' });
    const venta = rows[0];
    if (!venta.telefono) return res.status(409).json({ success: false, mensaje: 'El cliente no tiene teléfono registrado' });
    const cfg = obtenerConfiguracionWhatsApp();
    const template = cfg.templates.venta;
    const resumen = `Venta #${id} - S/ ${dinero(venta.total)}`;
    return ejecutarEnvio({
        req, res, telefono: venta.telefono, idCliente: venta.id_cliente,
        origenTipo: 'VENTA', origenId: id, tipoMensaje: template ? 'TEMPLATE' : 'TEXT', plantilla: template, resumen,
        enviar: telefono => {
            if (template) {
                return enviarTemplate({ telefono, templateName: template, bodyParams: [venta.cliente, String(id), dinero(venta.total), venta.metodo_pago || '-'] });
            }
            if (!cfg.mensajes_libres_permitidos) {
                const e = new Error('Configure WHATSAPP_TEMPLATE_VENTA o habilite mensajes libres únicamente para conversaciones dentro de la ventana de atención.');
                e.status = 409; e.code = 'WHATSAPP_TEMPLATE_REQUERIDO'; throw e;
            }
            return enviarTexto({ telefono, mensaje: `Hola ${venta.cliente}. DMV registró su venta #${id} por S/ ${dinero(venta.total)}. Método de pago: ${venta.metodo_pago || '-'}. Gracias por su preferencia.` });
        }
    });
}

async function enviarServicio(req, res) {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ success: false, mensaje: 'ID de servicio inválido' });
    const rows = await ejecutarConsulta(`
        SELECT s.id_servicio, s.id_cliente, s.descripcion, s.estado, s.observaciones,
               c.nombres_razon_social AS cliente, c.telefono
        FROM Servicios s
        INNER JOIN Clientes c ON c.id_cliente = s.id_cliente
        WHERE s.id_servicio = ?
    `, [id]);
    if (!rows.length) return res.status(404).json({ success: false, mensaje: 'Servicio no encontrado' });
    const servicio = rows[0];
    if (!servicio.telefono) return res.status(409).json({ success: false, mensaje: 'El cliente no tiene teléfono registrado' });
    const cfg = obtenerConfiguracionWhatsApp();
    const template = cfg.templates.servicio;
    const observacion = truncar(servicio.observaciones || servicio.descripcion || '-', 180);
    const resumen = `Servicio #${id} - ${servicio.estado}`;
    return ejecutarEnvio({
        req, res, telefono: servicio.telefono, idCliente: servicio.id_cliente,
        origenTipo: 'SERVICIO', origenId: id, tipoMensaje: template ? 'TEMPLATE' : 'TEXT', plantilla: template, resumen,
        enviar: telefono => {
            if (template) {
                return enviarTemplate({ telefono, templateName: template, bodyParams: [servicio.cliente, String(id), servicio.estado || '-', observacion] });
            }
            if (!cfg.mensajes_libres_permitidos) {
                const e = new Error('Configure WHATSAPP_TEMPLATE_SERVICIO o habilite mensajes libres únicamente para conversaciones dentro de la ventana de atención.');
                e.status = 409; e.code = 'WHATSAPP_TEMPLATE_REQUERIDO'; throw e;
            }
            return enviarTexto({ telefono, mensaje: `Hola ${servicio.cliente}. Su servicio técnico DMV #${id} se encuentra en estado: ${servicio.estado}. ${observacion}` });
        }
    });
}

async function obtenerComprobanteCompleto(id) {
    await asegurarEsquemaVentasServicios();
    const rows = await ejecutarConsulta(`
        SELECT ce.*, CONCAT(ce.serie, '-', RIGHT('00000000' + CAST(ce.correlativo AS VARCHAR(8)), 8)) AS numero_completo,
               v.id_cliente, v.metodo_pago, v.subtotal AS venta_subtotal, v.igv AS venta_igv, v.total AS venta_total,
               c.tipo_documento, c.numero_documento, c.nombres_razon_social AS cliente,
               c.direccion, c.telefono, c.correo
        FROM ComprobantesElectronicos ce
        INNER JOIN Ventas v ON v.id_venta = ce.id_venta
        INNER JOIN Clientes c ON c.id_cliente = v.id_cliente
        WHERE ce.id_comprobante = ?
    `, [id]);
    if (!rows.length) return null;
    const comp = rows[0];
    const detalles = await ejecutarConsulta(`
        SELECT
            1 AS orden_tipo,
            'PRODUCTO' AS tipo_item,
            dv.id_producto,
            CAST(NULL AS INT) AS id_servicio,
            p.codigo,
            p.nombre AS producto,
            'NIU' AS unidad_medida,
            CAST(dv.cantidad AS DECIMAL(12,2)) AS cantidad,
            dv.precio_unitario,
            dv.subtotal
        FROM DetalleVenta dv
        INNER JOIN Productos p ON p.id_producto = dv.id_producto
        WHERE dv.id_venta = ?

        UNION ALL

        SELECT
            2 AS orden_tipo,
            'SERVICIO' AS tipo_item,
            CAST(NULL AS INT) AS id_producto,
            dvs.id_servicio,
            CONCAT('SERV-', ISNULL(CAST(dvs.id_servicio AS VARCHAR(20)), 'GENERAL')) AS codigo,
            dvs.descripcion AS producto,
            dvs.unidad_medida,
            dvs.cantidad,
            dvs.precio_unitario,
            dvs.subtotal
        FROM DetalleVentaServicio dvs
        WHERE dvs.id_venta = ?

        ORDER BY orden_tipo ASC, producto ASC
    `, [comp.id_venta, comp.id_venta]);
    const venta = {
        id_venta: comp.id_venta,
        id_cliente: comp.id_cliente,
        cliente: comp.cliente,
        tipo_documento: comp.tipo_documento,
        numero_documento: comp.numero_documento,
        direccion: comp.direccion,
        telefono: comp.telefono,
        subtotal: comp.venta_subtotal,
        igv: comp.venta_igv,
        total: comp.venta_total,
        metodo_pago: comp.metodo_pago
    };
    return { comprobante: comp, venta, detalles };
}

async function enviarComprobante(req, res) {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ success: false, mensaje: 'ID de comprobante inválido' });
    try {
        const data = await obtenerComprobanteCompleto(id);
        if (!data) return res.status(404).json({ success: false, mensaje: 'Comprobante no encontrado' });
        if (!data.venta.telefono) return res.status(409).json({ success: false, mensaje: 'El cliente no tiene teléfono registrado' });
        const pdf = construirPDFBasico({
            comprobante: data.comprobante,
            venta: data.venta,
            detalles: data.detalles,
            emisor: obtenerConfiguracionSUNAT()
        });
        const numero = data.comprobante.numero_completo;
        const filename = `${data.comprobante.tipo_comprobante}-${numero}.pdf`;
        const template = obtenerConfiguracionWhatsApp().templates.comprobante;
        const resumen = `${data.comprobante.tipo_comprobante} ${numero} - S/ ${dinero(data.venta.total)}`;
        return ejecutarEnvio({
            req, res, telefono: data.venta.telefono, idCliente: data.venta.id_cliente,
            origenTipo: 'COMPROBANTE', origenId: id, tipoMensaje: 'DOCUMENTO', plantilla: template, resumen,
            enviar: telefono => enviarDocumentoInteligente({
                telefono,
                templateName: template,
                bodyParams: [data.venta.cliente, data.comprobante.tipo_comprobante, numero, dinero(data.venta.total)],
                buffer: pdf,
                filename,
                caption: `DMV - ${data.comprobante.tipo_comprobante} ${numero}`
            })
        });
    } catch (error) {
        console.error(error);
        return res.status(error.status || 500).json({ success: false, mensaje: error.message || 'No se pudo enviar el comprobante por WhatsApp', codigo: error.code || null });
    }
}

async function enviarCliente(req, res) {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ success: false, mensaje: 'ID de cliente inválido' });
    const mensaje = truncar(req.body?.mensaje, 4096);
    if (!mensaje) return res.status(400).json({ success: false, mensaje: 'Escriba el mensaje a enviar' });
    const cfg = obtenerConfiguracionWhatsApp();
    if (!cfg.mensajes_libres_permitidos) {
        return res.status(409).json({ success: false, mensaje: 'Los mensajes libres están deshabilitados. Solo deben habilitarse para conversaciones dentro de la ventana de atención de WhatsApp.' });
    }
    const rows = await ejecutarConsulta(`SELECT id_cliente, nombres_razon_social AS cliente, telefono FROM Clientes WHERE id_cliente = ? AND estado = 1`, [id]);
    if (!rows.length) return res.status(404).json({ success: false, mensaje: 'Cliente activo no encontrado' });
    const cliente = rows[0];
    if (!cliente.telefono) return res.status(409).json({ success: false, mensaje: 'El cliente no tiene teléfono registrado' });
    return ejecutarEnvio({
        req, res, telefono: cliente.telefono, idCliente: id,
        origenTipo: 'CLIENTE', origenId: id, tipoMensaje: 'TEXT', plantilla: null, resumen: mensaje,
        enviar: telefono => enviarTexto({ telefono, mensaje })
    });
}

async function verificarWebhook(req, res) {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const esperado = String(process.env.WHATSAPP_VERIFY_TOKEN || '');
    if (mode === 'subscribe' && esperado && token === esperado) {
        return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
}

function estadoMeta(valor) {
    return ({ sent: 'ENVIADO', delivered: 'ENTREGADO', read: 'LEIDO', failed: 'FALLIDO' })[String(valor || '').toLowerCase()] || String(valor || 'ACTUALIZADO').toUpperCase().slice(0, 30);
}

async function procesarWebhook(req, res) {
    try {
        const firma = req.headers['x-hub-signature-256'];
        if (!verificarFirmaWebhook(req.rawBody, firma)) {
            return res.status(401).json({ success: false, mensaje: 'Firma del webhook inválida o no configurada' });
        }
        await asegurarEsquemaWhatsApp();
        const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
        for (const entry of entries) {
            for (const change of (entry.changes || [])) {
                const value = change.value || {};
                for (const status of (value.statuses || [])) {
                    const err = status.errors?.[0] || null;
                    await ejecutarConsulta(`
                        UPDATE WhatsAppMensajes
                        SET estado = ?, error_codigo = ?, error_mensaje = ?, fecha_actualizacion = GETDATE()
                        WHERE wamid = ?
                    `, [estadoMeta(status.status), err?.code ? String(err.code) : null, err?.title || err?.message || null, status.id]);
                }
                for (const message of (value.messages || [])) {
                    const from = normalizarTelefono(message.from);
                    const resumen = message.text?.body || message.button?.text || message.type || 'Mensaje recibido';
                    await ejecutarConsulta(`
                        IF NOT EXISTS (SELECT 1 FROM WhatsAppMensajes WHERE wamid = ?)
                        INSERT INTO WhatsAppMensajes (
                            wamid, direccion, telefono, tipo_mensaje, contenido_resumen,
                            estado, fecha_creacion, fecha_actualizacion
                        ) VALUES (?, 'ENTRANTE', ?, ?, ?, 'RECIBIDO', GETDATE(), GETDATE())
                    `, [message.id, message.id, from, String(message.type || 'UNKNOWN').toUpperCase().slice(0, 30), truncar(resumen)]);
                }
            }
        }
        return res.sendStatus(200);
    } catch (error) {
        console.error('Webhook WhatsApp:', error);
        return res.sendStatus(500);
    }
}

module.exports = {
    asegurarEsquemaWhatsApp,
    configuracion,
    historial,
    enviarCliente,
    enviarCotizacion,
    enviarVenta,
    enviarServicio,
    enviarComprobante,
    verificarWebhook,
    procesarWebhook
};

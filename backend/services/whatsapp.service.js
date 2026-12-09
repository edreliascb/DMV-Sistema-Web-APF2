const { telefonoActual } = require('./empresa-perfil.service');
const crypto = require('crypto');

function texto(valor) {
    return String(valor ?? '').trim();
}

function obtenerConfiguracionWhatsApp() {
    const version = texto(process.env.WHATSAPP_GRAPH_VERSION || 'v26.0');
    const phoneNumberId = texto(process.env.WHATSAPP_PHONE_NUMBER_ID);
    const wabaId = texto(process.env.WHATSAPP_WABA_ID);
    const accessToken = texto(process.env.WHATSAPP_ACCESS_TOKEN);
    const verifyToken = texto(process.env.WHATSAPP_VERIFY_TOKEN);
    const appSecret = texto(process.env.WHATSAPP_APP_SECRET);
    const allowFreeform = texto(process.env.WHATSAPP_ALLOW_FREEFORM || 'false').toLowerCase() === 'true';
    const requireSignature = texto(process.env.WHATSAPP_REQUIRE_SIGNATURE || 'true').toLowerCase() !== 'false';
    const language = texto(process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'es_PE');

    return {
        integracion_real: true,
        proveedor: 'Meta WhatsApp Business Cloud API',
        graph_version: version,
        phone_number_id_configurado: Boolean(phoneNumberId),
        waba_id_configurado: Boolean(wabaId),
        access_token_configurado: Boolean(accessToken),
        verify_token_configurado: Boolean(verifyToken),
        app_secret_configurado: Boolean(appSecret),
        firma_webhook_requerida: requireSignature,
        mensajes_libres_permitidos: allowFreeform,
        template_language: language,
        templates: {
            cotizacion: texto(process.env.WHATSAPP_TEMPLATE_COTIZACION),
            venta: texto(process.env.WHATSAPP_TEMPLATE_VENTA),
            servicio: texto(process.env.WHATSAPP_TEMPLATE_SERVICIO),
            comprobante: texto(process.env.WHATSAPP_TEMPLATE_COMPROBANTE)
        },
        listo_envio: Boolean(phoneNumberId && accessToken),
        listo_webhook: Boolean(verifyToken && (!requireSignature || appSecret))
    };
}

function obtenerCredenciales() {
    const config = obtenerConfiguracionWhatsApp();
    return {
        ...config,
        phoneNumberId: texto(process.env.WHATSAPP_PHONE_NUMBER_ID),
        accessToken: texto(process.env.WHATSAPP_ACCESS_TOKEN),
        verifyToken: texto(process.env.WHATSAPP_VERIFY_TOKEN),
        appSecret: texto(process.env.WHATSAPP_APP_SECRET)
    };
}

function validarConfiguracionEnvio() {
    const c = obtenerCredenciales();
    const faltantes = [];
    if (!c.phoneNumberId) faltantes.push('WHATSAPP_PHONE_NUMBER_ID');
    if (!c.accessToken) faltantes.push('WHATSAPP_ACCESS_TOKEN');
    return { ok: faltantes.length === 0, faltantes, config: obtenerConfiguracionWhatsApp() };
}

function normalizarTelefono(valor) {
    let numero = texto(valor).replace(/\D/g, '');
    if (numero.startsWith('00')) numero = numero.slice(2);
    if (numero.length === 9 && numero.startsWith('9')) numero = `51${numero}`;
    if (numero.startsWith('0') && numero.length > 9) numero = numero.replace(/^0+/, '');
    if (!/^\d{8,15}$/.test(numero)) {
        const error = new Error('El teléfono del cliente no tiene un formato válido para WhatsApp.');
        error.status = 409;
        error.code = 'WHATSAPP_TELEFONO_INVALIDO';
        throw error;
    }
    return numero;
}

async function verificarNumeroMeta(numero) {
    const c=obtenerCredenciales();
    if(!/^\d+$/.test(c.phoneNumberId)||!/^v\d+\.\d+$/.test(c.graph_version)||!c.accessToken)throw Object.assign(new Error('Configura Phone Number ID y Access Token en Render'),{status:409});
    try {
        const response=await fetch(`https://graph.facebook.com/${c.graph_version}/${c.phoneNumberId}?fields=display_phone_number`,{headers:{Authorization:`Bearer ${c.accessToken}`},signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw new Error('Meta no respondió correctamente');
        const data=await response.json();const meta=String(data.display_phone_number||'').replace(/\D/g,'');
        if(!meta)throw new Error('Meta no devolvió teléfono');
        return {coincide:meta===numero,numero_meta:meta};
    } catch {throw Object.assign(new Error('No se pudo verificar el número en Meta. Revisa permisos, token y Phone Number ID.'),{status:502});}
}
async function graphRequest(pathname, options = {}) {
    const esperado=telefonoActual();
    if(esperado && String(options.method||'GET').toUpperCase()==='POST'){
        const verificado=await verificarNumeroMeta(esperado);
        if(!verificado.coincide)throw Object.assign(new Error('El número empresarial no coincide con el remitente de Meta. Envío bloqueado.'),{status:409});
    }
    const c = obtenerCredenciales();
    if (!c.phoneNumberId || !c.accessToken) {
        const error = new Error('WhatsApp Cloud API no está configurado.');
        error.status = 409;
        error.code = 'WHATSAPP_NO_CONFIGURADO';
        throw error;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
        const respuesta = await fetch(
            `https://graph.facebook.com/${c.graph_version}/${pathname}`,
            {
                ...options,
                signal: controller.signal,
                headers: {
                    Authorization: `Bearer ${c.accessToken}`,
                    ...(options.headers || {})
                }
            }
        );

        const raw = await respuesta.text();
        let data = {};
        try { data = raw ? JSON.parse(raw) : {}; } catch { data = { raw }; }

        if (!respuesta.ok) {
            const meta = data?.error || {};
            const error = new Error(meta.message || `Meta Graph API respondió HTTP ${respuesta.status}.`);
            error.status = 502;
            error.code = 'WHATSAPP_META_ERROR';
            error.meta = {
                http_status: respuesta.status,
                code: meta.code ?? null,
                subcode: meta.error_subcode ?? null,
                type: meta.type ?? null,
                fbtrace_id: meta.fbtrace_id ?? null
            };
            throw error;
        }

        return data;
    } catch (error) {
        if (error?.name === 'AbortError') {
            const timeoutError = new Error('Tiempo de espera agotado al conectar con Meta WhatsApp Cloud API.');
            timeoutError.status = 504;
            timeoutError.code = 'WHATSAPP_TIMEOUT';
            throw timeoutError;
        }
        throw error;
    } finally {
        clearTimeout(timeout);
    }
}

async function enviarTexto({ telefono, mensaje }) {
    const c = obtenerCredenciales();
    const to = normalizarTelefono(telefono);
    const body = texto(mensaje);
    if (!body) {
        const error = new Error('El mensaje de WhatsApp está vacío.');
        error.status = 400;
        throw error;
    }
    if (body.length > 4096) {
        const error = new Error('El mensaje supera el límite permitido para un mensaje de texto.');
        error.status = 400;
        throw error;
    }

    return graphRequest(`${c.phoneNumberId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to,
            type: 'text',
            text: { preview_url: false, body }
        })
    });
}

async function subirDocumento({ buffer, filename, mimeType = 'application/pdf' }) {
    const c = obtenerCredenciales();
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        const error = new Error('No se generó el documento para WhatsApp.');
        error.status = 500;
        throw error;
    }

    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', mimeType);
    form.append('file', new Blob([buffer], { type: mimeType }), filename);

    return graphRequest(`${c.phoneNumberId}/media`, {
        method: 'POST',
        body: form
    });
}

async function enviarDocumentoLibre({ telefono, mediaId, filename, caption = '' }) {
    const c = obtenerCredenciales();
    const to = normalizarTelefono(telefono);
    return graphRequest(`${c.phoneNumberId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to,
            type: 'document',
            document: {
                id: mediaId,
                filename,
                ...(texto(caption) ? { caption: texto(caption).slice(0, 1024) } : {})
            }
        })
    });
}

function parametrosTexto(valores = []) {
    return valores.map(valor => ({ type: 'text', text: String(valor ?? '') }));
}

async function enviarTemplate({ telefono, templateName, bodyParams = [], document = null }) {
    const c = obtenerCredenciales();
    const to = normalizarTelefono(telefono);
    const nombre = texto(templateName);
    if (!nombre) {
        const error = new Error('No se configuró la plantilla aprobada de WhatsApp para esta operación.');
        error.status = 409;
        error.code = 'WHATSAPP_TEMPLATE_NO_CONFIGURADO';
        throw error;
    }

    const components = [];
    if (document?.mediaId) {
        components.push({
            type: 'header',
            parameters: [{
                type: 'document',
                document: {
                    id: document.mediaId,
                    filename: document.filename || 'documento.pdf'
                }
            }]
        });
    }
    if (bodyParams.length) {
        components.push({ type: 'body', parameters: parametrosTexto(bodyParams) });
    }

    return graphRequest(`${c.phoneNumberId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to,
            type: 'template',
            template: {
                name: nombre,
                language: { code: c.template_language },
                ...(components.length ? { components } : {})
            }
        })
    });
}

async function enviarDocumentoInteligente({ telefono, templateName, bodyParams, buffer, filename, caption }) {
    const c = obtenerConfiguracionWhatsApp();
    const subida = await subirDocumento({ buffer, filename, mimeType: 'application/pdf' });
    const mediaId = subida?.id;
    if (!mediaId) {
        const error = new Error('Meta no devolvió el identificador del documento cargado.');
        error.status = 502;
        throw error;
    }

    if (texto(templateName)) {
        return enviarTemplate({
            telefono,
            templateName,
            bodyParams,
            document: { mediaId, filename }
        });
    }

    if (c.mensajes_libres_permitidos) {
        return enviarDocumentoLibre({ telefono, mediaId, filename, caption });
    }

    const error = new Error(
        'El documento fue preparado, pero no existe una plantilla aprobada configurada. Configure la plantilla en Meta o habilite WHATSAPP_ALLOW_FREEFORM=true solo para conversaciones dentro de la ventana de atención.'
    );
    error.status = 409;
    error.code = 'WHATSAPP_TEMPLATE_REQUERIDO';
    throw error;
}

function extraerWamid(respuesta) {
    return respuesta?.messages?.[0]?.id || null;
}

function verificarFirmaWebhook(rawBody, signature) {
    const c = obtenerCredenciales();
    if (!c.firma_webhook_requerida) return true;
    if (!c.appSecret || !rawBody || !signature) return false;

    const esperado = `sha256=${crypto
        .createHmac('sha256', c.appSecret)
        .update(rawBody)
        .digest('hex')}`;

    const a = Buffer.from(esperado);
    const b = Buffer.from(String(signature));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = {
    verificarNumeroMeta,
    obtenerConfiguracionWhatsApp,
    validarConfiguracionEnvio,
    normalizarTelefono,
    enviarTexto,
    enviarTemplate,
    enviarDocumentoInteligente,
    extraerWamid,
    verificarFirmaWebhook
};

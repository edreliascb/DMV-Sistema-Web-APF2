const {
    ejecutarConsulta
} = require('../config/db');


let tablaVerificada = false;


async function asegurarTablaAuditoria() {

    if (tablaVerificada) {
        return;
    }

    await ejecutarConsulta(
        `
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
        `
    );

    tablaVerificada = true;
}


function limpiarTexto(valor, maximo) {

    if (valor === null || valor === undefined) {
        return null;
    }

    const texto = String(valor).trim();

    if (!texto) {
        return null;
    }

    return texto.slice(0, maximo);
}


async function registrarAuditoria(datos = {}) {

    try {

        await asegurarTablaAuditoria();

        const idUsuario =
            Number.isInteger(Number(datos.id_usuario)) && Number(datos.id_usuario) > 0
                ? Number(datos.id_usuario)
                : null;

        await ejecutarConsulta(
            `
            INSERT INTO AuditoriaSistema (
                id_usuario,
                usuario,
                rol,
                modulo,
                accion,
                metodo,
                ruta,
                detalle,
                codigo_http,
                ip,
                user_agent
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                idUsuario,
                limpiarTexto(datos.usuario, 80),
                limpiarTexto(datos.rol, 50),
                limpiarTexto(datos.modulo, 80) || 'SISTEMA',
                limpiarTexto(datos.accion, 80) || 'OPERACION',
                limpiarTexto(datos.metodo, 10),
                limpiarTexto(datos.ruta, 250),
                limpiarTexto(datos.detalle, 500),
                Number.isFinite(Number(datos.codigo_http))
                    ? Number(datos.codigo_http)
                    : null,
                limpiarTexto(datos.ip, 100),
                limpiarTexto(datos.user_agent, 300)
            ]
        );

    } catch (error) {

        /*
         * La auditoría nunca debe interrumpir la operación principal.
         * El error queda solamente en el servidor.
         */
        console.error(
            'No se pudo registrar la auditoría:',
            error.message || error
        );

    }
}


function moduloDesdeRuta(ruta = '') {

    const texto = String(ruta).toLowerCase();

    const modulos = [
        ['/api/empresa-perfil', 'CONFIGURACION EMPRESARIAL'],
        ['/api/resumenes-sunat', 'RESUMENES SUNAT'],
        ['/api/clientes', 'CLIENTES'],
        ['/api/productos', 'INVENTARIO'],
        ['/api/categorias', 'CATEGORIAS'],
        ['/api/cotizaciones', 'COTIZACIONES'],
        ['/api/ventas', 'VENTAS'],
        ['/api/servicios', 'SERVICIOS TECNICOS'],
        ['/api/proveedores', 'PROVEEDORES'],
        ['/api/compras', 'COMPRAS'],
        ['/api/caja', 'CAJA'],
        ['/api/usuarios', 'USUARIOS Y ROLES'],
        ['/api/solicitudes', 'SOLICITUDES TI'],
        ['/api/cambios', 'CONTROL DE CAMBIOS'],
        ['/api/capacidad', 'CAPACIDAD'],
        ['/api/comprobantes', 'COMPROBANTES SUNAT'],
        ['/api/gre-sunat', 'GRE SUNAT'],
        ['/api/datos-peru', 'CONSULTA RUC DNI'],
        ['/api/reportes', 'REPORTES'],
        ['/api/dashboard', 'DASHBOARD'],
        ['/api/whatsapp', 'WHATSAPP BUSINESS'],
        ['/api/finanzas', 'FINANZAS'],
        ['/api/rendimiento-tecnicos', 'RENDIMIENTO TECNICOS'],
        ['/api/abastecimiento', 'ABASTECIMIENTO'],
        ['/api/almacen', 'ALMACEN'],
        ['/api/fichas-dmv', 'FICHAS TECNICAS'],
        ['/api/calidad-dmv', 'CONTROL DE CALIDAD'],
        ['/api/evaluacion-proveedores-dmv', 'EVALUACION PROVEEDORES'],
        ['/api/crm-dmv', 'CRM EMPRESARIAL'],
        ['/api/despachos-dmv', 'DESPACHOS Y DISTRIBUCION'],
        ['/api/activos-dmv', 'GESTION DE ACTIVOS'],
        ['/api/rrhh-dmv', 'RECURSOS HUMANOS'],
        ['/api/documentos-dmv', 'GESTION DOCUMENTAL'],
        ['/api/taller-dmv', 'TALLER INDUSTRIAL'],
        ['/api/proyectos-dmv', 'PROYECTOS DE INGENIERIA']
    ];

    const encontrado =
        modulos.find(
            item => texto.startsWith(item[0])
        );

    return encontrado
        ? encontrado[1]
        : 'SISTEMA';
}


function accionDesdePeticion(req) {

    const metodo =
        String(req.method || '').toUpperCase();

    const ruta =
        String(req.originalUrl || '').toLowerCase();

    if (ruta.includes('/aprobar')) return 'APROBAR';
    if (ruta.includes('/asignar')) return 'ASIGNAR';
    if (ruta.includes('/cerrar')) return 'CERRAR';
    if (ruta.includes('/abrir')) return 'ABRIR';
    if (ruta.includes('/estado')) return 'CAMBIAR ESTADO';
    if (ruta.includes('/password')) return 'RESTABLECER CONTRASEÑA';
    if (ruta.includes('/snapshot')) return 'GUARDAR EVIDENCIA';
    if (ruta.includes('/emitir')) return 'EMITIR COMPROBANTE';
    if (ruta.includes('/enviar')) return 'ENVIAR COMPROBANTE';

    if (metodo === 'POST') return 'REGISTRAR';
    if (metodo === 'PUT') return 'ACTUALIZAR';
    if (metodo === 'PATCH') return 'ACTUALIZAR';
    if (metodo === 'DELETE') return 'ELIMINAR';

    return metodo || 'OPERACION';
}


function obtenerIp(req) {
    // Usar la IP resuelta por Express según su configuración de proxy.
    return req.ip || req.socket?.remoteAddress || null;
}


function middlewareAuditoria(req, res, next) {

    const metodo =
        String(req.method || '').toUpperCase();

    const ruta =
        String(req.originalUrl || '');

    /*
     * Solo registramos lecturas GET/HEAD denegadas a usuarios autenticados.
     * El login se registra desde auth.controller.js para distinguir éxito y fallo.
     * La propia auditoría queda excluida para evitar recursividad.
     */
    if (
        metodo === 'OPTIONS' ||
        ruta.startsWith('/api/auth/login') ||
        ruta.startsWith('/api/auditoria') ||
        !ruta.startsWith('/api/')
    ) {
        return next();
    }

    res.on(
        'finish',
        () => {

            const usuario =
                req.usuario || {};

            const lectura = ['GET', 'HEAD'].includes(metodo);
            if (lectura && !(usuario.id_usuario && res.statusCode === 403)) return;

            registrarAuditoria({
                id_usuario: usuario.id_usuario,
                usuario: usuario.usuario,
                rol: usuario.rol,
                modulo: moduloDesdeRuta(ruta),
                accion: res.statusCode === 403 ? 'ACCESO DENEGADO' : accionDesdePeticion(req),
                metodo,
                ruta: ruta.split('?')[0],
                detalle:
                    `Operación ${metodo} finalizada con código HTTP ${res.statusCode}`,
                codigo_http: res.statusCode,
                ip: obtenerIp(req),
                user_agent: req.headers['user-agent']
            });

        }
    );

    next();
}


module.exports = {
    asegurarTablaAuditoria,
    registrarAuditoria,
    middlewareAuditoria
};

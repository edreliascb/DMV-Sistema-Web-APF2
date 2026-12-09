const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

require('dotenv').config();

const {
    ejecutarConsulta
} = require('./config/db');


const app = express();
const PORT =
    Number(process.env.PORT) || 3000;

const APP_VERSION = '3.26.0';
const APP_BUILD = 'APF3-GRE-SUNAT-REAL-26';


/* =========================================================
   RUTAS
   ========================================================= */

const authRoutes =
    require('./routes/auth.routes');

const protectedRoutes =
    require('./routes/protected.routes');

const clientesRoutes =
    require('./routes/clientes.routes');

const productosRoutes =
    require('./routes/productos.routes');

const categoriasRoutes =
    require('./routes/categorias.routes');

const cotizacionesRoutes =
    require('./routes/cotizaciones.routes');

const ventasRoutes =
    require('./routes/ventas.routes');

const serviciosRoutes =
    require('./routes/servicios.routes');

const proveedoresRoutes =
    require('./routes/proveedores.routes');

const comprasRoutes =
    require('./routes/compras.routes');

const cajaRoutes =
    require('./routes/caja.routes');

const usuariosRoutes =
    require('./routes/usuarios.routes');

const reportesRoutes =
    require('./routes/reportes.routes');

const solicitudesRoutes =
    require('./routes/solicitudes.routes');

const cambiosRoutes =
    require('./routes/cambios.routes');

const capacidadRoutes =
    require('./routes/capacidad.routes');

const comprobantesRoutes =
    require('./routes/comprobantes.routes');

const resumenesSunatRoutes =
    require('./routes/resumenes-sunat.routes');

const datosPeruRoutes =
    require('./routes/datos-peru.routes');

const dashboardRoutes =
    require('./routes/dashboard.routes');

const auditoriaRoutes =
    require('./routes/auditoria.routes');

const docsRoutes =
    require('./routes/docs.routes');

const whatsappRoutes =
    require('./routes/whatsapp.routes');
const empresaPerfilRoutes = require('./routes/empresa-perfil.routes');
const { contextoPerfil } = require('./services/empresa-perfil.service');
const { verificarToken: verificarPerfilToken } = require('./middleware/auth.middleware');

const finanzasRoutes =
    require('./routes/finanzas.routes');

const rendimientoTecnicosRoutes =
    require('./routes/rendimiento-tecnicos.routes');

const abastecimientoRoutes =
    require('./routes/abastecimiento.routes');

const almacenRoutes =
    require('./routes/almacen.routes');

const greSunatRoutes =
    require('./routes/gre-sunat.routes');

const {
    middlewareMetricas
} = require('./services/metricas.service');

const {
    middlewareAuditoria
} = require('./services/auditoria.service');


/* =========================================================
   CONFIGURACIÓN GENERAL DE SEGURIDAD
   ========================================================= */

app.disable('x-powered-by');

/*
 * Render trabaja detrás de un proxy inverso.
 * Esto permite que Express y express-rate-limit
 * interpreten correctamente X-Forwarded-For
 * y la IP real del cliente.
 */
app.set('trust proxy', 1);


/* =========================================================
   HELMET
   ========================================================= */

app.use(
    helmet({

        contentSecurityPolicy: {

            directives: {

                defaultSrc: [
                    "'self'"
                ],

                baseUri: [
                    "'self'"
                ],

                connectSrc: [
                    "'self'"
                ],

                fontSrc: [
                    "'self'",
                    'data:'
                ],

                formAction: [
                    "'self'"
                ],

                frameAncestors: [
                    "'none'"
                ],

                imgSrc: [
                    "'self'",
                    'data:'
                ],

                objectSrc: [
                    "'none'"
                ],

                /*
                 * El frontend actual utiliza estilos inline.
                 * Por compatibilidad se permite unsafe-inline
                 * únicamente para estilos.
                 */
                styleSrc: [
                    "'self'",
                    "'unsafe-inline'"
                ],

                /*
                 * Actualmente el comprobante de venta genera
                 * una ventana de impresión con un script inline.
                 * Se mantiene temporalmente por compatibilidad.
                 */
                scriptSrc: [
                    "'self'",
                    "'unsafe-inline'"
                ],

                /*
                 * Evita que localhost sea forzado a HTTPS
                 * durante el desarrollo local.
                 */
                upgradeInsecureRequests:
                    null

            }

        },

        referrerPolicy: {
            policy:
                'no-referrer'
        },

        crossOriginResourcePolicy: {
            policy:
                'same-origin'
        }

    })
);


/* =========================================================
   CORS
   ========================================================= */

const origenesPermitidos =
    String(
        process.env.CORS_ORIGINS ||
        `http://localhost:${PORT},http://127.0.0.1:${PORT}`
    )
        .split(',')
        .map(
            origen =>
                origen.trim()
        )
        .filter(Boolean);


const corsOptions = {

    origin:
        (
            origin,
            callback
        ) => {

            /*
             * Sin Origin:
             * Postman, curl o solicitudes del mismo servidor.
             */
            if (!origin) {

                return callback(
                    null,
                    true
                );

            }


            if (
                origenesPermitidos.includes(
                    origin
                )
            ) {

                return callback(
                    null,
                    true
                );

            }


            const error =
                new Error(
                    'Origen no permitido por CORS'
                );


            error.status =
                403;


            return callback(
                error
            );

        },


    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],


    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ],


    credentials:
        false,


    optionsSuccessStatus:
        204

};


app.use(
    cors(
        corsOptions
    )
);


/* =========================================================
   RATE LIMIT GENERAL
   ========================================================= */

const limiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max:
            300,

        standardHeaders:
            true,

        legacyHeaders:
            false,

        message: {

            success:
                false,

            mensaje:
                'Demasiadas solicitudes. Intente nuevamente más tarde.'

        }

    });


app.use(
    limiter
);


/* =========================================================
   RATE LIMIT ESPECIAL PARA LOGIN
   ========================================================= */

const loginLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max:
            20,

        standardHeaders:
            true,

        legacyHeaders:
            false,

        message: {

            success:
                false,

            mensaje:
                'Demasiados intentos de inicio de sesión. Intente nuevamente en unos minutos.'

        }

    });


app.use(
    '/api/auth/login',
    loginLimiter
);


/* =========================================================
   BODY PARSERS
   ========================================================= */

app.use(
    express.json({
        limit:
            '1mb',

        verify:
            (req, res, buffer) => {

                if (
                    String(req.originalUrl || '')
                        .startsWith('/api/whatsapp/webhook')
                ) {

                    req.rawBody =
                        Buffer.from(buffer);

                }

            }
    })
);


app.use(
    express.urlencoded({

        extended:
            true,

        limit:
            '1mb'

    })
);


/* =========================================================
   MÉTRICAS DE CAPACIDAD Y RENDIMIENTO
   ========================================================= */

app.use(
    middlewareMetricas
);


/* =========================================================
   AUDITORÍA AUTOMÁTICA DE OPERACIONES
   ========================================================= */

app.use(
    middlewareAuditoria
);


/* =========================================================
   FRONTEND
   ========================================================= */

app.use(
    express.static(
        path.join(
            __dirname,
            '..',
            'frontend'
        )
    )
);


/* =========================================================
   DOCUMENTACIÓN OPENAPI / API DOCS
   ========================================================= */

app.use(
    '/api-docs',
    docsRoutes
);


/* =========================================================
   API PRINCIPAL
   ========================================================= */

app.get(
    '/api',

    (req, res) => {

        return res
            .status(200)
            .json({

                success:
                    true,

                sistema:
                    'DMV Suministros e Ingeniería',

                proyecto:
                    'APF3',

                mensaje:
                    'API funcionando correctamente',

                version:
                    APP_VERSION,

                modulos: [

                    'Autenticación',
                    'Seguridad',
                    'Clientes',
                    'Productos',
                    'Categorías Administrables',
                    'Cotizaciones',
                    'Ventas',
                    'Servicios Técnicos',
                    'Proveedores',
                    'Compras',
                    'Órdenes de Compra y Recepción de Mercadería',
                    'Almacenes, Transferencias e Inventario Físico',
                    'GRE SUNAT Remitente - API REST OAuth 2.0',
                    'Caja',
                    'Usuarios y Roles',
                    'Reportes',
                    'Solicitudes TI',
                    'Control de Cambios',
                    'Capacidad y Rendimiento',
                    'Comprobantes Electrónicos SUNAT',
                    'Dashboard Operativo y Notificaciones',
                    'Auditoría y Bitácora',
                    'WhatsApp Business Cloud API',
                    'Finanzas: Cuentas por Cobrar/Pagar y Cuadre',
                    'Rendimiento de Técnicos e Historial 360°',
                    'Documentación OpenAPI / API Docs'

                ]

            });

    }
);


/* =========================================================
   HEALTH / VALIDACIÓN OPERATIVA
   ========================================================= */

app.get(
    '/api/health',

    async (req, res) => {

        const inicio =
            Date.now();

        try {

            await ejecutarConsulta(
                'SELECT 1 AS ok'
            );

            const latenciaBD =
                Date.now() - inicio;

            return res
                .status(200)
                .json({

                    success:
                        true,

                    servicio:
                        'DMV API',

                    proyecto:
                        'APF3',

                    version:
                        APP_VERSION,

                    build:
                        APP_BUILD,

                    rutasCriticas: [
                        '/api/finanzas',
                        '/api/resumenes-sunat',
                        '/api/whatsapp',
                        '/api/gre-sunat'
                    ],

                    entorno:
                        process.env.NODE_ENV ||
                        'development',

                    estado:
                        'ONLINE',

                    baseDatos:
                        'ONLINE',

                    latenciaBaseDatosMs:
                        latenciaBD,

                    uptimeSegundos:
                        Math.floor(
                            process.uptime()
                        ),

                    fecha:
                        new Date()
                            .toISOString()

                });

        } catch (error) {

            console.error(
                'Health check BD:',
                error.message || error
            );

            return res
                .status(503)
                .json({

                    success:
                        false,

                    servicio:
                        'DMV API',

                    proyecto:
                        'APF3',

                    version:
                        APP_VERSION,

                    build:
                        APP_BUILD,

                    entorno:
                        process.env.NODE_ENV ||
                        'development',

                    estado:
                        'DEGRADADO',

                    baseDatos:
                        'NO DISPONIBLE',

                    uptimeSegundos:
                        Math.floor(
                            process.uptime()
                        ),

                    fecha:
                        new Date()
                            .toISOString()

                });

        }

    }
);


/* Proteccion activa: NO se emiten ni transmiten documentos a SUNAT.
   Consultas DNI/RUC y operaciones de venta no se ven afectadas. */
const { bloquearEnviosTributarios } = require('./middleware/bloquear-envios-tributarios.middleware');
app.use(bloquearEnviosTributarios);

/* =========================================================
   RUTAS API
   ========================================================= */

// Datos fiscales por solicitud, sin modificar process.env. El webhook de Meta conserva su autenticación original.
app.use('/api/empresa-perfil', empresaPerfilRoutes);
app.use('/api/proyectos-dmv', require('./routes/dmv-proyectos.routes'));
for (const ruta of ['/api/comprobantes','/api/resumenes-sunat','/api/gre-sunat','/api/cotizaciones','/api/whatsapp']) {
    app.use(ruta, (req,res,next) => {
        if (ruta === '/api/whatsapp' && req.path === '/webhook') return next();
        return verificarPerfilToken(req,res,()=>{
            if (['/api/comprobantes','/api/resumenes-sunat','/api/gre-sunat'].includes(ruta) && (!['GET','HEAD','OPTIONS'].includes(req.method) || (ruta==='/api/gre-sunat' && /\/consultar\/?$/i.test(req.path)))) return res.status(403).json({success:false,mensaje:'Producción pendiente de habilitación. Emisión y transmisión bloqueadas.'});
            return contextoPerfil(req,res,next);
        });
    });
}

app.use(
    '/api/auth',
    authRoutes
);


app.use(
    '/api/protected',
    protectedRoutes
);


app.use(
    '/api/clientes',
    clientesRoutes
);


app.use(
    '/api/productos',
    productosRoutes
);

app.use(
    '/api/categorias',
    categoriasRoutes
);


app.use(
    '/api/cotizaciones',
    cotizacionesRoutes
);


app.use(
    '/api/ventas',
    ventasRoutes
);


app.use('/api/servicios/:id/taller', require('./routes/dmv-taller.routes'));
app.use('/api/fichas-dmv', require('./routes/dmv-fichas.routes'));
app.use('/api/respaldos-dmv', require('./routes/dmv-respaldos.routes'));
app.use('/api/reportes-pro-dmv', require('./routes/dmv-reportes-pro.routes'));
app.use('/api/asistente-dmv', require('./routes/dmv-asistente.routes'));
app.use('/api/portal-proveedores-dmv', require('./routes/dmv-portal-proveedores.routes'));
app.use('/api/portal-clientes-dmv', require('./routes/dmv-portal-clientes.routes'));
app.use('/api/bi-dmv', require('./routes/dmv-bi.routes'));
app.use('/api/calidad-dmv', require('./routes/dmv-calidad.routes'));
app.use('/api/evaluacion-proveedores-dmv', require('./routes/dmv-proveedores.routes'));
app.use('/api/crm-dmv', require('./routes/dmv-crm.routes'));
app.use('/api/despachos-dmv', require('./routes/dmv-despachos.routes'));
app.use('/api/activos-dmv', require('./routes/dmv-activos.routes'));
app.use('/api/rrhh-dmv', require('./routes/dmv-rrhh.routes'));
app.use('/api/documentos-dmv', require('./routes/dmv-documentos.routes'));
app.use('/api/alertas-dmv', require('./routes/dmv-alertas.routes'));
app.use('/api/taller-dmv', require('./routes/dmv-taller-centro.routes'));

app.use(
    '/api/servicios',
    serviciosRoutes
);


app.use(
    '/api/proveedores',
    proveedoresRoutes
);


app.use(
    '/api/compras',
    comprasRoutes
);


app.use(
    '/api/caja',
    cajaRoutes
);


app.use(
    '/api/usuarios',
    usuariosRoutes
);


app.use(
    '/api/reportes',
    reportesRoutes
);


app.use(
    '/api/solicitudes',
    solicitudesRoutes
);


app.use(
    '/api/cambios',
    cambiosRoutes
);


app.use(
    '/api/capacidad',
    capacidadRoutes
);


app.use(
    '/api/comprobantes',
    comprobantesRoutes
);

app.use(
    '/api/resumenes-sunat',
    resumenesSunatRoutes
);


app.use(
    '/api/datos-peru',
    datosPeruRoutes
);


app.use(
    '/api/dashboard',
    dashboardRoutes
);


app.use(
    '/api/auditoria',
    auditoriaRoutes
);


app.use(
    '/api/whatsapp',
    whatsappRoutes
);

app.use(
    '/api/finanzas',
    finanzasRoutes
);

app.use(
    '/api/rendimiento-tecnicos',
    rendimientoTecnicosRoutes
);

app.use(
    '/api/abastecimiento',
    abastecimientoRoutes
);

app.use(
    '/api/almacen',
    almacenRoutes
);

app.use(
    '/api/gre-sunat',
    greSunatRoutes
);
/* =========================================================
   TEST
   ========================================================= */

app.get(
    '/api/test',

    (req, res) => {

        return res
            .status(200)
            .json({

                success:
                    true,

                mensaje:
                    'Servidor Express funcionando correctamente'

            });

    }
);


/* =========================================================
   404
   ========================================================= */

app.use(
    (req, res) => {

        return res
            .status(404)
            .json({

                success:
                    false,

                mensaje:
                    'Ruta no encontrada'

            });

    }
);


/* =========================================================
   ERROR GENERAL
   ========================================================= */

app.use(
    (
        error,
        req,
        res,
        next
    ) => {

        console.error(
            error
        );


        /*
         * JSON inválido
         */
        if (
            error.type ===
            'entity.parse.failed'
        ) {

            return res
                .status(400)
                .json({

                    success:
                        false,

                    mensaje:
                        'El cuerpo de la solicitud contiene JSON inválido'

                });

        }


        /*
         * Solicitud demasiado grande
         */
        if (
            error.type ===
            'entity.too.large'
        ) {

            return res
                .status(413)
                .json({

                    success:
                        false,

                    mensaje:
                        'La solicitud supera el tamaño máximo permitido'

                });

        }


        /*
         * Error CORS
         */
        if (
            Number(
                error.status
            ) ===
            403
        ) {

            return res
                .status(403)
                .json({

                    success:
                        false,

                    mensaje:
                        'Origen no autorizado'

                });

        }


        /*
         * No enviar detalles internos al cliente
         */
        return res
            .status(500)
            .json({

                success:
                    false,

                mensaje:
                    'Error interno del servidor'

            });

    }
);


/* =========================================================
   SERVIDOR
   ========================================================= */

const server =
    app.listen(
        PORT,

        () => {

            console.log('');

            console.log(
                '=============================================='
            );

            console.log(
                ' DMV SUMINISTROS E INGENIERÍA'
            );

            console.log(
                ' SISTEMA WEB - APF3'
            );

            console.log(
                '=============================================='
            );

            console.log('');

            console.log(
                `✅ Servidor: http://localhost:${PORT}`
            );

            console.log(
                `🏷️ Versión: ${APP_VERSION} | ${APP_BUILD}`
            );

            console.log(
                `🌐 Entorno: ${process.env.NODE_ENV || 'development'}`
            );

            console.log(
                `❤️ Health: http://localhost:${PORT}/api/health`
            );

            console.log(
                `📚 API Docs: http://localhost:${PORT}/api-docs`
            );

            console.log(
                `👥 Clientes: http://localhost:${PORT}/api/clientes`
            );

            console.log(
                `📦 Productos: http://localhost:${PORT}/api/productos`
            );

            console.log(
                `🏬 Almacén: http://localhost:${PORT}/api/almacen/resumen`
            );

            console.log(
                `📝 Cotizaciones: http://localhost:${PORT}/api/cotizaciones`
            );

            console.log(
                `💰 Ventas: http://localhost:${PORT}/api/ventas`
            );

            console.log(
                `🔧 Servicios: http://localhost:${PORT}/api/servicios`
            );

            console.log(
                `🏭 Proveedores: http://localhost:${PORT}/api/proveedores`
            );

            console.log(
                `🛒 Compras: http://localhost:${PORT}/api/compras`
            );

            console.log(
                `📋 Abastecimiento: http://localhost:${PORT}/api/abastecimiento/ordenes`
            );

            console.log(
                `💵 Caja: http://localhost:${PORT}/api/caja/actual`
            );

            console.log(
                `🎫 Solicitudes TI: http://localhost:${PORT}/api/solicitudes`
            );

            console.log(
                `🔄 Control de Cambios: http://localhost:${PORT}/api/cambios`
            );

            console.log(
                `📈 Capacidad: http://localhost:${PORT}/api/capacidad/resumen`
            );

            console.log(
                `🧾 Comprobantes SUNAT: http://localhost:${PORT}/api/comprobantes`
            );

            console.log(
                `📒 Finanzas: http://localhost:${PORT}/api/finanzas/resumen`
            );

            console.log(
                `📤 Resumen Diario SUNAT: http://localhost:${PORT}/api/resumenes-sunat`
            );

            console.log(
                `💬 WhatsApp Business: http://localhost:${PORT}/api/whatsapp/configuracion`
            );

            console.log(
                `🔎 Consulta RUC/DNI: http://localhost:${PORT}/api/datos-peru`
            );

            console.log('');

            console.log(
                '=============================================='
            );

        }
    );


/* =========================================================
   CIERRE CONTROLADO DEL SERVICIO
   ========================================================= */

function cerrarServidor(
    senal
) {

    console.log('');
    console.log(
        `🛑 Señal ${senal} recibida. Cerrando servicio DMV...`
    );

    server.close(
        () => {

            console.log(
                '✅ Servicio detenido correctamente'
            );

            process.exit(0);

        }
    );

    setTimeout(
        () => {

            console.error(
                '❌ Cierre forzado por tiempo excedido'
            );

            process.exit(1);

        },
        10000
    ).unref();

}


process.on(
    'SIGINT',
    () => cerrarServidor('SIGINT')
);

process.on(
    'SIGTERM',
    () => cerrarServidor('SIGTERM')
);


module.exports = {
    app,
    server
};


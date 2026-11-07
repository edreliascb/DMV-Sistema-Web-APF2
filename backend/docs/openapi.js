const bearer = [{ bearerAuth: [] }];

function ok(description = 'Operación realizada correctamente') {
    return {
        200: {
            description,
            content: {
                'application/json': {
                    schema: {
                        type: 'object',
                        additionalProperties: true
                    }
                }
            }
        },
        400: { description: 'Solicitud inválida' },
        401: { description: 'No autenticado / token ausente o inválido' },
        403: { description: 'Usuario sin permisos para la operación' },
        404: { description: 'Recurso no encontrado' },
        500: { description: 'Error interno del servidor' }
    };
}

function pathId(name = 'id') {
    return [{
        name,
        in: 'path',
        required: true,
        schema: { type: 'integer', minimum: 1 }
    }];
}

function jsonBody(schema, example) {
    return {
        required: true,
        content: {
            'application/json': {
                schema,
                ...(example ? { example } : {})
            }
        }
    };
}

const objectBody = jsonBody({ type: 'object', additionalProperties: true });

const spec = {
    openapi: '3.0.3',
    info: {
        title: 'DMV Suministros e Ingeniería - API REST',
        version: '3.26.0',
        description: [
            'Documentación OpenAPI de la versión final APF3.',
            'La mayoría de endpoints requieren un JWT enviado como `Authorization: Bearer <token>`.',
            'Los permisos dependen del rol: ADMINISTRADOR, VENTAS, TECNICO o CAJA.'
        ].join('\n\n')
    },
    servers: [
        {
            url: '/api',
            description: 'Servidor actual'
        }
    ],
    tags: [
        { name: 'Sistema', description: 'Estado general y salud de la API' },
        { name: 'Autenticación', description: 'Inicio de sesión y validación de JWT' },
        { name: 'Clientes' },
        { name: 'Productos e Inventario' },
        { name: 'Categorías' },
        { name: 'Cotizaciones' },
        { name: 'Ventas' },
        { name: 'Servicios Técnicos' },
        { name: 'Proveedores' },
        { name: 'Compras' },
        { name: 'Abastecimiento' },
        { name: 'Almacén e Inventario Físico' },
        { name: 'GRE SUNAT' },
        { name: 'Caja' },
        { name: 'Usuarios y Roles' },
        { name: 'Reportes' },
        { name: 'Solicitudes TI' },
        { name: 'Control de Cambios' },
        { name: 'Capacidad y Rendimiento' },
        { name: 'Comprobantes SUNAT' },
        { name: 'Resumen Diario SUNAT' },
        { name: 'Consulta RUC/DNI' },
        { name: 'Dashboard' },
        { name: 'Auditoría' },
        { name: 'WhatsApp Business' },
        { name: 'Finanzas' }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Token JWT obtenido en POST /auth/login'
            }
        },
        schemas: {
            LoginRequest: {
                type: 'object',
                required: ['usuario', 'password'],
                properties: {
                    usuario: { type: 'string', example: 'admin' },
                    password: { type: 'string', format: 'password', example: '********' }
                }
            },
            ClienteRequest: {
                type: 'object',
                required: ['tipo_documento', 'numero_documento', 'nombres_razon_social'],
                properties: {
                    tipo_documento: { type: 'string', example: 'RUC' },
                    numero_documento: { type: 'string', example: '20123456789' },
                    nombres_razon_social: { type: 'string', example: 'Empresa Demo SAC' },
                    direccion: { type: 'string' },
                    telefono: { type: 'string' },
                    correo: { type: 'string', format: 'email' }
                }
            },
            ProductoRequest: {
                type: 'object',
                required: ['codigo', 'nombre', 'precio', 'stock'],
                properties: {
                    id_categoria: { type: 'integer' },
                    codigo: { type: 'string', example: 'PRD-001' },
                    nombre: { type: 'string', example: 'Producto demo' },
                    descripcion: { type: 'string' },
                    precio: { type: 'number', format: 'double', example: 100 },
                    stock: { type: 'integer', example: 10 },
                    stock_minimo: { type: 'integer', example: 5 }
                }
            },
            CotizacionRequest: {
                type: 'object',
                required: ['id_cliente', 'productos'],
                properties: {
                    id_cliente: { type: 'integer', example: 1 },
                    validez_dias: { type: 'integer', minimum: 1, maximum: 90, example: 15 },
                    observaciones: { type: 'string', maxLength: 1000 },
                    condiciones_comerciales: { type: 'string', maxLength: 1000 },
                    productos: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                id_producto: { type: 'integer' },
                                cantidad: { type: 'integer' }
                            }
                        }
                    }
                }
            },
            ServicioRequest: {
                type: 'object',
                required: ['id_cliente', 'descripcion'],
                properties: {
                    id_cliente: { type: 'integer' },
                    descripcion: { type: 'string' },
                    observaciones: { type: 'string' }
                }
            },
            SolicitudTIRequest: {
                type: 'object',
                required: ['tipo', 'asunto', 'descripcion', 'prioridad'],
                properties: {
                    tipo: { type: 'string', enum: ['INFORMACION', 'ACCESO', 'SOPORTE'] },
                    asunto: { type: 'string' },
                    descripcion: { type: 'string' },
                    prioridad: { type: 'string', enum: ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] }
                }
            },
            CambioRequest: {
                type: 'object',
                required: ['categoria', 'tipo_cambio', 'impacto', 'riesgo', 'titulo', 'descripcion'],
                properties: {
                    categoria: { type: 'string', enum: ['APLICACION', 'INFRAESTRUCTURA', 'DOCUMENTACION', 'CALENDARIO'] },
                    tipo_cambio: { type: 'string', enum: ['ESTANDAR', 'NORMAL', 'EMERGENCIA'] },
                    impacto: { type: 'string', enum: ['BAJO', 'MEDIO', 'ALTO'] },
                    riesgo: { type: 'string', enum: ['BAJO', 'MEDIO', 'ALTO'] },
                    titulo: { type: 'string' },
                    descripcion: { type: 'string' },
                    justificacion: { type: 'string' },
                    componentes: { type: 'string' },
                    plan_pruebas: { type: 'string' },
                    plan_reversion: { type: 'string' },
                    plan_contingencia: { type: 'string' }
                }
            },
            UsuarioRequest: {
                type: 'object',
                required: ['nombres', 'apellidos', 'usuario', 'password', 'id_rol'],
                properties: {
                    nombres: { type: 'string' },
                    apellidos: { type: 'string' },
                    correo: { type: 'string', format: 'email' },
                    usuario: { type: 'string' },
                    password: { type: 'string', format: 'password', minLength: 8 },
                    id_rol: { type: 'integer' }
                }
            }
        }
    },
    paths: {
        '/': {
            get: { tags: ['Sistema'], summary: 'Información general de la API', responses: ok() }
        },
        '/health': {
            get: { tags: ['Sistema'], summary: 'Comprobar estado del servicio', responses: ok('Servicio en línea') }
        },
        '/test': {
            get: { tags: ['Sistema'], summary: 'Prueba simple de Express', responses: ok() }
        },
        '/auth/login': {
            post: {
                tags: ['Autenticación'],
                summary: 'Iniciar sesión y obtener JWT',
                security: [],
                requestBody: jsonBody({ $ref: '#/components/schemas/LoginRequest' }),
                responses: {
                    200: { description: 'Autenticación correcta; devuelve token JWT y usuario' },
                    400: { description: 'Usuario y contraseña obligatorios' },
                    401: { description: 'Credenciales incorrectas' },
                    429: { description: 'Demasiados intentos de inicio de sesión' }
                }
            }
        },
        '/protected/perfil': {
            get: { tags: ['Autenticación'], summary: 'Obtener perfil del usuario autenticado', security: bearer, responses: ok() }
        },
        '/protected/admin': {
            get: { tags: ['Autenticación'], summary: 'Verificar acceso ADMINISTRADOR', security: bearer, responses: ok() }
        },
        '/protected/ventas': {
            get: { tags: ['Autenticación'], summary: 'Verificar acceso ADMINISTRADOR/VENTAS', security: bearer, responses: ok() }
        },
        '/protected/tecnico': {
            get: { tags: ['Autenticación'], summary: 'Verificar acceso ADMINISTRADOR/TECNICO', security: bearer, responses: ok() }
        },

        '/clientes': {
            get: { tags: ['Clientes'], summary: 'Listar/buscar clientes', security: bearer, parameters: [{ name: 'buscar', in: 'query', schema: { type: 'string' } }], responses: ok() },
            post: { tags: ['Clientes'], summary: 'Registrar cliente', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/ClienteRequest' }), responses: ok('Cliente registrado') }
        },
        '/clientes/{id}': {
            get: { tags: ['Clientes'], summary: 'Obtener cliente', security: bearer, parameters: pathId(), responses: ok() },
            put: { tags: ['Clientes'], summary: 'Actualizar cliente', security: bearer, parameters: pathId(), requestBody: jsonBody({ $ref: '#/components/schemas/ClienteRequest' }), responses: ok() },
            delete: { tags: ['Clientes'], summary: 'Desactivar cliente', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/clientes/{id}/historial': {
            get: { tags: ['Clientes'], summary: 'Obtener historial 360° del cliente: cotizaciones, ventas, servicios, comprobantes y pagos', security: bearer, parameters: pathId(), responses: ok() }
        },

        '/productos/categorias': {
            get: { tags: ['Productos e Inventario'], summary: 'Listar categorías', security: bearer, responses: ok() }
        },
        '/productos': {
            get: { tags: ['Productos e Inventario'], summary: 'Listar/buscar productos', security: bearer, parameters: [{ name: 'buscar', in: 'query', schema: { type: 'string' } }], responses: ok() },
            post: { tags: ['Productos e Inventario'], summary: 'Registrar producto', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/ProductoRequest' }), responses: ok() }
        },
        '/productos/alertas/stock-bajo': {
            get: { tags: ['Productos e Inventario'], summary: 'Listar productos con stock bajo', security: bearer, responses: ok() }
        },
        '/productos/{id}/kardex': {
            get: { tags: ['Productos e Inventario'], summary: 'Consultar Kardex de un producto', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/productos/{id}': {
            get: { tags: ['Productos e Inventario'], summary: 'Obtener producto', security: bearer, parameters: pathId(), responses: ok() },
            put: { tags: ['Productos e Inventario'], summary: 'Actualizar producto', security: bearer, parameters: pathId(), requestBody: jsonBody({ $ref: '#/components/schemas/ProductoRequest' }), responses: ok() },
            delete: { tags: ['Productos e Inventario'], summary: 'Desactivar producto', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/productos/{id}/stock': {
            patch: { tags: ['Productos e Inventario'], summary: 'Ajustar stock y registrar Kardex', security: bearer, parameters: pathId(), requestBody: jsonBody({ type: 'object', required: ['stock'], properties: { stock: { type: 'integer' } } }), responses: ok() }
        },


        '/categorias': {
            get: { tags: ['Categorías'], summary: 'Listar categorías con productos asociados', security: bearer, responses: ok() },
            post: { tags: ['Categorías'], summary: 'Registrar categoría', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/categorias/{id}': {
            put: { tags: ['Categorías'], summary: 'Actualizar categoría', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/categorias/{id}/estado': {
            patch: { tags: ['Categorías'], summary: 'Activar o desactivar categoría', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },

        '/cotizaciones': {
            get: { tags: ['Cotizaciones'], summary: 'Listar/buscar cotizaciones', security: bearer, responses: ok() },
            post: { tags: ['Cotizaciones'], summary: 'Registrar cotización', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/CotizacionRequest' }), responses: ok() }
        },
        '/cotizaciones/{id}': {
            get: { tags: ['Cotizaciones'], summary: 'Obtener detalle de cotización', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/cotizaciones/{id}/estado': {
            patch: { tags: ['Cotizaciones'], summary: 'Actualizar estado de cotización', security: bearer, parameters: pathId(), requestBody: jsonBody({ type: 'object', properties: { estado: { type: 'string' } } }), responses: ok() }
        },
        '/cotizaciones/{id}/pdf': {
            get: { tags: ['Cotizaciones'], summary: 'Descargar cotización en PDF', security: bearer, parameters: pathId(), responses: { 200: { description: 'PDF de la cotización' }, 401: { description: 'No autenticado' }, 404: { description: 'Cotización no encontrada' } } }
        },

        '/ventas': {
            get: { tags: ['Ventas'], summary: 'Listar/buscar ventas', security: bearer, responses: ok() }
        },
        '/ventas/{id}': {
            get: { tags: ['Ventas'], summary: 'Obtener venta', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/ventas/desde-cotizacion/{id}': {
            post: {
                tags: ['Ventas'],
                summary: 'Convertir cotización aprobada en venta',
                description: 'Valida estado, stock, duplicidad, actualiza inventario/Kardex y registra el movimiento de caja cuando corresponde.',
                security: bearer,
                parameters: pathId(),
                requestBody: jsonBody({ type: 'object', required: ['metodo_pago'], properties: { metodo_pago: { type: 'string', enum: ['EFECTIVO', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'TARJETA', 'CREDITO'] } } }),
                responses: ok()
            }
        },

        '/ventas/desde-servicio/{id}': {
            post: {
                tags: ['Ventas', 'Servicios Técnicos'],
                summary: 'Cobrar un servicio técnico finalizado y generar su venta',
                description: 'Operación transaccional: valida servicio finalizado, evita doble cobro, permite repuestos, descuenta stock/Kardex y registra Caja salvo ventas a crédito.',
                security: bearer,
                parameters: pathId(),
                requestBody: jsonBody({
                    type: 'object',
                    required: ['precio_servicio', 'metodo_pago'],
                    properties: {
                        precio_servicio: { type: 'number', minimum: 0.01, description: 'Valor del servicio sin IGV' },
                        metodo_pago: { type: 'string', enum: ['EFECTIVO', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'TARJETA', 'CREDITO'] },
                        descripcion_facturable: { type: 'string' },
                        productos: {
                            type: 'array',
                            items: {
                                type: 'object',
                                required: ['id_producto', 'cantidad'],
                                properties: {
                                    id_producto: { type: 'integer' },
                                    cantidad: { type: 'integer', minimum: 1 }
                                }
                            }
                        }
                    }
                }),
                responses: ok()
            }
        },

        '/servicios/tecnicos': {
            get: { tags: ['Servicios Técnicos'], summary: 'Listar técnicos disponibles', security: bearer, responses: ok() }
        },
        '/servicios': {
            get: { tags: ['Servicios Técnicos'], summary: 'Listar servicios; TECNICO solo ve los asignados a él', security: bearer, responses: ok() },
            post: { tags: ['Servicios Técnicos'], summary: 'Registrar servicio técnico', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/ServicioRequest' }), responses: ok() }
        },
        '/servicios/{id}': {
            get: { tags: ['Servicios Técnicos'], summary: 'Obtener servicio', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/servicios/{id}/asignar': {
            patch: { tags: ['Servicios Técnicos'], summary: 'Asignar técnico (ADMINISTRADOR)', security: bearer, parameters: pathId(), requestBody: jsonBody({ type: 'object', required: ['id_tecnico'], properties: { id_tecnico: { type: 'integer' } } }), responses: ok() }
        },
        '/servicios/{id}/estado': {
            patch: { tags: ['Servicios Técnicos'], summary: 'Actualizar estado del servicio', security: bearer, parameters: pathId(), requestBody: jsonBody({ type: 'object', required: ['estado'], properties: { estado: { type: 'string' }, observaciones: { type: 'string' } } }), responses: ok() }
        },

        '/proveedores': {
            get: { tags: ['Proveedores'], summary: 'Listar/buscar proveedores', security: bearer, responses: ok() },
            post: { tags: ['Proveedores'], summary: 'Registrar proveedor', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/proveedores/{id}': {
            get: { tags: ['Proveedores'], summary: 'Obtener proveedor', security: bearer, parameters: pathId(), responses: ok() },
            put: { tags: ['Proveedores'], summary: 'Actualizar proveedor', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() },
            delete: { tags: ['Proveedores'], summary: 'Desactivar proveedor', security: bearer, parameters: pathId(), responses: ok() }
        },

        '/compras': {
            get: { tags: ['Compras'], summary: 'Listar/buscar compras', security: bearer, responses: ok() },
            post: { tags: ['Compras'], summary: 'Registrar compra, incrementar stock/Kardex y generar egreso de caja si aplica', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/compras/{id}': {
            get: { tags: ['Compras'], summary: 'Obtener compra', security: bearer, parameters: pathId(), responses: ok() }
        },

        '/caja/actual': {
            get: { tags: ['Caja'], summary: 'Obtener caja actual', security: bearer, responses: ok() }
        },
        '/caja/abrir': {
            post: { tags: ['Caja'], summary: 'Abrir caja', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/caja/movimientos': {
            get: { tags: ['Caja'], summary: 'Listar movimientos de caja', security: bearer, responses: ok() },
            post: { tags: ['Caja'], summary: 'Registrar ingreso/egreso manual', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/caja/cerrar': {
            post: { tags: ['Caja'], summary: 'Cerrar caja', security: bearer, responses: ok() }
        },

        '/usuarios/roles': {
            get: { tags: ['Usuarios y Roles'], summary: 'Listar roles activos', security: bearer, responses: ok() }
        },
        '/usuarios': {
            get: { tags: ['Usuarios y Roles'], summary: 'Listar/buscar usuarios', security: bearer, responses: ok() },
            post: { tags: ['Usuarios y Roles'], summary: 'Registrar usuario', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/UsuarioRequest' }), responses: ok() }
        },
        '/usuarios/{id}': {
            get: { tags: ['Usuarios y Roles'], summary: 'Obtener usuario', security: bearer, parameters: pathId(), responses: ok() },
            put: { tags: ['Usuarios y Roles'], summary: 'Actualizar usuario/rol', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/usuarios/{id}/estado': {
            patch: { tags: ['Usuarios y Roles'], summary: 'Activar/desactivar usuario', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/usuarios/{id}/password': {
            patch: { tags: ['Usuarios y Roles'], summary: 'Restablecer contraseña', security: bearer, parameters: pathId(), requestBody: jsonBody({ type: 'object', required: ['password'], properties: { password: { type: 'string', minLength: 8, format: 'password' } } }), responses: ok() }
        },

        '/reportes/resumen': {
            get: { tags: ['Reportes'], summary: 'Resumen consolidado por periodo', security: bearer, parameters: [{ name: 'desde', in: 'query', schema: { type: 'string', format: 'date' } }, { name: 'hasta', in: 'query', schema: { type: 'string', format: 'date' } }], responses: ok() }
        },
        '/reportes/exportar/excel': {
            get: { tags: ['Reportes'], summary: 'Exportar reporte compatible con Excel', security: bearer, responses: { 200: { description: 'Archivo descargable' }, 401: { description: 'No autenticado' }, 403: { description: 'Sin permisos' } } }
        },
        '/reportes/exportar/pdf': {
            get: { tags: ['Reportes'], summary: 'Exportar reporte PDF', security: bearer, responses: { 200: { description: 'Archivo PDF descargable' }, 401: { description: 'No autenticado' }, 403: { description: 'Sin permisos' } } }
        },

        '/solicitudes': {
            get: { tags: ['Solicitudes TI'], summary: 'Listar solicitudes; usuario normal ve las propias', security: bearer, responses: ok() },
            post: { tags: ['Solicitudes TI'], summary: 'Registrar solicitud de información, acceso o soporte', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/SolicitudTIRequest' }), responses: ok() }
        },
        '/solicitudes/{id}': {
            get: { tags: ['Solicitudes TI'], summary: 'Obtener solicitud', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/solicitudes/{id}/gestionar': {
            patch: { tags: ['Solicitudes TI'], summary: 'Asignar, atender y resolver solicitud (ADMINISTRADOR)', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },

        '/cambios': {
            get: { tags: ['Control de Cambios'], summary: 'Listar cambios', security: bearer, responses: ok() },
            post: { tags: ['Control de Cambios'], summary: 'Registrar solicitud de cambio', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/CambioRequest' }), responses: ok() }
        },
        '/cambios/{id}': {
            get: { tags: ['Control de Cambios'], summary: 'Obtener cambio e historial', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/cambios/{id}/gestionar': {
            patch: { tags: ['Control de Cambios'], summary: 'Gestionar ciclo de vida del cambio', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },

        '/capacidad/resumen': {
            get: { tags: ['Capacidad y Rendimiento'], summary: 'Obtener métricas actuales de capacidad/rendimiento', security: bearer, responses: ok() }
        },
        '/capacidad/historial': {
            get: { tags: ['Capacidad y Rendimiento'], summary: 'Consultar snapshots históricos', security: bearer, responses: ok() }
        },
        '/capacidad/snapshot': {
            post: { tags: ['Capacidad y Rendimiento'], summary: 'Guardar evidencia de métricas actuales', security: bearer, responses: ok() }
        },

        '/comprobantes/configuracion': {
            get: { tags: ['Comprobantes SUNAT'], summary: 'Consultar modo/configuración SUNAT sin exponer secretos', security: bearer, responses: ok() }
        },
        '/comprobantes/ventas-disponibles': {
            get: { tags: ['Comprobantes SUNAT'], summary: 'Listar ventas disponibles para emitir comprobante', security: bearer, responses: ok() }
        },
        '/comprobantes': {
            get: { tags: ['Comprobantes SUNAT'], summary: 'Listar comprobantes emitidos', security: bearer, responses: ok() }
        },
        '/comprobantes/emitir': {
            post: { tags: ['Comprobantes SUNAT'], summary: 'Emitir boleta o factura y generar XML/PDF', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/comprobantes/{id}/enviar': {
            post: { tags: ['Comprobantes SUNAT'], summary: 'Enviar factura individual a SUNAT (sendBill); las boletas usan Resumen Diario', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/comprobantes/{id}/xml': {
            get: { tags: ['Comprobantes SUNAT'], summary: 'Descargar XML del comprobante', security: bearer, parameters: pathId(), responses: { 200: { description: 'XML descargable' } } }
        },
        '/comprobantes/{id}/pdf': {
            get: { tags: ['Comprobantes SUNAT'], summary: 'Descargar representación PDF', security: bearer, parameters: pathId(), responses: { 200: { description: 'PDF descargable' } } }
        },
        '/comprobantes/{id}': {
            get: { tags: ['Comprobantes SUNAT'], summary: 'Obtener comprobante', security: bearer, parameters: pathId(), responses: ok() }
        },

        '/resumenes-sunat': {
            get: { tags: ['Resumen Diario SUNAT'], summary: 'Listar Resúmenes Diarios', security: bearer, responses: ok() }
        },
        '/resumenes-sunat/pendientes': {
            get: { tags: ['Resumen Diario SUNAT'], summary: 'Listar boletas pendientes por fecha', security: bearer, responses: ok() }
        },
        '/resumenes-sunat/generar': {
            post: { tags: ['Resumen Diario SUNAT'], summary: 'Generar XML UBL 2.0 de Resumen Diario', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/resumenes-sunat/{id}/enviar': {
            post: { tags: ['Resumen Diario SUNAT'], summary: 'Enviar Resumen Diario con sendSummary y obtener ticket', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/resumenes-sunat/{id}/consultar': {
            post: { tags: ['Resumen Diario SUNAT'], summary: 'Consultar ticket con getStatus y registrar CDR', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/resumenes-sunat/{id}/xml': {
            get: { tags: ['Resumen Diario SUNAT'], summary: 'Descargar XML del Resumen Diario', security: bearer, parameters: pathId(), responses: { 200: { description: 'XML descargable' } } }
        },
        '/resumenes-sunat/{id}/cdr': {
            get: { tags: ['Resumen Diario SUNAT'], summary: 'Descargar CDR del Resumen Diario', security: bearer, parameters: pathId(), responses: { 200: { description: 'CDR ZIP descargable' } } }
        },


        '/datos-peru/configuracion': {
            get: { tags: ['Consulta RUC/DNI'], summary: 'Consultar modo de integración sin exponer token', security: bearer, responses: ok() }
        },
        '/datos-peru/dni/{dni}': {
            get: { tags: ['Consulta RUC/DNI'], summary: 'Consultar DNI', security: bearer, parameters: [{ name: 'dni', in: 'path', required: true, schema: { type: 'string', pattern: '^[0-9]{8}$' } }], responses: ok() }
        },
        '/datos-peru/ruc/{ruc}': {
            get: { tags: ['Consulta RUC/DNI'], summary: 'Consultar RUC', security: bearer, parameters: [{ name: 'ruc', in: 'path', required: true, schema: { type: 'string', pattern: '^[0-9]{11}$' } }], responses: ok() }
        },

        '/dashboard/resumen': {
            get: { tags: ['Dashboard'], summary: 'Dashboard operativo y centro de notificaciones', security: bearer, responses: ok() }
        },

        '/rendimiento-tecnicos': {
            get: { tags: ['Servicios Técnicos'], summary: 'Resumen mensual de rendimiento de técnicos', security: bearer, parameters: [{ name: 'periodo', in: 'query', schema: { type: 'string', example: '2026-11' } }], responses: ok() }
        },
        '/rendimiento-tecnicos/{id}': {
            get: { tags: ['Servicios Técnicos'], summary: 'Detalle mensual de servicios de un técnico', security: bearer, parameters: [...pathId(), { name: 'periodo', in: 'query', schema: { type: 'string', example: '2026-11' } }], responses: ok() }
        },

        '/whatsapp/configuracion': {
            get: { tags: ['WhatsApp Business'], summary: 'Consultar configuración de Meta sin exponer secretos', security: bearer, responses: ok() }
        },
        '/whatsapp/historial': {
            get: { tags: ['WhatsApp Business'], summary: 'Consultar historial y estados de mensajes', security: bearer, responses: ok() }
        },
        '/whatsapp/cotizaciones/{id}/enviar': {
            post: { tags: ['WhatsApp Business'], summary: 'Enviar cotización PDF por WhatsApp', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/whatsapp/ventas/{id}/enviar': {
            post: { tags: ['WhatsApp Business'], summary: 'Enviar confirmación de venta por WhatsApp', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/whatsapp/servicios/{id}/enviar': {
            post: { tags: ['WhatsApp Business'], summary: 'Notificar estado del servicio técnico', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/whatsapp/comprobantes/{id}/enviar': {
            post: { tags: ['WhatsApp Business'], summary: 'Enviar comprobante PDF por WhatsApp', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/whatsapp/webhook': {
            get: { tags: ['WhatsApp Business'], summary: 'Verificación de webhook de Meta', security: [], responses: ok() },
            post: { tags: ['WhatsApp Business'], summary: 'Recibir estados y mensajes desde Meta', security: [], responses: ok() }
        },


        '/finanzas/resumen': {
            get: { tags: ['Finanzas'], summary: 'Resumen de cuentas por cobrar, pagar y caja', security: bearer, responses: ok() }
        },
        '/finanzas/cuentas-cobrar': {
            get: { tags: ['Finanzas'], summary: 'Listar cuentas por cobrar', security: bearer, responses: ok() }
        },
        '/finanzas/cuentas-pagar': {
            get: { tags: ['Finanzas'], summary: 'Listar cuentas por pagar a proveedores', security: bearer, responses: ok() }
        },
        '/finanzas/cuentas-cobrar/{id}/pagos': {
            get: { tags: ['Finanzas'], summary: 'Historial de pagos de una venta', security: bearer, parameters: pathId(), responses: ok() },
            post: { tags: ['Finanzas'], summary: 'Registrar abono de una venta a crédito', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/finanzas/cuentas-pagar/{id}/pagos': {
            get: { tags: ['Finanzas'], summary: 'Historial de pagos a proveedor', security: bearer, parameters: pathId(), responses: ok() },
            post: { tags: ['Finanzas'], summary: 'Registrar pago parcial o total a proveedor', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/finanzas/cuentas-cobrar/{id}/vencimiento': {
            patch: { tags: ['Finanzas'], summary: 'Actualizar vencimiento de cuenta por cobrar', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/finanzas/cuentas-pagar/{id}/vencimiento': {
            patch: { tags: ['Finanzas'], summary: 'Actualizar vencimiento de cuenta por pagar', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/finanzas/cuadre/actual': {
            get: { tags: ['Finanzas'], summary: 'Obtener cuadre de la caja abierta por método de pago', security: bearer, responses: ok() }
        },

        '/abastecimiento/ordenes': {
            get: { tags: ['Abastecimiento'], summary: 'Listar órdenes de compra', security: bearer, responses: ok() },
            post: { tags: ['Abastecimiento'], summary: 'Crear orden de compra', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/abastecimiento/ordenes/{id}': {
            get: { tags: ['Abastecimiento'], summary: 'Obtener orden, detalle y recepciones', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/abastecimiento/ordenes/{id}/aprobar': {
            put: { tags: ['Abastecimiento'], summary: 'Aprobar orden de compra', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/abastecimiento/ordenes/{id}/cancelar': {
            put: { tags: ['Abastecimiento'], summary: 'Cancelar orden sin recepciones', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/abastecimiento/ordenes/{id}/recepciones': {
            post: { tags: ['Abastecimiento'], summary: 'Registrar recepción parcial o total y actualizar inventario/Kardex', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/abastecimiento/recepciones/{id}/registrar-compra': {
            post: { tags: ['Abastecimiento'], summary: 'Convertir una recepción en compra contable sin duplicar stock', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/abastecimiento/proveedores/{id}/evaluacion': {
            get: { tags: ['Abastecimiento'], summary: 'Obtener desempeño operativo y evaluación del proveedor', security: bearer, parameters: pathId(), responses: ok() },
            post: { tags: ['Abastecimiento'], summary: 'Registrar evaluación de proveedor', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },

        '/almacen/resumen': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Resumen operativo de almacenes y controles pendientes', security: bearer, responses: ok() }
        },
        '/almacen/almacenes': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Listar almacenes', security: bearer, responses: ok() },
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Crear almacén', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/almacen/existencias': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Consultar existencias por almacén', security: bearer, responses: ok() }
        },
        '/almacen/movimientos': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Trazabilidad de movimientos por almacén, lote y serie', security: bearer, responses: ok() }
        },
        '/almacen/ajustes': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Listar ajustes controlados', security: bearer, responses: ok() },
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Solicitar ajuste de inventario', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/almacen/ajustes/{id}/aprobar': {
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Aprobar y aplicar ajuste con segregación de funciones', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/almacen/transferencias': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Listar transferencias entre almacenes', security: bearer, responses: ok() },
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Solicitar transferencia entre almacenes', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/almacen/transferencias/{id}/aprobar': {
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Aprobar transferencia', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/almacen/transferencias/{id}/aplicar': {
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Aplicar transferencia sin alterar stock consolidado', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/almacen/inventarios': {
            get: { tags: ['Almacén e Inventario Físico'], summary: 'Listar inventarios físicos', security: bearer, responses: ok() },
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Iniciar inventario físico con snapshot de stock', security: bearer, requestBody: objectBody, responses: ok() }
        },
        '/almacen/inventarios/{id}/conteo': {
            put: { tags: ['Almacén e Inventario Físico'], summary: 'Guardar conteo físico', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/almacen/inventarios/{id}/cerrar': {
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Cerrar conteo y dejarlo pendiente de aprobación', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/almacen/inventarios/{id}/aprobar': {
            post: { tags: ['Almacén e Inventario Físico'], summary: 'Aprobar diferencias y regularizar existencias', security: bearer, parameters: pathId(), responses: ok() }
        },


        '/gre-sunat/configuracion': {
            get: { tags: ['GRE SUNAT'], summary: 'Consultar configuración segura de la nueva GRE SUNAT REST/OAuth 2.0', security: bearer, responses: ok() }
        },
        '/gre-sunat/catalogos': {
            get: { tags: ['GRE SUNAT'], summary: 'Consultar motivos y modalidades soportadas por el módulo GRE', security: bearer, responses: ok() }
        },
        '/gre-sunat': {
            get: { tags: ['GRE SUNAT'], summary: 'Listar Guías de Remisión Electrónicas', security: bearer, responses: ok() }
        },
        '/gre-sunat/desde-venta/{id}': {
            post: { tags: ['GRE SUNAT'], summary: 'Generar GRE Remitente desde una venta de bienes', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/gre-sunat/desde-transferencia/{id}': {
            post: { tags: ['GRE SUNAT'], summary: 'Generar GRE Remitente para traslado entre establecimientos', security: bearer, parameters: pathId(), requestBody: objectBody, responses: ok() }
        },
        '/gre-sunat/{id}/enviar': {
            post: { tags: ['GRE SUNAT'], summary: 'Firmar, comprimir y transmitir GRE a SUNAT mediante REST/OAuth 2.0', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/gre-sunat/{id}/consultar': {
            get: { tags: ['GRE SUNAT'], summary: 'Consultar ticket SUNAT y actualizar CDR/estado de la GRE', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/gre-sunat/{id}/xml': {
            get: { tags: ['GRE SUNAT'], summary: 'Descargar XML de la GRE', security: bearer, parameters: pathId(), responses: ok() }
        },
        '/gre-sunat/{id}/cdr': {
            get: { tags: ['GRE SUNAT'], summary: 'Descargar CDR ZIP de SUNAT', security: bearer, parameters: pathId(), responses: ok() }
        },

        '/auditoria': {
            get: {
                tags: ['Auditoría'],
                summary: 'Consultar bitácora de acciones del sistema',
                security: bearer,
                parameters: [
                    { name: 'desde', in: 'query', schema: { type: 'string', format: 'date' } },
                    { name: 'hasta', in: 'query', schema: { type: 'string', format: 'date' } },
                    { name: 'modulo', in: 'query', schema: { type: 'string' } },
                    { name: 'accion', in: 'query', schema: { type: 'string' } },
                    { name: 'usuario', in: 'query', schema: { type: 'string' } },
                    { name: 'estado', in: 'query', schema: { type: 'string' } }
                ],
                responses: ok()
            }
        }
    }
};

module.exports = spec;

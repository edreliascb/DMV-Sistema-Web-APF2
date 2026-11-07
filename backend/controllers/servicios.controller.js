const {
    ejecutarConsulta
} = require('../config/db');

const {
    asegurarEsquemaVentasServicios
} = require('../services/ventas-servicios.service');


/* =========================================================
   LISTAR SERVICIOS
   ========================================================= */

async function listarServicios(req, res) {

    try {

        await asegurarEsquemaVentasServicios();

        const buscar =
            String(
                req.query.buscar || ''
            ).trim();

        const texto =
            `%${buscar}%`;

        const esTecnico =
            String(
                req.usuario?.rol || ''
            )
                .trim()
                .toUpperCase() ===
            'TECNICO';

        const parametros = [
            texto,
            texto,
            texto,
            texto,
            texto
        ];

        let filtroTecnico =
            '';

        if (esTecnico) {

            filtroTecnico =
                `
                AND s.id_tecnico = ?
                `;

            parametros.push(
                Number(
                    req.usuario.id_usuario
                )
            );

        }

        const servicios =
            await ejecutarConsulta(
                `
                SELECT
                    s.id_servicio,
                    s.id_cliente,

                    c.numero_documento,
                    c.nombres_razon_social
                    AS cliente,

                    s.id_tecnico,

                    CASE
                        WHEN s.id_tecnico IS NULL
                            THEN 'SIN ASIGNAR'

                        ELSE CONCAT(
                            u.nombres,
                            ' ',
                            u.apellidos
                        )
                    END
                    AS tecnico,

                    s.descripcion,
                    s.fecha_registro,
                    s.fecha_atencion,
                    s.estado,
                    s.observaciones,

                    v.id_venta,
                    v.total AS venta_total,
                    v.metodo_pago AS venta_metodo_pago,
                    CASE
                        WHEN v.id_venta IS NOT NULL THEN 'COBRADO'
                        WHEN UPPER(LTRIM(RTRIM(s.estado))) = 'FINALIZADO' THEN 'PENDIENTE COBRO'
                        ELSE 'NO COBRABLE'
                    END AS estado_cobro

                FROM Servicios s

                INNER JOIN Clientes c
                    ON c.id_cliente =
                    s.id_cliente

                LEFT JOIN Usuarios u
                    ON u.id_usuario =
                    s.id_tecnico

                LEFT JOIN Ventas v
                    ON v.id_servicio =
                    s.id_servicio

                WHERE
                    (
                        CAST(
                            s.id_servicio
                            AS VARCHAR(20)
                        ) LIKE ?

                        OR c.numero_documento LIKE ?

                        OR c.nombres_razon_social LIKE ?

                        OR s.descripcion LIKE ?

                        OR s.estado LIKE ?
                    )

                    ${filtroTecnico}

                ORDER BY
                    s.id_servicio DESC
                `,
                parametros
            );

        return res.status(200).json({

            success: true,

            cantidad:
                servicios.length,

            servicios

        });

    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR LISTANDO SERVICIOS'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );

        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener los servicios'

        });

    }

}


/* =========================================================
   OBTENER SERVICIO
   ========================================================= */

async function obtenerServicio(req, res) {

    try {

        await asegurarEsquemaVentasServicios();

        const id =
            Number(
                req.params.id
            );

        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de servicio inválido'

            });

        }

        const esTecnico =
            String(
                req.usuario?.rol || ''
            )
                .trim()
                .toUpperCase() ===
            'TECNICO';

        const parametros = [
            id
        ];

        let filtroTecnico =
            '';

        if (esTecnico) {

            filtroTecnico =
                `
                AND s.id_tecnico = ?
                `;

            parametros.push(
                Number(
                    req.usuario.id_usuario
                )
            );

        }

        const servicios =
            await ejecutarConsulta(
                `
                SELECT
                    s.id_servicio,
                    s.id_cliente,

                    c.tipo_documento,
                    c.numero_documento,
                    c.nombres_razon_social
                    AS cliente,

                    c.direccion,
                    c.telefono,
                    c.correo,

                    s.id_tecnico,

                    CASE
                        WHEN s.id_tecnico IS NULL
                            THEN 'SIN ASIGNAR'

                        ELSE CONCAT(
                            u.nombres,
                            ' ',
                            u.apellidos
                        )
                    END
                    AS tecnico,

                    s.descripcion,
                    s.fecha_registro,
                    s.fecha_atencion,
                    s.estado,
                    s.observaciones,

                    v.id_venta,
                    v.total AS venta_total,
                    v.metodo_pago AS venta_metodo_pago,
                    CASE
                        WHEN v.id_venta IS NOT NULL THEN 'COBRADO'
                        WHEN UPPER(LTRIM(RTRIM(s.estado))) = 'FINALIZADO' THEN 'PENDIENTE COBRO'
                        ELSE 'NO COBRABLE'
                    END AS estado_cobro

                FROM Servicios s

                INNER JOIN Clientes c
                    ON c.id_cliente =
                    s.id_cliente

                LEFT JOIN Usuarios u
                    ON u.id_usuario =
                    s.id_tecnico

                LEFT JOIN Ventas v
                    ON v.id_servicio =
                    s.id_servicio

                WHERE
                    s.id_servicio = ?

                    ${filtroTecnico}
                `,
                parametros
            );

        if (
            servicios.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    esTecnico
                        ? 'Servicio no asignado al técnico autenticado'
                        : 'Servicio no encontrado'

            });

        }

        return res.status(200).json({

            success: true,

            servicio:
                servicios[0]

        });

    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR OBTENIENDO SERVICIO'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );

        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener el servicio'

        });

    }

}


/* =========================================================
   LISTAR TÉCNICOS
   ========================================================= */

async function listarTecnicos(req, res) {

    try {

        const tecnicos =
            await ejecutarConsulta(
                `
                SELECT
                    u.id_usuario,
                    u.nombres,
                    u.apellidos,
                    u.correo,
                    u.usuario

                FROM Usuarios u

                INNER JOIN Roles r
                    ON r.id_rol =
                    u.id_rol

                WHERE
                    r.nombre_rol =
                    'TECNICO'

                    AND u.estado = 1

                ORDER BY
                    u.nombres ASC
                `
            );


        return res.status(200).json({

            success: true,

            cantidad:
                tecnicos.length,

            tecnicos

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener los técnicos'

        });

    }

}


/* =========================================================
   REGISTRAR SERVICIO
   ========================================================= */

async function registrarServicio(req, res) {

    try {

        const {
            id_cliente,
            descripcion,
            observaciones
        } = req.body;


        const idCliente =
            Number(id_cliente);


        if (
            !Number.isInteger(idCliente) ||
            idCliente <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Cliente inválido'

            });

        }


        if (
            !descripcion ||
            !String(descripcion).trim()
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'La descripción del servicio es obligatoria'

            });

        }


        const cliente =
            await ejecutarConsulta(
                `
                SELECT
                    id_cliente,
                    estado

                FROM Clientes

                WHERE
                    id_cliente = ?
                `,
                [
                    idCliente
                ]
            );


        if (
            cliente.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cliente no encontrado'

            });

        }


        if (
            !cliente[0].estado
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El cliente está desactivado'

            });

        }


        const resultado =
            await ejecutarConsulta(
                `
                INSERT INTO Servicios
                (
                    id_cliente,
                    id_tecnico,
                    descripcion,
                    fecha_registro,
                    fecha_atencion,
                    estado,
                    observaciones
                )

                OUTPUT
                    INSERTED.id_servicio

                VALUES
                (
                    ?,
                    NULL,
                    ?,
                    GETDATE(),
                    NULL,
                    'PENDIENTE',
                    ?
                )
                `,
                [
                    idCliente,
                    String(
                        descripcion
                    ).trim(),

                    observaciones
                        ? String(
                            observaciones
                        ).trim()
                        : null
                ]
            );


        return res.status(201).json({

            success: true,

            mensaje:
                'Servicio registrado correctamente',

            id_servicio:
                resultado[0].id_servicio,

            estado:
                'PENDIENTE'

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR REGISTRANDO SERVICIO'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al registrar el servicio',

            detalle:
                error.message
        });

    }

}


/* =========================================================
   ASIGNAR TÉCNICO
   ========================================================= */

async function asignarTecnico(req, res) {

    try {

        const idServicio =
            Number(
                req.params.id
            );

        const idTecnico =
            Number(
                req.body.id_tecnico
            );

        if (
            !Number.isInteger(idServicio) ||
            idServicio <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de servicio inválido'

            });

        }

        if (
            !Number.isInteger(idTecnico) ||
            idTecnico <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de técnico inválido'

            });

        }

        const servicio =
            await ejecutarConsulta(
                `
                SELECT
                    id_servicio,
                    id_tecnico,
                    estado

                FROM Servicios

                WHERE
                    id_servicio = ?
                `,
                [
                    idServicio
                ]
            );

        if (
            servicio.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Servicio no encontrado'

            });

        }

        const estadoActual =
            String(
                servicio[0].estado || ''
            )
                .trim()
                .toUpperCase();

        if (
            ![
                'PENDIENTE',
                'ASIGNADO'
            ].includes(
                estadoActual
            )
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'Solo se puede asignar o reasignar un técnico cuando el servicio está PENDIENTE o ASIGNADO'

            });

        }

        const tecnico =
            await ejecutarConsulta(
                `
                SELECT
                    u.id_usuario

                FROM Usuarios u

                INNER JOIN Roles r
                    ON r.id_rol =
                    u.id_rol

                WHERE
                    u.id_usuario = ?

                    AND u.estado = 1

                    AND r.nombre_rol =
                    'TECNICO'
                `,
                [
                    idTecnico
                ]
            );

        if (
            tecnico.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'El usuario seleccionado no es un técnico activo'

            });

        }

        await ejecutarConsulta(
            `
            UPDATE Servicios

            SET
                id_tecnico = ?,
                estado = 'ASIGNADO'

            WHERE
                id_servicio = ?
            `,
            [
                idTecnico,
                idServicio
            ]
        );

        return res.status(200).json({

            success: true,

            mensaje:
                'Técnico asignado correctamente',

            id_servicio:
                idServicio,

            id_tecnico:
                idTecnico,

            estado:
                'ASIGNADO'

        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({

            success: false,

            mensaje:
                'Error al asignar el técnico'

        });

    }

}


/* =========================================================
   ACTUALIZAR ESTADO
   ========================================================= */

async function actualizarEstadoServicio(
    req,
    res
) {

    try {

        const idServicio =
            Number(
                req.params.id
            );

        const estado =
            String(
                req.body.estado || ''
            )
                .trim()
                .toUpperCase();

        const observaciones =
            req.body.observaciones
                ? String(
                    req.body.observaciones
                ).trim()
                : null;

        const rolActual =
            String(
                req.usuario?.rol || ''
            )
                .trim()
                .toUpperCase();

        const idUsuarioActual =
            Number(
                req.usuario?.id_usuario
            );

        if (
            !Number.isInteger(idServicio) ||
            idServicio <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de servicio inválido'

            });

        }

        const estadosPermitidos = [
            'EN PROCESO',
            'FINALIZADO',
            'CANCELADO'
        ];

        if (
            !estadosPermitidos.includes(
                estado
            )
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Estado de servicio inválido'

            });

        }

        const servicios =
            await ejecutarConsulta(
                `
                SELECT
                    id_servicio,
                    id_tecnico,
                    estado

                FROM Servicios

                WHERE
                    id_servicio = ?
                `,
                [
                    idServicio
                ]
            );

        if (
            servicios.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Servicio no encontrado'

            });

        }

        const servicio =
            servicios[0];

        const estadoActual =
            String(
                servicio.estado || ''
            )
                .trim()
                .toUpperCase();

        if (
            rolActual ===
            'TECNICO'
        ) {

            if (
                Number(
                    servicio.id_tecnico
                ) !==
                idUsuarioActual
            ) {

                return res.status(403).json({

                    success: false,

                    mensaje:
                        'No tiene permisos para modificar un servicio asignado a otro técnico'

                });

            }

            if (
                estado ===
                'CANCELADO'
            ) {

                return res.status(403).json({

                    success: false,

                    mensaje:
                        'El técnico no puede cancelar servicios'

                });

            }

        }

        if (
            [
                'FINALIZADO',
                'CANCELADO'
            ].includes(
                estadoActual
            )
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'El servicio ya se encuentra cerrado y no puede cambiar de estado'

            });

        }

        const transicionValida =
            (
                estadoActual ===
                'ASIGNADO' &&
                estado ===
                'EN PROCESO'
            ) ||
            (
                estadoActual ===
                'EN PROCESO' &&
                estado ===
                'FINALIZADO'
            ) ||
            (
                rolActual ===
                'ADMINISTRADOR' &&
                [
                    'PENDIENTE',
                    'ASIGNADO',
                    'EN PROCESO'
                ].includes(
                    estadoActual
                ) &&
                estado ===
                'CANCELADO'
            );

        if (
            !transicionValida
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    `Transición no permitida: ${estadoActual} → ${estado}`

            });

        }

        if (
            [
                'EN PROCESO',
                'FINALIZADO'
            ].includes(
                estado
            ) &&
            !servicio.id_tecnico
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Debe existir un técnico asignado para continuar con el servicio'

            });

        }

        if (
            estado ===
            'FINALIZADO'
        ) {

            await ejecutarConsulta(
                `
                UPDATE Servicios

                SET
                    estado = ?,
                    observaciones = ?,
                    fecha_atencion =
                    GETDATE()

                WHERE
                    id_servicio = ?
                `,
                [
                    estado,
                    observaciones,
                    idServicio
                ]
            );

        } else {

            await ejecutarConsulta(
                `
                UPDATE Servicios

                SET
                    estado = ?,
                    observaciones = ?

                WHERE
                    id_servicio = ?
                `,
                [
                    estado,
                    observaciones,
                    idServicio
                ]
            );

        }

        return res.status(200).json({

            success: true,

            mensaje:
                'Estado del servicio actualizado correctamente',

            id_servicio:
                idServicio,

            estado_anterior:
                estadoActual,

            estado

        });

    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR ACTUALIZANDO SERVICIO'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );

        return res.status(500).json({

            success: false,

            mensaje:
                'Error al actualizar el servicio'

        });

    }

}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {

    listarServicios,
    obtenerServicio,
    listarTecnicos,
    registrarServicio,
    asignarTecnico,
    actualizarEstadoServicio

};
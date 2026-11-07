const {
    ejecutarConsulta
} = require('../config/db');


const TIPOS = [
    'INFORMACION',
    'ACCESO',
    'SOPORTE'
];

const PRIORIDADES = [
    'BAJA',
    'MEDIA',
    'ALTA',
    'CRITICA'
];

const ESTADOS = [
    'REGISTRADA',
    'EN ANALISIS',
    'EN ATENCION',
    'RESUELTA',
    'CERRADA',
    'RECHAZADA'
];

const TRANSICIONES = {
    REGISTRADA: [
        'REGISTRADA',
        'EN ANALISIS',
        'RECHAZADA'
    ],
    'EN ANALISIS': [
        'EN ANALISIS',
        'EN ATENCION',
        'RECHAZADA'
    ],
    'EN ATENCION': [
        'EN ATENCION',
        'RESUELTA'
    ],
    RESUELTA: [
        'RESUELTA',
        'EN ATENCION',
        'CERRADA'
    ],
    CERRADA: [
        'CERRADA'
    ],
    RECHAZADA: [
        'RECHAZADA'
    ]
};


function idValido(valor) {

    const id = Number(valor);

    return Number.isInteger(id) && id > 0
        ? id
        : null;

}


function textoNormalizado(valor) {

    return String(valor || '')
        .trim()
        .toUpperCase();

}


function slaPorPrioridad(prioridad) {

    const mapa = {
        BAJA: 48,
        MEDIA: 24,
        ALTA: 8,
        CRITICA: 4
    };

    return mapa[prioridad] || 24;

}


/* =========================================================
   ASEGURAR TABLA DEL APF3
   ========================================================= */

let inicializacionTabla = null;

function asegurarTabla() {

    if (!inicializacionTabla) {

        inicializacionTabla = ejecutarConsulta(
            `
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

                CREATE INDEX IX_SolicitudesTI_Fecha
                    ON SolicitudesTI(fecha_registro);

            END
            `
        ).catch(
            error => {
                inicializacionTabla = null;
                throw error;
            }
        );

    }

    return inicializacionTabla;

}


/* =========================================================
   LISTAR SOLICITUDES
   ========================================================= */

async function listarSolicitudes(req, res) {

    try {

        await asegurarTabla();

        const rol =
            textoNormalizado(req.usuario?.rol);

        const usuarioId =
            idValido(req.usuario?.id_usuario);

        const buscar =
            String(req.query.buscar || '').trim();

        const tipo =
            textoNormalizado(req.query.tipo);

        const estado =
            textoNormalizado(req.query.estado);

        const condiciones = [
            `
            (
                CAST(s.id_solicitud AS VARCHAR(20)) LIKE ?
                OR s.asunto LIKE ?
                OR s.descripcion LIKE ?
                OR sol.nombres LIKE ?
                OR sol.apellidos LIKE ?
                OR ISNULL(resp.nombres, '') LIKE ?
                OR ISNULL(resp.apellidos, '') LIKE ?
            )
            `
        ];

        const texto = `%${buscar}%`;

        const parametros = [
            texto,
            texto,
            texto,
            texto,
            texto,
            texto,
            texto
        ];

        if (
            tipo &&
            TIPOS.includes(tipo)
        ) {
            condiciones.push('s.tipo = ?');
            parametros.push(tipo);
        }

        if (
            estado &&
            ESTADOS.includes(estado)
        ) {
            condiciones.push('s.estado = ?');
            parametros.push(estado);
        }

        if (
            rol !== 'ADMINISTRADOR'
        ) {
            condiciones.push('s.id_solicitante = ?');
            parametros.push(usuarioId);
        }

        const solicitudes =
            await ejecutarConsulta(
                `
                SELECT
                    s.id_solicitud,
                    CONCAT(
                        'SOL-',
                        RIGHT(
                            '00000' + CAST(s.id_solicitud AS VARCHAR(10)),
                            5
                        )
                    ) AS codigo,
                    s.id_solicitante,
                    s.id_responsable,
                    s.tipo,
                    s.asunto,
                    s.descripcion,
                    s.prioridad,
                    s.sla_horas,
                    s.estado,
                    s.solucion,
                    s.fecha_registro,
                    s.fecha_atencion,
                    s.fecha_resolucion,
                    s.fecha_cierre,
                    s.fecha_actualizacion,
                    CONCAT(sol.nombres, ' ', sol.apellidos) AS solicitante,
                    sol.usuario AS usuario_solicitante,
                    CASE
                        WHEN resp.id_usuario IS NULL THEN NULL
                        ELSE CONCAT(resp.nombres, ' ', resp.apellidos)
                    END AS responsable,
                    resp.usuario AS usuario_responsable
                FROM SolicitudesTI s
                INNER JOIN Usuarios sol
                    ON sol.id_usuario = s.id_solicitante
                LEFT JOIN Usuarios resp
                    ON resp.id_usuario = s.id_responsable
                WHERE ${condiciones.join(' AND ')}
                ORDER BY
                    CASE s.prioridad
                        WHEN 'CRITICA' THEN 1
                        WHEN 'ALTA' THEN 2
                        WHEN 'MEDIA' THEN 3
                        ELSE 4
                    END,
                    s.id_solicitud DESC
                `,
                parametros
            );

        return res.status(200).json({
            success: true,
            cantidad: solicitudes.length,
            solicitudes
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener las solicitudes de TI'
        });

    }

}


/* =========================================================
   OBTENER SOLICITUD
   ========================================================= */

async function obtenerSolicitud(req, res) {

    try {

        await asegurarTabla();

        const id = idValido(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de solicitud inválido'
            });
        }

        const rol =
            textoNormalizado(req.usuario?.rol);

        const usuarioId =
            idValido(req.usuario?.id_usuario);

        const parametros = [id];
        let acceso = '';

        if (rol !== 'ADMINISTRADOR') {
            acceso = 'AND s.id_solicitante = ?';
            parametros.push(usuarioId);
        }

        const resultado =
            await ejecutarConsulta(
                `
                SELECT
                    s.*,
                    CONCAT(
                        'SOL-',
                        RIGHT(
                            '00000' + CAST(s.id_solicitud AS VARCHAR(10)),
                            5
                        )
                    ) AS codigo,
                    CONCAT(sol.nombres, ' ', sol.apellidos) AS solicitante,
                    sol.usuario AS usuario_solicitante,
                    CASE
                        WHEN resp.id_usuario IS NULL THEN NULL
                        ELSE CONCAT(resp.nombres, ' ', resp.apellidos)
                    END AS responsable,
                    resp.usuario AS usuario_responsable
                FROM SolicitudesTI s
                INNER JOIN Usuarios sol
                    ON sol.id_usuario = s.id_solicitante
                LEFT JOIN Usuarios resp
                    ON resp.id_usuario = s.id_responsable
                WHERE s.id_solicitud = ?
                ${acceso}
                `,
                parametros
            );

        if (resultado.length === 0) {
            return res.status(404).json({
                success: false,
                mensaje: 'Solicitud no encontrada o sin acceso'
            });
        }

        return res.status(200).json({
            success: true,
            solicitud: resultado[0]
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener la solicitud'
        });

    }

}


/* =========================================================
   REGISTRAR SOLICITUD
   ========================================================= */

async function registrarSolicitud(req, res) {

    try {

        await asegurarTabla();

        const usuarioId =
            idValido(req.usuario?.id_usuario);

        const {
            tipo,
            asunto,
            descripcion,
            prioridad
        } = req.body || {};

        const tipoNormalizado =
            textoNormalizado(tipo);

        const prioridadNormalizada =
            textoNormalizado(prioridad || 'MEDIA');

        const titulo =
            String(asunto || '').trim();

        const detalle =
            String(descripcion || '').trim();

        if (
            !usuarioId ||
            !TIPOS.includes(tipoNormalizado) ||
            !PRIORIDADES.includes(prioridadNormalizada) ||
            !titulo ||
            !detalle
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Tipo, asunto, descripción y prioridad son obligatorios'
            });
        }

        if (
            titulo.length > 180 ||
            detalle.length > 1200
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'La solicitud supera la longitud permitida'
            });
        }

        const slaHoras =
            slaPorPrioridad(prioridadNormalizada);

        await ejecutarConsulta(
            `
            INSERT INTO SolicitudesTI
            (
                id_solicitante,
                tipo,
                asunto,
                descripcion,
                prioridad,
                sla_horas,
                estado
            )
            VALUES (?, ?, ?, ?, ?, ?, 'REGISTRADA')
            `,
            [
                usuarioId,
                tipoNormalizado,
                titulo,
                detalle,
                prioridadNormalizada,
                slaHoras
            ]
        );

        const creado =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_solicitud,
                    CONCAT(
                        'SOL-',
                        RIGHT(
                            '00000' + CAST(id_solicitud AS VARCHAR(10)),
                            5
                        )
                    ) AS codigo
                FROM SolicitudesTI
                WHERE id_solicitante = ?
                ORDER BY id_solicitud DESC
                `,
                [usuarioId]
            );

        return res.status(201).json({
            success: true,
            mensaje: 'Solicitud registrada correctamente',
            solicitud: creado[0] || null
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al registrar la solicitud'
        });

    }

}


/* =========================================================
   GESTIONAR SOLICITUD - ADMINISTRADOR
   ========================================================= */

async function gestionarSolicitud(req, res) {

    try {

        await asegurarTabla();

        const id = idValido(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de solicitud inválido'
            });
        }

        const {
            estado,
            id_responsable,
            solucion
        } = req.body || {};

        const nuevoEstado =
            textoNormalizado(estado);

        if (!ESTADOS.includes(nuevoEstado)) {
            return res.status(400).json({
                success: false,
                mensaje: 'Estado de solicitud inválido'
            });
        }

        const actual =
            await ejecutarConsulta(
                `
                SELECT
                    id_solicitud,
                    estado
                FROM SolicitudesTI
                WHERE id_solicitud = ?
                `,
                [id]
            );

        if (actual.length === 0) {
            return res.status(404).json({
                success: false,
                mensaje: 'Solicitud no encontrada'
            });
        }

        const estadoActual =
            textoNormalizado(actual[0].estado);

        if (
            !TRANSICIONES[estadoActual] ||
            !TRANSICIONES[estadoActual].includes(nuevoEstado)
        ) {
            return res.status(409).json({
                success: false,
                mensaje: `No se permite cambiar de ${estadoActual} a ${nuevoEstado}`
            });
        }

        let responsableId = null;

        if (
            id_responsable !== null &&
            id_responsable !== undefined &&
            String(id_responsable).trim() !== ''
        ) {

            responsableId = idValido(id_responsable);

            if (!responsableId) {
                return res.status(400).json({
                    success: false,
                    mensaje: 'Responsable inválido'
                });
            }

            const responsable =
                await ejecutarConsulta(
                    `
                    SELECT id_usuario
                    FROM Usuarios
                    WHERE id_usuario = ?
                      AND estado = 1
                    `,
                    [responsableId]
                );

            if (responsable.length === 0) {
                return res.status(400).json({
                    success: false,
                    mensaje: 'El responsable no existe o está inactivo'
                });
            }

        }

        const textoSolucion =
            String(solucion || '').trim();

        if (
            ['RESUELTA', 'CERRADA'].includes(nuevoEstado) &&
            !textoSolucion
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Debe registrar la solución antes de resolver o cerrar la solicitud'
            });
        }

        if (textoSolucion.length > 1500) {
            return res.status(400).json({
                success: false,
                mensaje: 'La solución supera la longitud permitida'
            });
        }

        await ejecutarConsulta(
            `
            UPDATE SolicitudesTI
            SET
                id_responsable = ?,
                estado = ?,
                solucion = ?,
                fecha_atencion = CASE
                    WHEN ? IN ('EN ANALISIS', 'EN ATENCION')
                         AND fecha_atencion IS NULL
                        THEN GETDATE()
                    ELSE fecha_atencion
                END,
                fecha_resolucion = CASE
                    WHEN ? = 'RESUELTA'
                         AND fecha_resolucion IS NULL
                        THEN GETDATE()
                    ELSE fecha_resolucion
                END,
                fecha_cierre = CASE
                    WHEN ? = 'CERRADA'
                         AND fecha_cierre IS NULL
                        THEN GETDATE()
                    ELSE fecha_cierre
                END,
                fecha_actualizacion = GETDATE()
            WHERE id_solicitud = ?
            `,
            [
                responsableId,
                nuevoEstado,
                textoSolucion || null,
                nuevoEstado,
                nuevoEstado,
                nuevoEstado,
                id
            ]
        );

        return res.status(200).json({
            success: true,
            mensaje: 'Solicitud actualizada correctamente'
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al actualizar la solicitud'
        });

    }

}


module.exports = {
    listarSolicitudes,
    obtenerSolicitud,
    registrarSolicitud,
    gestionarSolicitud
};

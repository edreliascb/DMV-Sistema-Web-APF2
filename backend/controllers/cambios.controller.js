const {
    ejecutarConsulta
} = require('../config/db');


const CATEGORIAS = [
    'APLICACION',
    'INFRAESTRUCTURA',
    'DOCUMENTACION',
    'CALENDARIO'
];

const TIPOS = [
    'ESTANDAR',
    'NORMAL',
    'EMERGENCIA'
];

const NIVELES = [
    'BAJO',
    'MEDIO',
    'ALTO',
    'CRITICO'
];

const ESTADOS = [
    'SOLICITADO',
    'EN EVALUACION',
    'APROBADO',
    'EN IMPLEMENTACION',
    'VALIDADO',
    'CERRADO',
    'RECHAZADO'
];

const TRANSICIONES = {
    SOLICITADO: [
        'SOLICITADO',
        'EN EVALUACION',
        'RECHAZADO'
    ],
    'EN EVALUACION': [
        'EN EVALUACION',
        'APROBADO',
        'RECHAZADO'
    ],
    APROBADO: [
        'APROBADO',
        'EN IMPLEMENTACION',
        'RECHAZADO'
    ],
    'EN IMPLEMENTACION': [
        'EN IMPLEMENTACION',
        'VALIDADO'
    ],
    VALIDADO: [
        'VALIDADO',
        'EN IMPLEMENTACION',
        'CERRADO'
    ],
    CERRADO: [
        'CERRADO'
    ],
    RECHAZADO: [
        'RECHAZADO'
    ]
};


function idValido(valor) {

    const id = Number(valor);

    return Number.isInteger(id) && id > 0
        ? id
        : null;

}


function normalizar(valor) {

    return String(valor || '')
        .trim()
        .toUpperCase();

}


function texto(valor, maximo) {

    return String(valor || '')
        .trim()
        .slice(0, maximo);

}


let inicializacionTabla = null;

function asegurarTablas() {

    if (!inicializacionTabla) {

        inicializacionTabla = ejecutarConsulta(
            `
            IF OBJECT_ID(N'dbo.CambiosTI', N'U') IS NULL
            BEGIN
                CREATE TABLE CambiosTI (
                    id_cambio INT IDENTITY(1,1) PRIMARY KEY,
                    id_solicitante INT NOT NULL,
                    id_responsable INT NULL,
                    id_aprobador INT NULL,
                    titulo VARCHAR(180) NOT NULL,
                    descripcion VARCHAR(1800) NOT NULL,
                    categoria VARCHAR(30) NOT NULL,
                    tipo_cambio VARCHAR(20) NOT NULL,
                    impacto VARCHAR(15) NOT NULL,
                    riesgo VARCHAR(15) NOT NULL,
                    justificacion VARCHAR(1800) NOT NULL,
                    componentes VARCHAR(1200) NULL,
                    plan_pruebas VARCHAR(1800) NOT NULL,
                    plan_reversion VARCHAR(1800) NOT NULL,
                    plan_contingencia VARCHAR(1800) NOT NULL,
                    estado VARCHAR(30) NOT NULL DEFAULT 'SOLICITADO',
                    resultado VARCHAR(1800) NULL,
                    fecha_registro DATETIME NOT NULL DEFAULT GETDATE(),
                    fecha_aprobacion DATETIME NULL,
                    fecha_implementacion DATETIME NULL,
                    fecha_validacion DATETIME NULL,
                    fecha_cierre DATETIME NULL,
                    fecha_actualizacion DATETIME NOT NULL DEFAULT GETDATE(),

                    CONSTRAINT FK_CambiosTI_Solicitante
                        FOREIGN KEY (id_solicitante)
                        REFERENCES Usuarios(id_usuario),

                    CONSTRAINT FK_CambiosTI_Responsable
                        FOREIGN KEY (id_responsable)
                        REFERENCES Usuarios(id_usuario),

                    CONSTRAINT FK_CambiosTI_Aprobador
                        FOREIGN KEY (id_aprobador)
                        REFERENCES Usuarios(id_usuario),

                    CONSTRAINT CK_CambiosTI_Categoria
                        CHECK (categoria IN ('APLICACION', 'INFRAESTRUCTURA', 'DOCUMENTACION', 'CALENDARIO')),

                    CONSTRAINT CK_CambiosTI_Tipo
                        CHECK (tipo_cambio IN ('ESTANDAR', 'NORMAL', 'EMERGENCIA')),

                    CONSTRAINT CK_CambiosTI_Impacto
                        CHECK (impacto IN ('BAJO', 'MEDIO', 'ALTO', 'CRITICO')),

                    CONSTRAINT CK_CambiosTI_Riesgo
                        CHECK (riesgo IN ('BAJO', 'MEDIO', 'ALTO', 'CRITICO')),

                    CONSTRAINT CK_CambiosTI_Estado
                        CHECK (estado IN ('SOLICITADO', 'EN EVALUACION', 'APROBADO', 'EN IMPLEMENTACION', 'VALIDADO', 'CERRADO', 'RECHAZADO'))
                );

                CREATE INDEX IX_CambiosTI_Estado
                    ON CambiosTI(estado);

                CREATE INDEX IX_CambiosTI_Fecha
                    ON CambiosTI(fecha_registro);
            END;

            IF OBJECT_ID(N'dbo.HistorialCambiosTI', N'U') IS NULL
            BEGIN
                CREATE TABLE HistorialCambiosTI (
                    id_historial INT IDENTITY(1,1) PRIMARY KEY,
                    id_cambio INT NOT NULL,
                    id_usuario INT NOT NULL,
                    estado_anterior VARCHAR(30) NULL,
                    estado_nuevo VARCHAR(30) NOT NULL,
                    comentario VARCHAR(1500) NULL,
                    fecha DATETIME NOT NULL DEFAULT GETDATE(),

                    CONSTRAINT FK_HistorialCambiosTI_Cambio
                        FOREIGN KEY (id_cambio)
                        REFERENCES CambiosTI(id_cambio),

                    CONSTRAINT FK_HistorialCambiosTI_Usuario
                        FOREIGN KEY (id_usuario)
                        REFERENCES Usuarios(id_usuario)
                );

                CREATE INDEX IX_HistorialCambiosTI_Cambio
                    ON HistorialCambiosTI(id_cambio);
            END;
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


async function listarCambios(req, res) {

    try {

        await asegurarTablas();

        const buscar =
            String(req.query.buscar || '').trim();

        const estado =
            normalizar(req.query.estado);

        const categoria =
            normalizar(req.query.categoria);

        const condiciones = [
            `
            (
                CAST(c.id_cambio AS VARCHAR(20)) LIKE ?
                OR c.titulo LIKE ?
                OR c.descripcion LIKE ?
                OR c.justificacion LIKE ?
                OR ISNULL(c.componentes, '') LIKE ?
            )
            `
        ];

        const patron = `%${buscar}%`;

        const parametros = [
            patron,
            patron,
            patron,
            patron,
            patron
        ];

        if (
            estado &&
            ESTADOS.includes(estado)
        ) {
            condiciones.push('c.estado = ?');
            parametros.push(estado);
        }

        if (
            categoria &&
            CATEGORIAS.includes(categoria)
        ) {
            condiciones.push('c.categoria = ?');
            parametros.push(categoria);
        }

        const cambios =
            await ejecutarConsulta(
                `
                SELECT
                    c.id_cambio,
                    CONCAT(
                        'CHG-',
                        RIGHT(
                            '00000' + CAST(c.id_cambio AS VARCHAR(10)),
                            5
                        )
                    ) AS codigo,
                    c.id_solicitante,
                    c.id_responsable,
                    c.id_aprobador,
                    c.titulo,
                    c.descripcion,
                    c.categoria,
                    c.tipo_cambio,
                    c.impacto,
                    c.riesgo,
                    c.justificacion,
                    c.componentes,
                    c.plan_pruebas,
                    c.plan_reversion,
                    c.plan_contingencia,
                    c.estado,
                    c.resultado,
                    c.fecha_registro,
                    c.fecha_aprobacion,
                    c.fecha_implementacion,
                    c.fecha_validacion,
                    c.fecha_cierre,
                    c.fecha_actualizacion,
                    CONCAT(sol.nombres, ' ', sol.apellidos) AS solicitante,
                    CASE
                        WHEN resp.id_usuario IS NULL THEN NULL
                        ELSE CONCAT(resp.nombres, ' ', resp.apellidos)
                    END AS responsable,
                    CASE
                        WHEN apr.id_usuario IS NULL THEN NULL
                        ELSE CONCAT(apr.nombres, ' ', apr.apellidos)
                    END AS aprobador
                FROM CambiosTI c
                INNER JOIN Usuarios sol
                    ON sol.id_usuario = c.id_solicitante
                LEFT JOIN Usuarios resp
                    ON resp.id_usuario = c.id_responsable
                LEFT JOIN Usuarios apr
                    ON apr.id_usuario = c.id_aprobador
                WHERE ${condiciones.join(' AND ')}
                ORDER BY c.id_cambio DESC
                `,
                parametros
            );

        return res.status(200).json({
            success: true,
            cantidad: cambios.length,
            cambios
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener los cambios'
        });

    }

}


async function obtenerCambio(req, res) {

    try {

        await asegurarTablas();

        const id = idValido(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                mensaje: 'ID de cambio inválido'
            });
        }

        const cambios =
            await ejecutarConsulta(
                `
                SELECT
                    c.*,
                    CONCAT(
                        'CHG-',
                        RIGHT(
                            '00000' + CAST(c.id_cambio AS VARCHAR(10)),
                            5
                        )
                    ) AS codigo,
                    CONCAT(sol.nombres, ' ', sol.apellidos) AS solicitante,
                    CASE
                        WHEN resp.id_usuario IS NULL THEN NULL
                        ELSE CONCAT(resp.nombres, ' ', resp.apellidos)
                    END AS responsable,
                    CASE
                        WHEN apr.id_usuario IS NULL THEN NULL
                        ELSE CONCAT(apr.nombres, ' ', apr.apellidos)
                    END AS aprobador
                FROM CambiosTI c
                INNER JOIN Usuarios sol
                    ON sol.id_usuario = c.id_solicitante
                LEFT JOIN Usuarios resp
                    ON resp.id_usuario = c.id_responsable
                LEFT JOIN Usuarios apr
                    ON apr.id_usuario = c.id_aprobador
                WHERE c.id_cambio = ?
                `,
                [id]
            );

        if (!cambios.length) {
            return res.status(404).json({
                success: false,
                mensaje: 'Cambio no encontrado'
            });
        }

        const historial =
            await ejecutarConsulta(
                `
                SELECT
                    h.id_historial,
                    h.estado_anterior,
                    h.estado_nuevo,
                    h.comentario,
                    h.fecha,
                    CONCAT(u.nombres, ' ', u.apellidos) AS usuario
                FROM HistorialCambiosTI h
                INNER JOIN Usuarios u
                    ON u.id_usuario = h.id_usuario
                WHERE h.id_cambio = ?
                ORDER BY h.id_historial DESC
                `,
                [id]
            );

        return res.status(200).json({
            success: true,
            cambio: cambios[0],
            historial
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al obtener el cambio'
        });

    }

}


async function registrarCambio(req, res) {

    try {

        await asegurarTablas();

        const idUsuario =
            idValido(req.usuario?.id_usuario);

        const categoria = normalizar(req.body?.categoria);
        const tipoCambio = normalizar(req.body?.tipo_cambio);
        const impacto = normalizar(req.body?.impacto);
        const riesgo = normalizar(req.body?.riesgo);

        const titulo = texto(req.body?.titulo, 180);
        const descripcion = texto(req.body?.descripcion, 1800);
        const justificacion = texto(req.body?.justificacion, 1800);
        const componentes = texto(req.body?.componentes, 1200);
        const planPruebas = texto(req.body?.plan_pruebas, 1800);
        const planReversion = texto(req.body?.plan_reversion, 1800);
        const planContingencia = texto(req.body?.plan_contingencia, 1800);

        if (
            !idUsuario ||
            !titulo ||
            !descripcion ||
            !justificacion ||
            !planPruebas ||
            !planReversion ||
            !planContingencia ||
            !CATEGORIAS.includes(categoria) ||
            !TIPOS.includes(tipoCambio) ||
            !NIVELES.includes(impacto) ||
            !NIVELES.includes(riesgo)
        ) {
            return res.status(400).json({
                success: false,
                mensaje: 'Complete correctamente todos los datos obligatorios del cambio'
            });
        }

        await ejecutarConsulta(
            `
            INSERT INTO CambiosTI (
                id_solicitante,
                id_responsable,
                titulo,
                descripcion,
                categoria,
                tipo_cambio,
                impacto,
                riesgo,
                justificacion,
                componentes,
                plan_pruebas,
                plan_reversion,
                plan_contingencia,
                estado
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SOLICITADO')
            `,
            [
                idUsuario,
                idUsuario,
                titulo,
                descripcion,
                categoria,
                tipoCambio,
                impacto,
                riesgo,
                justificacion,
                componentes || null,
                planPruebas,
                planReversion,
                planContingencia
            ]
        );

        const creado =
            await ejecutarConsulta(
                `
                SELECT TOP 1 id_cambio
                FROM CambiosTI
                WHERE id_solicitante = ?
                ORDER BY id_cambio DESC
                `,
                [idUsuario]
            );

        const idCambio = creado[0]?.id_cambio;

        if (idCambio) {
            await ejecutarConsulta(
                `
                INSERT INTO HistorialCambiosTI (
                    id_cambio,
                    id_usuario,
                    estado_anterior,
                    estado_nuevo,
                    comentario
                )
                VALUES (?, ?, NULL, 'SOLICITADO', ?)
                `,
                [
                    idCambio,
                    idUsuario,
                    'Cambio registrado'
                ]
            );
        }

        return res.status(201).json({
            success: true,
            mensaje: 'Cambio registrado correctamente',
            id_cambio: idCambio || null
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al registrar el cambio'
        });

    }

}


async function gestionarCambio(req, res) {

    try {

        await asegurarTablas();

        const id = idValido(req.params.id);
        const idUsuario = idValido(req.usuario?.id_usuario);

        if (!id || !idUsuario) {
            return res.status(400).json({
                success: false,
                mensaje: 'Datos de cambio inválidos'
            });
        }

        const actuales =
            await ejecutarConsulta(
                `
                SELECT TOP 1 *
                FROM CambiosTI
                WHERE id_cambio = ?
                `,
                [id]
            );

        if (!actuales.length) {
            return res.status(404).json({
                success: false,
                mensaje: 'Cambio no encontrado'
            });
        }

        const actual = actuales[0];
        const estadoAnterior = normalizar(actual.estado);
        const estadoNuevo = normalizar(req.body?.estado || actual.estado);

        if (
            !ESTADOS.includes(estadoNuevo) ||
            !TRANSICIONES[estadoAnterior]?.includes(estadoNuevo)
        ) {
            return res.status(400).json({
                success: false,
                mensaje: `No se permite cambiar de ${estadoAnterior} a ${estadoNuevo}`
            });
        }

        const idResponsable =
            req.body?.id_responsable
                ? idValido(req.body.id_responsable)
                : null;

        if (req.body?.id_responsable && !idResponsable) {
            return res.status(400).json({
                success: false,
                mensaje: 'Responsable inválido'
            });
        }

        const resultado = texto(req.body?.resultado, 1800);
        const comentario = texto(req.body?.comentario, 1500);

        let idAprobador = actual.id_aprobador || null;
        let fechaAprobacion = actual.fecha_aprobacion || null;
        let fechaImplementacion = actual.fecha_implementacion || null;
        let fechaValidacion = actual.fecha_validacion || null;
        let fechaCierre = actual.fecha_cierre || null;

        if (estadoNuevo === 'APROBADO' && estadoAnterior !== 'APROBADO') {
            idAprobador = idUsuario;
            fechaAprobacion = new Date();
        }

        if (estadoNuevo === 'EN IMPLEMENTACION' && estadoAnterior !== 'EN IMPLEMENTACION') {
            fechaImplementacion = new Date();
        }

        if (estadoNuevo === 'VALIDADO' && estadoAnterior !== 'VALIDADO') {
            fechaValidacion = new Date();
        }

        if (estadoNuevo === 'CERRADO' && estadoAnterior !== 'CERRADO') {
            fechaCierre = new Date();
        }

        await ejecutarConsulta(
            `
            UPDATE CambiosTI
            SET
                id_responsable = ?,
                id_aprobador = ?,
                estado = ?,
                resultado = ?,
                fecha_aprobacion = ?,
                fecha_implementacion = ?,
                fecha_validacion = ?,
                fecha_cierre = ?,
                fecha_actualizacion = GETDATE()
            WHERE id_cambio = ?
            `,
            [
                idResponsable,
                idAprobador,
                estadoNuevo,
                resultado || null,
                fechaAprobacion,
                fechaImplementacion,
                fechaValidacion,
                fechaCierre,
                id
            ]
        );

        if (
            estadoNuevo !== estadoAnterior ||
            comentario
        ) {
            await ejecutarConsulta(
                `
                INSERT INTO HistorialCambiosTI (
                    id_cambio,
                    id_usuario,
                    estado_anterior,
                    estado_nuevo,
                    comentario
                )
                VALUES (?, ?, ?, ?, ?)
                `,
                [
                    id,
                    idUsuario,
                    estadoAnterior,
                    estadoNuevo,
                    comentario || 'Actualización del cambio'
                ]
            );
        }

        return res.status(200).json({
            success: true,
            mensaje: 'Cambio actualizado correctamente'
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            mensaje: 'Error al actualizar el cambio'
        });

    }

}


module.exports = {
    listarCambios,
    obtenerCambio,
    registrarCambio,
    gestionarCambio
};

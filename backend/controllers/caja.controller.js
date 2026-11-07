const {
    ejecutarConsulta
} = require('../config/db');

const { asegurarEsquemaFinanzas } = require('../services/finanzas.service');
const { normalizarMetodoPago } = require('../services/pagos.service');


/* =========================================================
   OBTENER CAJA ABIERTA
   ========================================================= */

async function obtenerCajaActual(req, res) {

    await asegurarEsquemaFinanzas();

    try {

        const cajas =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_caja,
                    fecha_apertura,
                    fecha_cierre,
                    saldo_inicial,
                    ISNULL(
                        saldo_final,
                        saldo_inicial
                    ) AS saldo_final,
                    estado

                FROM Caja

                WHERE
                    estado = 'ABIERTA'

                ORDER BY
                    id_caja DESC
                `
            );


        if (
            cajas.length === 0
        ) {

            return res.status(200).json({

                success: true,

                caja_abierta: false,

                mensaje:
                    'No existe una caja abierta',

                caja: null

            });

        }


        const caja =
            cajas[0];


        const resumen =
            await ejecutarConsulta(
                `
                SELECT

                    ISNULL(
                        SUM(
                            CASE
                                WHEN tipo_movimiento = 'INGRESO'
                                THEN monto
                                ELSE 0
                            END
                        ),
                        0
                    ) AS ingresos,

                    ISNULL(
                        SUM(
                            CASE
                                WHEN tipo_movimiento = 'EGRESO'
                                THEN monto
                                ELSE 0
                            END
                        ),
                        0
                    ) AS egresos

                FROM MovimientosCaja

                WHERE
                    id_caja = ?
                `,
                [
                    caja.id_caja
                ]
            );


        const ingresos =
            Number(
                resumen[0].ingresos || 0
            );


        const egresos =
            Number(
                resumen[0].egresos || 0
            );


        const saldoInicial =
            Number(
                caja.saldo_inicial || 0
            );


        const saldoActual =
            saldoInicial +
            ingresos -
            egresos;


        return res.status(200).json({

            success: true,

            caja_abierta: true,

            caja: {

                id_caja:
                    caja.id_caja,

                fecha_apertura:
                    caja.fecha_apertura,

                fecha_cierre:
                    caja.fecha_cierre,

                saldo_inicial:
                    saldoInicial,

                ingresos,

                egresos,

                saldo_final:
                    saldoActual,

                estado:
                    caja.estado

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR OBTENIENDO CAJA'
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
                'Error al obtener la caja',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


/* =========================================================
   ABRIR CAJA
   ========================================================= */

async function abrirCaja(req, res) {

    await asegurarEsquemaFinanzas();

    try {

        const saldoInicial =
            Number(
                req.body.saldo_inicial
            );


        if (
            !Number.isFinite(
                saldoInicial
            ) ||
            saldoInicial < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El saldo inicial debe ser mayor o igual a 0'

            });

        }


        const cajaAbierta =
            await ejecutarConsulta(
                `
                SELECT
                    id_caja

                FROM Caja

                WHERE
                    estado = 'ABIERTA'
                `
            );


        if (
            cajaAbierta.length > 0
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'Ya existe una caja abierta',

                id_caja:
                    cajaAbierta[0].id_caja

            });

        }


        const resultado =
            await ejecutarConsulta(
                `
                INSERT INTO Caja
                (
                    fecha_apertura,
                    fecha_cierre,
                    saldo_inicial,
                    saldo_final,
                    estado
                )

                OUTPUT
                    INSERTED.id_caja

                VALUES
                (
                    GETDATE(),
                    NULL,
                    ?,
                    ?,
                    'ABIERTA'
                )
                `,
                [
                    saldoInicial,
                    saldoInicial
                ]
            );


        return res.status(201).json({

            success: true,

            mensaje:
                'Caja abierta correctamente',

            caja: {

                id_caja:
                    resultado[0].id_caja,

                saldo_inicial:
                    saldoInicial,

                saldo_actual:
                    saldoInicial,

                estado:
                    'ABIERTA'

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR ABRIENDO CAJA'
        );

        console.dir(
            error,
            {
                depth: null
            }
        );


        const mensajeError =
            String(
                error.message ||
                error ||
                ''
            );


        if (
            /2601|2627|UX_Caja_UnicaAbierta|duplicate key/i.test(
                mensajeError
            )
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'Ya existe una caja abierta'

            });

        }


        const respuestaError = {

            success: false,

            mensaje:
                'Error al abrir la caja'

        };


        if (
            process.env.NODE_ENV !== 'production'
        ) {

            respuestaError.detalle =
                mensajeError ||
                'Error desconocido';

        }


        return res.status(500).json(
            respuestaError
        );

    }

}


/* =========================================================
   REGISTRAR MOVIMIENTO
   ========================================================= */

async function registrarMovimiento(req, res) {

    await asegurarEsquemaFinanzas();

    try {

        const tipo =
            String(
                req.body.tipo || ''
            )
                .trim()
                .toUpperCase();


        const concepto =
            String(
                req.body.concepto || ''
            ).trim();


        const monto =
            Number(
                req.body.monto
            );


        const metodoPago =
            normalizarMetodoPago(req.body.metodo_pago || 'EFECTIVO') || 'EFECTIVO';


        /* =================================================
           VALIDACIONES
           ========================================================= */

        if (
            ![
                'INGRESO',
                'EGRESO'
            ].includes(tipo)
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El tipo debe ser INGRESO o EGRESO'

            });

        }


        if (!concepto) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El concepto es obligatorio'

            });

        }


        if (
            !Number.isFinite(monto) ||
            monto <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El monto debe ser mayor a 0'

            });

        }


        /* =================================================
           BUSCAR CAJA ABIERTA
           ========================================================= */

        const cajas =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_caja,
                    saldo_inicial,
                    ISNULL(
                        saldo_final,
                        saldo_inicial
                    ) AS saldo_final

                FROM Caja

                WHERE
                    estado = 'ABIERTA'

                ORDER BY
                    id_caja DESC
                `
            );


        if (
            cajas.length === 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'No existe una caja abierta'

            });

        }


        const caja =
            cajas[0];


        /* =================================================
           CALCULAR SALDO REAL
           ========================================================= */

        const resumen =
            await ejecutarConsulta(
                `
                SELECT

                    ISNULL(
                        SUM(
                            CASE
                                WHEN tipo_movimiento = 'INGRESO'
                                THEN monto
                                ELSE 0
                            END
                        ),
                        0
                    ) AS ingresos,

                    ISNULL(
                        SUM(
                            CASE
                                WHEN tipo_movimiento = 'EGRESO'
                                THEN monto
                                ELSE 0
                            END
                        ),
                        0
                    ) AS egresos

                FROM MovimientosCaja

                WHERE
                    id_caja = ?
                `,
                [
                    caja.id_caja
                ]
            );


        const saldoActual =
            Number(
                caja.saldo_inicial || 0
            ) +
            Number(
                resumen[0].ingresos || 0
            ) -
            Number(
                resumen[0].egresos || 0
            );


        if (
            tipo === 'EGRESO' &&
            monto > saldoActual
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Saldo insuficiente en caja',

                saldo_actual:
                    saldoActual,

                monto_solicitado:
                    monto

            });

        }


        const idUsuario =
            Number(
                req.usuario.id_usuario
            );


        /* =================================================
           INSERTAR MOVIMIENTO

           La columna real se llama tipo_movimiento.
           ========================================================= */

        const resultado =
            await ejecutarConsulta(
                `
                INSERT INTO MovimientosCaja
                (
                    id_caja,
                    id_usuario,
                    tipo_movimiento,
                    concepto,
                    monto,
                    fecha,
                    metodo_pago,
                    referencia_tipo,
                    referencia_id
                )

                OUTPUT
                    INSERTED.id_movimiento

                VALUES
                (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    GETDATE(),
                    ?,
                    NULL,
                    NULL
                )
                `,
                [
                    caja.id_caja,
                    idUsuario,
                    tipo,
                    concepto,
                    monto,
                    metodoPago
                ]
            );


        /* =================================================
           NUEVO SALDO
           ========================================================= */

        let nuevoSaldo;


        if (
            tipo === 'INGRESO'
        ) {

            nuevoSaldo =
                saldoActual +
                monto;

        } else {

            nuevoSaldo =
                saldoActual -
                monto;

        }


        /* =================================================
           ACTUALIZAR SALDO DE CAJA
           ========================================================= */

        await ejecutarConsulta(
            `
            UPDATE Caja

            SET
                saldo_final = ?

            WHERE
                id_caja = ?
            `,
            [
                nuevoSaldo,
                caja.id_caja
            ]
        );


        return res.status(201).json({

            success: true,

            mensaje:
                'Movimiento registrado correctamente',

            movimiento: {

                id_movimiento:
                    resultado[0].id_movimiento,

                id_caja:
                    caja.id_caja,

                tipo,

                concepto,

                monto,

                saldo_anterior:
                    saldoActual,

                saldo_actual:
                    nuevoSaldo

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR REGISTRANDO MOVIMIENTO'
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
                'Error al registrar el movimiento',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


/* =========================================================
   LISTAR MOVIMIENTOS
   ========================================================= */

async function listarMovimientos(req, res) {

    await asegurarEsquemaFinanzas();

    try {

        const movimientos =
            await ejecutarConsulta(
                `
                SELECT
                    m.id_movimiento,
                    m.id_caja,
                    m.id_usuario,

                    CONCAT(
                        u.nombres,
                        ' ',
                        u.apellidos
                    ) AS usuario,

                    m.tipo_movimiento
                    AS tipo,

                    m.concepto,
                    m.monto,
                    m.fecha

                FROM MovimientosCaja m

                INNER JOIN Usuarios u
                    ON u.id_usuario =
                    m.id_usuario

                ORDER BY
                    m.id_movimiento DESC
                `
            );


        return res.status(200).json({

            success: true,

            cantidad:
                movimientos.length,

            movimientos

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR LISTANDO MOVIMIENTOS'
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
                'Error al obtener los movimientos',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


/* =========================================================
   CERRAR CAJA
   ========================================================= */

async function cerrarCaja(req, res) {

    await asegurarEsquemaFinanzas();

    try {

        const cajas =
            await ejecutarConsulta(
                `
                SELECT TOP 1
                    id_caja,
                    saldo_inicial

                FROM Caja

                WHERE
                    estado = 'ABIERTA'

                ORDER BY
                    id_caja DESC
                `
            );


        if (
            cajas.length === 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'No existe una caja abierta'

            });

        }


        const caja =
            cajas[0];


        const resumen =
            await ejecutarConsulta(
                `
                SELECT

                    ISNULL(
                        SUM(
                            CASE
                                WHEN tipo_movimiento = 'INGRESO'
                                THEN monto
                                ELSE 0
                            END
                        ),
                        0
                    ) AS ingresos,

                    ISNULL(
                        SUM(
                            CASE
                                WHEN tipo_movimiento = 'EGRESO'
                                THEN monto
                                ELSE 0
                            END
                        ),
                        0
                    ) AS egresos

                FROM MovimientosCaja

                WHERE
                    id_caja = ?
                `,
                [
                    caja.id_caja
                ]
            );


        const saldoInicial =
            Number(
                caja.saldo_inicial || 0
            );


        const ingresos =
            Number(
                resumen[0].ingresos || 0
            );


        const egresos =
            Number(
                resumen[0].egresos || 0
            );


        const saldoFinal =
            saldoInicial +
            ingresos -
            egresos;


        const saldoRealEntrada = Number(req.body?.saldo_real);
        const saldoReal = Number.isFinite(saldoRealEntrada)
            ? Number(saldoRealEntrada.toFixed(2))
            : Number(saldoFinal.toFixed(2));

        if (saldoReal < 0) {
            return res.status(400).json({ success: false, mensaje: 'El saldo real no puede ser negativo' });
        }

        const diferencia = Number((saldoReal - saldoFinal).toFixed(2));
        const observacionCierre = String(req.body?.observacion || '').trim().slice(0, 500) || null;
        const idUsuarioCierre = Number(req.usuario?.id_usuario) || null;


        await ejecutarConsulta(
            `
            UPDATE Caja

            SET
                fecha_cierre =
                    GETDATE(),

                saldo_final = ?,
                saldo_real = ?,
                diferencia_cierre = ?,
                observacion_cierre = ?,
                id_usuario_cierre = ?,

                estado =
                    'CERRADA'

            WHERE
                id_caja = ?
            `,
            [
                saldoFinal,
                saldoReal,
                diferencia,
                observacionCierre,
                idUsuarioCierre,
                caja.id_caja
            ]
        );


        return res.status(200).json({

            success: true,

            mensaje:
                'Caja cerrada correctamente',

            resumen: {

                id_caja:
                    caja.id_caja,

                saldo_inicial:
                    saldoInicial,

                ingresos,

                egresos,

                saldo_final:
                    saldoFinal,

                saldo_real:
                    saldoReal,

                diferencia_cierre:
                    diferencia,

                estado:
                    'CERRADA'

            }

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR CERRANDO CAJA'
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
                'Error al cerrar la caja',

            detalle:
                error.message ||
                'Error desconocido'

        });

    }

}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {

    obtenerCajaActual,
    abrirCaja,
    registrarMovimiento,
    listarMovimientos,
    cerrarCaja

};
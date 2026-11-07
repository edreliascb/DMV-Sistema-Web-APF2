const {
    ejecutarConsulta
} = require('../config/db');


/* =========================================================
   LISTAR / BUSCAR PROVEEDORES
   ========================================================= */

async function listarProveedores(req, res) {

    try {

        const buscar =
            String(req.query.buscar || '').trim();

        const texto =
            `%${buscar}%`;


        const proveedores =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor,
                    ruc_documento,
                    razon_social,
                    direccion,
                    telefono,
                    correo,
                    estado,
                    fecha_registro

                FROM Proveedores

                WHERE
                    ruc_documento LIKE ?
                    OR razon_social LIKE ?
                    OR ISNULL(telefono, '') LIKE ?
                    OR ISNULL(correo, '') LIKE ?

                ORDER BY
                    id_proveedor DESC
                `,
                [
                    texto,
                    texto,
                    texto,
                    texto
                ]
            );


        return res.status(200).json({

            success: true,

            cantidad:
                proveedores.length,

            proveedores

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener los proveedores'

        });

    }

}


/* =========================================================
   OBTENER PROVEEDOR
   ========================================================= */

async function obtenerProveedor(req, res) {

    try {

        const id =
            Number(req.params.id);


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de proveedor inválido'

            });

        }


        const resultado =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor,
                    ruc_documento,
                    razon_social,
                    direccion,
                    telefono,
                    correo,
                    estado,
                    fecha_registro

                FROM Proveedores

                WHERE
                    id_proveedor = ?
                `,
                [
                    id
                ]
            );


        if (
            resultado.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Proveedor no encontrado'

            });

        }


        return res.status(200).json({

            success: true,

            proveedor:
                resultado[0]

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener el proveedor'

        });

    }

}


/* =========================================================
   REGISTRAR PROVEEDOR
   ========================================================= */

async function registrarProveedor(req, res) {

    try {

        const {

            ruc_documento,
            razon_social,
            direccion,
            telefono,
            correo

        } = req.body;


        if (
            !ruc_documento ||
            !razon_social
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'RUC/documento y razón social son obligatorios'

            });

        }


        const existente =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor

                FROM Proveedores

                WHERE
                    ruc_documento = ?
                `,
                [
                    String(
                        ruc_documento
                    ).trim()
                ]
            );


        if (
            existente.length > 0
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'Ya existe un proveedor con ese RUC/documento'

            });

        }


        const resultado =
            await ejecutarConsulta(
                `
                INSERT INTO Proveedores
                (
                    ruc_documento,
                    razon_social,
                    direccion,
                    telefono,
                    correo,
                    estado
                )

                OUTPUT
                    INSERTED.id_proveedor

                VALUES
                (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    1
                )
                `,
                [
                    String(ruc_documento).trim(),
                    String(razon_social).trim(),

                    direccion
                        ? String(direccion).trim()
                        : null,

                    telefono
                        ? String(telefono).trim()
                        : null,

                    correo
                        ? String(correo).trim()
                        : null
                ]
            );


        return res.status(201).json({

            success: true,

            mensaje:
                'Proveedor registrado correctamente',

            id_proveedor:
                resultado[0].id_proveedor

        });


    } catch (error) {

        console.log('');
        console.log(
            '❌ ERROR REGISTRANDO PROVEEDOR'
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
                'Error al registrar el proveedor',

            detalle:
                error.message
        });

    }

}


/* =========================================================
   ACTUALIZAR PROVEEDOR
   ========================================================= */

async function actualizarProveedor(req, res) {

    try {

        const id =
            Number(req.params.id);


        const {

            ruc_documento,
            razon_social,
            direccion,
            telefono,
            correo

        } = req.body;


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de proveedor inválido'

            });

        }


        if (
            !ruc_documento ||
            !razon_social
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'RUC/documento y razón social son obligatorios'

            });

        }


        const proveedor =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor

                FROM Proveedores

                WHERE
                    id_proveedor = ?
                `,
                [
                    id
                ]
            );


        if (
            proveedor.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Proveedor no encontrado'

            });

        }


        const duplicado =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor

                FROM Proveedores

                WHERE
                    ruc_documento = ?

                    AND id_proveedor <> ?
                `,
                [
                    String(ruc_documento).trim(),
                    id
                ]
            );


        if (
            duplicado.length > 0
        ) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'El RUC/documento pertenece a otro proveedor'

            });

        }


        await ejecutarConsulta(
            `
            UPDATE Proveedores

            SET
                ruc_documento = ?,
                razon_social = ?,
                direccion = ?,
                telefono = ?,
                correo = ?

            WHERE
                id_proveedor = ?
            `,
            [
                String(ruc_documento).trim(),
                String(razon_social).trim(),

                direccion
                    ? String(direccion).trim()
                    : null,

                telefono
                    ? String(telefono).trim()
                    : null,

                correo
                    ? String(correo).trim()
                    : null,

                id
            ]
        );


        return res.status(200).json({

            success: true,

            mensaje:
                'Proveedor actualizado correctamente'

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al actualizar el proveedor'

        });

    }

}


/* =========================================================
   DESACTIVAR PROVEEDOR
   ========================================================= */

async function desactivarProveedor(req, res) {

    try {

        const id =
            Number(req.params.id);


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de proveedor inválido'

            });

        }


        const proveedor =
            await ejecutarConsulta(
                `
                SELECT
                    id_proveedor,
                    estado

                FROM Proveedores

                WHERE
                    id_proveedor = ?
                `,
                [
                    id
                ]
            );


        if (
            proveedor.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Proveedor no encontrado'

            });

        }


        await ejecutarConsulta(
            `
            UPDATE Proveedores

            SET
                estado = 0

            WHERE
                id_proveedor = ?
            `,
            [
                id
            ]
        );


        return res.status(200).json({

            success: true,

            mensaje:
                'Proveedor desactivado correctamente'

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al desactivar el proveedor'

        });

    }

}


module.exports = {

    listarProveedores,
    obtenerProveedor,
    registrarProveedor,
    actualizarProveedor,
    desactivarProveedor

};
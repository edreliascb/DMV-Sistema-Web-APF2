const {
    ejecutarConsulta
} = require('../config/db');


/* =========================================================
   LISTAR Y BUSCAR CLIENTES
   ========================================================= */

async function listarClientes(req, res) {

    try {

        const buscar =
            req.query.buscar || '';


        const consulta = `
            SELECT
                id_cliente,
                tipo_documento,
                numero_documento,
                nombres_razon_social,
                direccion,
                telefono,
                correo,
                estado,
                fecha_registro

            FROM Clientes

            WHERE
                numero_documento LIKE ?
                OR nombres_razon_social LIKE ?
                OR telefono LIKE ?
                OR correo LIKE ?

            ORDER BY
                id_cliente DESC
        `;


        const textoBusqueda =
            `%${buscar}%`;


        const clientes =
            await ejecutarConsulta(
                consulta,
                [
                    textoBusqueda,
                    textoBusqueda,
                    textoBusqueda,
                    textoBusqueda
                ]
            );


        return res.status(200).json({

            success: true,

            cantidad:
                clientes.length,

            clientes:
                clientes

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener los clientes'

        });

    }

}


/* =========================================================
   OBTENER CLIENTE POR ID
   ========================================================= */

async function obtenerCliente(req, res) {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de cliente inválido'

            });

        }


        const consulta = `
            SELECT
                id_cliente,
                tipo_documento,
                numero_documento,
                nombres_razon_social,
                direccion,
                telefono,
                correo,
                estado,
                fecha_registro

            FROM Clientes

            WHERE
                id_cliente = ?
        `;


        const resultado =
            await ejecutarConsulta(
                consulta,
                [id]
            );


        if (resultado.length === 0) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cliente no encontrado'

            });

        }


        return res.status(200).json({

            success: true,

            cliente:
                resultado[0]

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener el cliente'

        });

    }

}


/* =========================================================
   REGISTRAR CLIENTE
   ========================================================= */

async function registrarCliente(req, res) {

    try {

        const {

            tipo_documento,
            numero_documento,
            nombres_razon_social,
            direccion,
            telefono,
            correo

        } = req.body;


        /* =================================================
           VALIDACIONES
           ================================================= */

        if (
            !tipo_documento ||
            !numero_documento ||
            !nombres_razon_social
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Tipo de documento, número de documento y nombre son obligatorios'

            });

        }


        /* =================================================
           VERIFICAR DOCUMENTO DUPLICADO
           ================================================= */

        const existente =
            await ejecutarConsulta(
                `
                SELECT
                    id_cliente

                FROM Clientes

                WHERE
                    numero_documento = ?
                `,
                [
                    numero_documento
                ]
            );


        if (existente.length > 0) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'Ya existe un cliente con ese número de documento'

            });

        }


        /* =================================================
           INSERTAR
           ================================================= */

        const consulta = `
            INSERT INTO Clientes
            (
                tipo_documento,
                numero_documento,
                nombres_razon_social,
                direccion,
                telefono,
                correo,
                estado
            )

            OUTPUT
                INSERTED.id_cliente

            VALUES
            (
                ?,
                ?,
                ?,
                ?,
                ?,
                ?,
                1
            )
        `;


        const resultado =
            await ejecutarConsulta(
                consulta,
                [
                    tipo_documento.trim(),
                    numero_documento.trim(),
                    nombres_razon_social.trim(),
                    direccion
                        ? direccion.trim()
                        : null,
                    telefono
                        ? telefono.trim()
                        : null,
                    correo
                        ? correo.trim()
                        : null
                ]
            );


        return res.status(201).json({

            success: true,

            mensaje:
                'Cliente registrado correctamente',

            id_cliente:
                resultado[0].id_cliente

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al registrar el cliente'

        });

    }

}


/* =========================================================
   ACTUALIZAR CLIENTE
   ========================================================= */

async function actualizarCliente(req, res) {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de cliente inválido'

            });

        }


        const {

            tipo_documento,
            numero_documento,
            nombres_razon_social,
            direccion,
            telefono,
            correo

        } = req.body;


        if (
            !tipo_documento ||
            !numero_documento ||
            !nombres_razon_social
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Tipo de documento, número de documento y nombre son obligatorios'

            });

        }


        /* =================================================
           VERIFICAR CLIENTE
           ================================================= */

        const cliente =
            await ejecutarConsulta(
                `
                SELECT
                    id_cliente

                FROM Clientes

                WHERE
                    id_cliente = ?
                `,
                [id]
            );


        if (cliente.length === 0) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cliente no encontrado'

            });

        }


        /* =================================================
           VERIFICAR DOCUMENTO REPETIDO
           ================================================= */

        const duplicado =
            await ejecutarConsulta(
                `
                SELECT
                    id_cliente

                FROM Clientes

                WHERE
                    numero_documento = ?
                    AND id_cliente <> ?
                `,
                [
                    numero_documento,
                    id
                ]
            );


        if (duplicado.length > 0) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'El número de documento pertenece a otro cliente'

            });

        }


        /* =================================================
           ACTUALIZAR
           ================================================= */

        await ejecutarConsulta(
            `
            UPDATE Clientes

            SET
                tipo_documento = ?,
                numero_documento = ?,
                nombres_razon_social = ?,
                direccion = ?,
                telefono = ?,
                correo = ?

            WHERE
                id_cliente = ?
            `,
            [
                tipo_documento.trim(),
                numero_documento.trim(),
                nombres_razon_social.trim(),

                direccion
                    ? direccion.trim()
                    : null,

                telefono
                    ? telefono.trim()
                    : null,

                correo
                    ? correo.trim()
                    : null,

                id
            ]
        );


        return res.status(200).json({

            success: true,

            mensaje:
                'Cliente actualizado correctamente'

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al actualizar el cliente'

        });

    }

}


/* =========================================================
   DESACTIVAR CLIENTE
   ========================================================= */

async function desactivarCliente(req, res) {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de cliente inválido'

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
                [id]
            );


        if (cliente.length === 0) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Cliente no encontrado'

            });

        }


        if (!cliente[0].estado) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El cliente ya se encuentra desactivado'

            });

        }


        await ejecutarConsulta(
            `
            UPDATE Clientes

            SET
                estado = 0

            WHERE
                id_cliente = ?
            `,
            [id]
        );


        return res.status(200).json({

            success: true,

            mensaje:
                'Cliente desactivado correctamente'

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al desactivar el cliente'

        });

    }

}


/* =========================================================
   EXPORTAR
   ========================================================= */



/* =========================================================
   HISTORIAL 360° DEL CLIENTE
   ========================================================= */
async function obtenerHistorialCliente(req, res) {

    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, mensaje: 'ID de cliente inválido' });
        }

        const clientes = await ejecutarConsulta(`
            SELECT id_cliente,tipo_documento,numero_documento,nombres_razon_social,direccion,telefono,correo,estado,fecha_registro
            FROM Clientes WHERE id_cliente=?
        `,[id]);

        if (!clientes.length) {
            return res.status(404).json({ success:false, mensaje:'Cliente no encontrado' });
        }

        const [cotizaciones, ventas, servicios, comprobantes, pagos] = await Promise.all([
            ejecutarConsulta(`SELECT TOP 100 id_cotizacion,fecha,subtotal,igv,total,estado FROM Cotizaciones WHERE id_cliente=? ORDER BY fecha DESC`,[id]),
            ejecutarConsulta(`SELECT TOP 100 id_venta,id_cotizacion,id_servicio,origen,fecha,subtotal,igv,total,metodo_pago,estado,total_pagado,saldo_pendiente,fecha_vencimiento,estado_pago FROM Ventas WHERE id_cliente=? ORDER BY fecha DESC`,[id]),
            ejecutarConsulta(`
                SELECT TOP 100 s.id_servicio,s.descripcion,s.fecha_registro,s.fecha_atencion,s.estado,s.observaciones,
                       CASE WHEN s.id_tecnico IS NULL THEN 'SIN ASIGNAR' ELSE CONCAT(u.nombres,' ',u.apellidos) END tecnico
                FROM Servicios s LEFT JOIN Usuarios u ON u.id_usuario=s.id_tecnico
                WHERE s.id_cliente=? ORDER BY s.fecha_registro DESC`,[id]),
            ejecutarConsulta(`
                IF OBJECT_ID(N'dbo.ComprobantesElectronicos',N'U') IS NULL
                    SELECT TOP 0 CAST(NULL AS INT) id_comprobante,CAST(NULL AS VARCHAR(20)) tipo_comprobante,CAST(NULL AS VARCHAR(10)) serie,CAST(NULL AS INT) correlativo,CAST(NULL AS VARCHAR(30)) estado_sunat,CAST(NULL AS DATETIME) fecha_emision;
                ELSE
                    SELECT TOP 100 ce.id_comprobante,ce.tipo_comprobante,ce.serie,ce.correlativo,ce.estado_sunat,ce.fecha_emision,ce.id_venta
                    FROM ComprobantesElectronicos ce INNER JOIN Ventas v ON v.id_venta=ce.id_venta
                    WHERE v.id_cliente=? ORDER BY ce.fecha_emision DESC`,[id]),
            ejecutarConsulta(`
                IF OBJECT_ID(N'dbo.PagosVentas',N'U') IS NULL
                    SELECT TOP 0 CAST(NULL AS INT) id_venta,CAST(NULL AS DATETIME) fecha,CAST(NULL AS VARCHAR(30)) metodo_pago,CAST(NULL AS DECIMAL(12,2)) monto;
                ELSE
                    SELECT TOP 100 p.id_venta,p.fecha,p.metodo_pago,p.monto,p.observacion
                    FROM PagosVentas p INNER JOIN Ventas v ON v.id_venta=p.id_venta
                    WHERE v.id_cliente=? ORDER BY p.fecha DESC`,[id])
        ]);

        const totalComprado = ventas.reduce((a,v)=>a+Number(v.total||0),0);
        const saldoPendiente = ventas.reduce((a,v)=>a+Number(v.saldo_pendiente||0),0);

        return res.json({
            success:true,
            cliente:clientes[0],
            resumen:{cotizaciones:cotizaciones.length,ventas:ventas.length,servicios:servicios.length,comprobantes:comprobantes.length,total_comprado:Number(totalComprado.toFixed(2)),saldo_pendiente:Number(saldoPendiente.toFixed(2))},
            historial:{cotizaciones,ventas,servicios,comprobantes,pagos}
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success:false, mensaje:'Error al obtener el historial 360° del cliente' });
    }
}
module.exports = {

    listarClientes,
    obtenerCliente,
    obtenerHistorialCliente,
    registrarCliente,
    actualizarCliente,
    desactivarCliente

};
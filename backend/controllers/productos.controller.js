const {
    ejecutarConsulta
} = require('../config/db');

const {
    asegurarEsquemaInventario,
    registrarMovimientoKardex
} = require('../services/inventario.service');


/* =========================================================
   LISTAR CATEGORÍAS
   ========================================================= */

async function listarCategorias(req, res) {

    try {

        await asegurarEsquemaInventario();

        const categorias =
            await ejecutarConsulta(
                `
                SELECT
                    id_categoria,
                    nombre,
                    descripcion,
                    estado

                FROM Categorias

                WHERE estado = 1

                ORDER BY nombre ASC
                `
            );


        return res.status(200).json({

            success: true,

            cantidad:
                categorias.length,

            categorias

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener las categorías'

        });

    }

}


/* =========================================================
   LISTAR Y BUSCAR PRODUCTOS
   ========================================================= */

async function listarProductos(req, res) {

    try {

        await asegurarEsquemaInventario();

        const buscar =
            req.query.buscar || '';


        const texto =
            `%${buscar}%`;


        const productos =
            await ejecutarConsulta(
                `
                SELECT
                    p.id_producto,
                    p.id_categoria,
                    c.nombre AS categoria,
                    p.codigo,
                    p.nombre,
                    p.descripcion,
                    p.precio,
                    p.stock,
                    p.stock_minimo,
                    CASE WHEN p.stock <= p.stock_minimo THEN 1 ELSE 0 END AS stock_bajo,
                    p.estado,
                    p.fecha_registro

                FROM Productos p

                LEFT JOIN Categorias c
                    ON c.id_categoria = p.id_categoria

                WHERE
                    p.codigo LIKE ?
                    OR p.nombre LIKE ?
                    OR ISNULL(p.descripcion, '') LIKE ?
                    OR ISNULL(c.nombre, '') LIKE ?

                ORDER BY
                    p.id_producto DESC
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
                productos.length,

            productos

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener los productos'

        });

    }

}


/* =========================================================
   OBTENER PRODUCTO POR ID
   ========================================================= */

async function obtenerProducto(req, res) {

    try {

        await asegurarEsquemaInventario();

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de producto inválido'

            });

        }


        const resultado =
            await ejecutarConsulta(
                `
                SELECT
                    p.id_producto,
                    p.id_categoria,
                    c.nombre AS categoria,
                    p.codigo,
                    p.nombre,
                    p.descripcion,
                    p.precio,
                    p.stock,
                    p.stock_minimo,
                    CASE WHEN p.stock <= p.stock_minimo THEN 1 ELSE 0 END AS stock_bajo,
                    p.estado,
                    p.fecha_registro

                FROM Productos p

                LEFT JOIN Categorias c
                    ON c.id_categoria = p.id_categoria

                WHERE
                    p.id_producto = ?
                `,
                [
                    id
                ]
            );


        if (resultado.length === 0) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Producto no encontrado'

            });

        }


        return res.status(200).json({

            success: true,

            producto:
                resultado[0]

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener el producto'

        });

    }

}


/* =========================================================
   REGISTRAR PRODUCTO
   ========================================================= */

async function registrarProducto(req, res) {

    try {

        await asegurarEsquemaInventario();

        const {

            id_categoria,
            codigo,
            nombre,
            descripcion,
            precio,
            stock,
            stock_minimo

        } = req.body;


        if (!codigo || !nombre) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Código y nombre son obligatorios'

            });

        }


        const precioNumero =
            Number(precio);


        const stockNumero =
            Number(stock);


        const stockMinimoNumero =
            stock_minimo === undefined ||
            stock_minimo === null ||
            stock_minimo === ''
                ? 5
                : Number(stock_minimo);


        if (
            !Number.isFinite(precioNumero) ||
            precioNumero < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El precio debe ser un número mayor o igual a 0'

            });

        }


        if (
            !Number.isInteger(stockNumero) ||
            stockNumero < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El stock debe ser un número entero mayor o igual a 0'

            });

        }


        if (
            !Number.isInteger(stockMinimoNumero) ||
            stockMinimoNumero < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El stock mínimo debe ser un entero mayor o igual a 0'

            });

        }


        /* =================================================
           VERIFICAR CÓDIGO DUPLICADO
           ================================================= */

        const codigoExistente =
            await ejecutarConsulta(
                `
                SELECT id_producto

                FROM Productos

                WHERE codigo = ?
                `,
                [
                    codigo.trim()
                ]
            );


        if (codigoExistente.length > 0) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'Ya existe un producto con ese código'

            });

        }


        /* =================================================
           VERIFICAR CATEGORÍA
           ================================================= */

        let categoriaFinal =
            null;


        if (
            id_categoria !== undefined &&
            id_categoria !== null &&
            id_categoria !== ''
        ) {

            categoriaFinal =
                Number(id_categoria);


            if (
                !Number.isInteger(categoriaFinal) ||
                categoriaFinal <= 0
            ) {

                return res.status(400).json({

                    success: false,

                    mensaje:
                        'Categoría inválida'

                });

            }


            const categoria =
                await ejecutarConsulta(
                    `
                    SELECT id_categoria

                    FROM Categorias

                    WHERE
                        id_categoria = ?
                        AND estado = 1
                    `,
                    [
                        categoriaFinal
                    ]
                );


            if (categoria.length === 0) {

                return res.status(404).json({

                    success: false,

                    mensaje:
                        'La categoría seleccionada no existe'

                });

            }

        }


        /* =================================================
           INSERTAR PRODUCTO
           ================================================= */

        const resultado =
            await ejecutarConsulta(
                `
                INSERT INTO Productos
                (
                    id_categoria,
                    codigo,
                    nombre,
                    descripcion,
                    precio,
                    stock,
                    stock_minimo,
                    estado
                )

                OUTPUT
                    INSERTED.id_producto

                VALUES
                (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    1
                )
                `,
                [
                    categoriaFinal,
                    codigo.trim(),
                    nombre.trim(),
                    descripcion
                        ? descripcion.trim()
                        : null,
                    precioNumero,
                    stockNumero,
                    stockMinimoNumero
                ]
            );


        if (stockNumero > 0) {

            await registrarMovimientoKardex({
                id_producto:
                    resultado[0].id_producto,
                id_usuario:
                    req.usuario?.id_usuario || null,
                tipo_movimiento:
                    'SALDO_INICIAL',
                cantidad:
                    stockNumero,
                stock_anterior:
                    0,
                stock_nuevo:
                    stockNumero,
                referencia_tipo:
                    'PRODUCTO',
                referencia_id:
                    resultado[0].id_producto,
                descripcion:
                    'Stock inicial al registrar el producto'
            });

        }


        return res.status(201).json({

            success: true,

            mensaje:
                'Producto registrado correctamente',

            id_producto:
                resultado[0].id_producto

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al registrar el producto'

        });

    }

}


/* =========================================================
   ACTUALIZAR PRODUCTO
   ========================================================= */

async function actualizarProducto(req, res) {

    try {

        await asegurarEsquemaInventario();

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de producto inválido'

            });

        }


        const {

            id_categoria,
            codigo,
            nombre,
            descripcion,
            precio,
            stock,
            stock_minimo

        } = req.body;


        if (!codigo || !nombre) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'Código y nombre son obligatorios'

            });

        }


        const precioNumero =
            Number(precio);


        const stockNumero =
            Number(stock);


        if (
            !Number.isFinite(precioNumero) ||
            precioNumero < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El precio debe ser mayor o igual a 0'

            });

        }


        if (
            !Number.isInteger(stockNumero) ||
            stockNumero < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El stock debe ser un entero mayor o igual a 0'

            });

        }


        const existe =
            await ejecutarConsulta(
                `
                SELECT
                    id_producto,
                    stock,
                    stock_minimo

                FROM Productos

                WHERE id_producto = ?
                `,
                [
                    id
                ]
            );


        if (existe.length === 0) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Producto no encontrado'

            });

        }


        const stockAnterior =
            Number(existe[0].stock || 0);


        if (stockNumero !== stockAnterior) {
            return res.status(409).json({
                success: false,
                mensaje: 'El stock no se modifica desde la edición del producto. Use Almacén → Ajustes de inventario.'
            });
        }


        const stockMinimoNumero =
            stock_minimo === undefined ||
            stock_minimo === null ||
            stock_minimo === ''
                ? Number(existe[0].stock_minimo || 5)
                : Number(stock_minimo);


        if (
            !Number.isInteger(stockMinimoNumero) ||
            stockMinimoNumero < 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El stock mínimo debe ser un entero mayor o igual a 0'

            });

        }


        /* =================================================
           CÓDIGO DUPLICADO
           ================================================= */

        const duplicado =
            await ejecutarConsulta(
                `
                SELECT
                    id_producto,
                    stock

                FROM Productos

                WHERE
                    codigo = ?
                    AND id_producto <> ?
                `,
                [
                    codigo.trim(),
                    id
                ]
            );


        if (duplicado.length > 0) {

            return res.status(409).json({

                success: false,

                mensaje:
                    'El código pertenece a otro producto'

            });

        }


        /* =================================================
           CATEGORÍA
           ================================================= */

        let categoriaFinal =
            null;


        if (
            id_categoria !== undefined &&
            id_categoria !== null &&
            id_categoria !== ''
        ) {

            categoriaFinal =
                Number(id_categoria);


            const categoria =
                await ejecutarConsulta(
                    `
                    SELECT id_categoria

                    FROM Categorias

                    WHERE
                        id_categoria = ?
                        AND estado = 1
                    `,
                    [
                        categoriaFinal
                    ]
                );


            if (categoria.length === 0) {

                return res.status(404).json({

                    success: false,

                    mensaje:
                        'Categoría no encontrada'

                });

            }

        }


        await ejecutarConsulta(
            `
            UPDATE Productos

            SET
                id_categoria = ?,
                codigo = ?,
                nombre = ?,
                descripcion = ?,
                precio = ?,
                stock = ?,
                stock_minimo = ?

            WHERE
                id_producto = ?
            `,
            [
                categoriaFinal,
                codigo.trim(),
                nombre.trim(),
                descripcion
                    ? descripcion.trim()
                    : null,
                precioNumero,
                stockNumero,
                stockMinimoNumero,
                id
            ]
        );


        if (stockAnterior !== stockNumero) {

            await registrarMovimientoKardex({
                id_producto:
                    id,
                id_usuario:
                    req.usuario?.id_usuario || null,
                tipo_movimiento:
                    'AJUSTE',
                cantidad:
                    Math.abs(stockNumero - stockAnterior),
                stock_anterior:
                    stockAnterior,
                stock_nuevo:
                    stockNumero,
                referencia_tipo:
                    'PRODUCTO',
                referencia_id:
                    id,
                descripcion:
                    'Ajuste de stock desde edición de producto'
            });

        }


        return res.status(200).json({

            success: true,

            mensaje:
                'Producto actualizado correctamente'

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al actualizar el producto'

        });

    }

}


/* =========================================================
   ACTUALIZAR SOLO STOCK
   ========================================================= */

async function actualizarStock(req, res) {

    return res.status(409).json({
        success: false,
        mensaje: 'El ajuste directo de stock está deshabilitado. Registre la operación desde Almacén → Ajustes de inventario para conservar autorización y trazabilidad.'
    });

}


/* =========================================================
   DESACTIVAR PRODUCTO
   ========================================================= */

async function desactivarProducto(req, res) {

    try {

        await asegurarEsquemaInventario();

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de producto inválido'

            });

        }


        const producto =
            await ejecutarConsulta(
                `
                SELECT
                    id_producto,
                    estado

                FROM Productos

                WHERE id_producto = ?
                `,
                [
                    id
                ]
            );


        if (producto.length === 0) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Producto no encontrado'

            });

        }


        if (!producto[0].estado) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'El producto ya está desactivado'

            });

        }


        await ejecutarConsulta(
            `
            UPDATE Productos

            SET estado = 0

            WHERE id_producto = ?
            `,
            [
                id
            ]
        );


        return res.status(200).json({

            success: true,

            mensaje:
                'Producto desactivado correctamente'

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al desactivar el producto'

        });

    }

}



/* =========================================================
   ALERTAS DE STOCK BAJO
   ========================================================= */

async function listarAlertasStock(req, res) {

    try {

        await asegurarEsquemaInventario();


        const productos =
            await ejecutarConsulta(
                `
                SELECT
                    p.id_producto,
                    p.codigo,
                    p.nombre,
                    p.stock,
                    p.stock_minimo,
                    c.nombre AS categoria

                FROM Productos p

                LEFT JOIN Categorias c
                    ON c.id_categoria = p.id_categoria

                WHERE
                    p.estado = 1
                    AND p.stock <= p.stock_minimo

                ORDER BY
                    p.stock ASC,
                    p.nombre ASC
                `
            );


        return res.status(200).json({

            success: true,

            cantidad:
                productos.length,

            productos

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener las alertas de inventario'

        });

    }

}


/* =========================================================
   KARDEX POR PRODUCTO
   ========================================================= */

async function listarKardexProducto(req, res) {

    try {

        await asegurarEsquemaInventario();


        const id =
            Number(req.params.id);


        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {

            return res.status(400).json({

                success: false,

                mensaje:
                    'ID de producto inválido'

            });

        }


        const producto =
            await ejecutarConsulta(
                `
                SELECT
                    id_producto,
                    codigo,
                    nombre,
                    stock,
                    stock_minimo

                FROM Productos

                WHERE
                    id_producto = ?
                `,
                [
                    id
                ]
            );


        if (
            producto.length === 0
        ) {

            return res.status(404).json({

                success: false,

                mensaje:
                    'Producto no encontrado'

            });

        }


        const movimientos =
            await ejecutarConsulta(
                `
                SELECT
                    k.id_movimiento,
                    k.tipo_movimiento,
                    k.cantidad,
                    k.stock_anterior,
                    k.stock_nuevo,
                    k.referencia_tipo,
                    k.referencia_id,
                    k.descripcion,
                    k.fecha,
                    CASE
                        WHEN k.stock_nuevo > k.stock_anterior
                            THEN k.cantidad
                        ELSE 0
                    END AS entrada,
                    CASE
                        WHEN k.stock_nuevo < k.stock_anterior
                            THEN k.cantidad
                        ELSE 0
                    END AS salida,
                    CONCAT(
                        ISNULL(u.nombres, 'Sistema'),
                        CASE
                            WHEN u.apellidos IS NULL
                                THEN ''
                            ELSE CONCAT(' ', u.apellidos)
                        END
                    ) AS usuario

                FROM KardexInventario k

                LEFT JOIN Usuarios u
                    ON u.id_usuario = k.id_usuario

                WHERE
                    k.id_producto = ?

                ORDER BY
                    k.id_movimiento DESC
                `,
                [
                    id
                ]
            );


        return res.status(200).json({

            success: true,

            producto:
                producto[0],

            cantidad:
                movimientos.length,

            movimientos

        });


    } catch (error) {

        console.error(error);


        return res.status(500).json({

            success: false,

            mensaje:
                'Error al obtener el Kardex'

        });

    }

}


/* =========================================================
   EXPORTAR
   ========================================================= */

module.exports = {

    listarCategorias,
    listarAlertasStock,
    listarKardexProducto,
    listarProductos,
    obtenerProducto,
    registrarProducto,
    actualizarProducto,
    actualizarStock,
    desactivarProducto

};
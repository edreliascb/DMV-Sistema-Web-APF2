const express = require('express');

const router =
    express.Router();


const {

    listarCategorias,
    listarAlertasStock,
    listarKardexProducto,
    listarProductos,
    obtenerProducto,
    registrarProducto,
    actualizarProducto,
    actualizarStock,
    desactivarProducto

} = require(
    '../controllers/productos.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


/* =========================================================
   CATEGORÍAS
   ========================================================= */

router.get(

    '/categorias',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarCategorias

);


/* =========================================================
   LISTAR / BUSCAR PRODUCTOS
   ========================================================= */

router.get(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarProductos

);



/* =========================================================
   ALERTAS DE STOCK BAJO
   ========================================================= */

router.get(

    '/alertas/stock-bajo',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarAlertasStock

);


/* =========================================================
   KARDEX DE PRODUCTO
   ========================================================= */

router.get(

    '/:id/kardex',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarKardexProducto

);


/* =========================================================
   OBTENER PRODUCTO POR ID
   ========================================================= */

router.get(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    obtenerProducto

);


/* =========================================================
   REGISTRAR PRODUCTO
   ========================================================= */

router.post(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    registrarProducto

);


/* =========================================================
   ACTUALIZAR PRODUCTO
   ========================================================= */

router.put(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    actualizarProducto

);


/* =========================================================
   ACTUALIZAR STOCK
   ========================================================= */

router.patch(

    '/:id/stock',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    actualizarStock

);


/* =========================================================
   DESACTIVAR PRODUCTO
   ========================================================= */

router.delete(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    desactivarProducto

);


module.exports = router;
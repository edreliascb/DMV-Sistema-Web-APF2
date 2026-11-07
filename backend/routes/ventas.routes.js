const express = require('express');

const router =
    express.Router();


const {

    listarVentas,
    obtenerVenta,
    crearVentaDesdeCotizacion,
    crearVentaDesdeServicio

} = require(
    '../controllers/ventas.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


/* =========================================================
   LISTAR VENTAS
   ========================================================= */

router.get(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarVentas

);


/* =========================================================
   OBTENER VENTA
   ========================================================= */

router.get(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    obtenerVenta

);


/* =========================================================
   CREAR VENTA DESDE COTIZACIÓN
   ========================================================= */

router.post(

    '/desde-cotizacion/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    crearVentaDesdeCotizacion

);


/* =========================================================
   CREAR VENTA DESDE SERVICIO TÉCNICO FINALIZADO
   ========================================================= */

router.post(

    '/desde-servicio/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    crearVentaDesdeServicio

);


module.exports = router;
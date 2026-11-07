const express = require('express');

const router =
    express.Router();


const {

    listarCotizaciones,
    obtenerCotizacion,
    registrarCotizacion,
    actualizarEstadoCotizacion,
    descargarPdfCotizacion

} = require(
    '../controllers/cotizaciones.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


/* =========================================================
   LISTAR / BUSCAR COTIZACIONES
   ========================================================= */

router.get(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    listarCotizaciones

);


/* =========================================================
   OBTENER COTIZACIÓN POR ID
   ========================================================= */

router.get(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),

    obtenerCotizacion

);



/* =========================================================
   DESCARGAR PDF PROFESIONAL
   ========================================================= */

router.get(
    '/:id/pdf',
    verificarToken,
    permitirRoles('ADMINISTRADOR','VENTAS','CAJA'),
    descargarPdfCotizacion
);


/* =========================================================
   REGISTRAR COTIZACIÓN
   ========================================================= */

router.post(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    registrarCotizacion

);


/* =========================================================
   ACTUALIZAR ESTADO
   ========================================================= */

router.patch(

    '/:id/estado',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    actualizarEstadoCotizacion

);


module.exports = router;
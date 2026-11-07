const express = require('express');

const router =
    express.Router();


const {

    obtenerCajaActual,
    abrirCaja,
    registrarMovimiento,
    listarMovimientos,
    cerrarCaja

} = require(
    '../controllers/caja.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


/* =========================================================
   VER CAJA ACTUAL
   ========================================================= */

router.get(

    '/actual',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),

    obtenerCajaActual

);


/* =========================================================
   ABRIR CAJA
   ========================================================= */

router.post(

    '/abrir',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),

    abrirCaja

);


/* =========================================================
   MOVIMIENTOS
   ========================================================= */

router.get(

    '/movimientos',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),

    listarMovimientos

);


router.post(

    '/movimientos',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),

    registrarMovimiento

);


/* =========================================================
   CERRAR CAJA
   ========================================================= */

router.post(

    '/cerrar',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),

    cerrarCaja

);


module.exports = router;
const express = require('express');

const router =
    express.Router();


const {

    listarServicios,
    obtenerServicio,
    listarTecnicos,
    registrarServicio,
    asignarTecnico,
    actualizarEstadoServicio

} = require(
    '../controllers/servicios.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


/* =========================================================
   LISTAR TÉCNICOS
   ========================================================= */

router.get(

    '/tecnicos',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'TECNICO'
    ),

    listarTecnicos

);


/* =========================================================
   LISTAR SERVICIOS
   ========================================================= */

router.get(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'TECNICO'
    ),

    listarServicios

);


/* =========================================================
   OBTENER SERVICIO
   ========================================================= */

router.get(

    '/:id',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'TECNICO'
    ),

    obtenerServicio

);


/* =========================================================
   REGISTRAR SERVICIO
   ========================================================= */

router.post(

    '/',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),

    registrarServicio

);


/* =========================================================
   ASIGNAR TÉCNICO
   ========================================================= */

router.patch(

    '/:id/asignar',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR'
    ),

    asignarTecnico

);


/* =========================================================
   CAMBIAR ESTADO
   ========================================================= */

router.patch(

    '/:id/estado',

    verificarToken,

    permitirRoles(
        'ADMINISTRADOR',
        'TECNICO'
    ),

    actualizarEstadoServicio

);


module.exports = router;
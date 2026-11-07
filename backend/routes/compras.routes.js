const express = require('express');

const router =
    express.Router();


const {

    listarCompras,
    obtenerCompra,
    registrarCompra

} = require(
    '../controllers/compras.controller'
);


const {

    verificarToken,
    permitirRoles

} = require(
    '../middleware/auth.middleware'
);


router.get(
    '/',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),
    listarCompras
);


router.get(
    '/:id',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),
    obtenerCompra
);


router.post(
    '/',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR'
    ),
    registrarCompra
);


module.exports = router;
const express = require('express');

const router =
    express.Router();


const {

    listarProveedores,
    obtenerProveedor,
    registrarProveedor,
    actualizarProveedor,
    desactivarProveedor

} = require(
    '../controllers/proveedores.controller'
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
    listarProveedores
);


router.get(
    '/:id',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'CAJA'
    ),
    obtenerProveedor
);


router.post(
    '/',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR'
    ),
    registrarProveedor
);


router.put(
    '/:id',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR'
    ),
    actualizarProveedor
);


router.delete(
    '/:id',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR'
    ),
    desactivarProveedor
);


module.exports = router;
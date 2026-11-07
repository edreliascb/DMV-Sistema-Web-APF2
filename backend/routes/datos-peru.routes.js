const express = require('express');

const router = express.Router();

const {
    consultaDni,
    consultaRuc,
    configuracion
} = require(
    '../controllers/datos-peru.controller'
);

const {
    verificarToken,
    permitirRoles
} = require(
    '../middleware/auth.middleware'
);


router.get(
    '/configuracion',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    configuracion
);


router.get(
    '/dni/:dni',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),
    consultaDni
);


router.get(
    '/ruc/:ruc',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    consultaRuc
);


module.exports = router;

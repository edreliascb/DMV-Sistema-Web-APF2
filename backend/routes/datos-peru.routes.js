const express = require('express');

const router = express.Router();

const rateLimit = require('express-rate-limit');

// Limita el consumo accidental de las consultas externas.
const limitarConsultas = rateLimit({
    windowMs: 60 * 1000,
    limit: 6,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        mensaje: 'Demasiadas consultas. Intente nuevamente en un minuto.'
    }
});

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
    limitarConsultas,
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
    limitarConsultas,
    consultaRuc
);


module.exports = router;

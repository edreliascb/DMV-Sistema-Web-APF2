const express = require('express');

const router = express.Router();

const {
    listarComprobantes,
    ventasDisponibles,
    obtenerComprobante,
    emitirComprobante,
    enviarComprobante,
    descargarXML,
    descargarCDR,
    descargarPDF,
    configuracionSUNAT
} = require('../controllers/comprobantes.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


router.get(
    '/configuracion',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    configuracionSUNAT
);


router.get(
    '/ventas-disponibles',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),
    ventasDisponibles
);


router.get(
    '/',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    listarComprobantes
);


router.post(
    '/emitir',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),
    emitirComprobante
);


router.post(
    '/:id/enviar',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS'
    ),
    enviarComprobante
);


router.get(
    '/:id/xml',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    descargarXML
);


router.get(
    '/:id/cdr',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    descargarCDR
);


router.get(
    '/:id/pdf',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    descargarPDF
);


router.get(
    '/:id',
    verificarToken,
    permitirRoles(
        'ADMINISTRADOR',
        'VENTAS',
        'CAJA'
    ),
    obtenerComprobante
);


module.exports = router;

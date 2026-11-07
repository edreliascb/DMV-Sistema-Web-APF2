const express = require('express');

const router = express.Router();

const {
    obtenerResumen,
    exportarExcel,
    exportarPdf
} = require('../controllers/reportes.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');

router.use(
    verificarToken,
    permitirRoles('ADMINISTRADOR')
);

router.get('/resumen', obtenerResumen);
router.get('/exportar/excel', exportarExcel);
router.get('/exportar/pdf', exportarPdf);

module.exports = router;

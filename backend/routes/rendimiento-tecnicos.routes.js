const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middleware/auth.middleware');
const { resumenRendimiento, detalleTecnico } = require('../controllers/rendimiento-tecnicos.controller');

router.get('/', verificarToken, permitirRoles('ADMINISTRADOR','TECNICO'), resumenRendimiento);
router.get('/:id', verificarToken, permitirRoles('ADMINISTRADOR','TECNICO'), detalleTecnico);

module.exports = router;

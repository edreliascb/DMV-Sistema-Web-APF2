const express = require('express');

const router = express.Router();

const {
    obtenerResumen,
    guardarSnapshot,
    obtenerHistorial
} = require('../controllers/capacidad.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


router.use(
    verificarToken,
    permitirRoles('ADMINISTRADOR')
);

router.get('/resumen', obtenerResumen);
router.get('/historial', obtenerHistorial);
router.post('/snapshot', guardarSnapshot);


module.exports = router;

const express = require('express');

const router = express.Router();

const {
    listarCambios,
    obtenerCambio,
    registrarCambio,
    gestionarCambio
} = require('../controllers/cambios.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


router.use(verificarToken);
router.use(permitirRoles('ADMINISTRADOR'));

router.get('/', listarCambios);
router.get('/:id', obtenerCambio);
router.post('/', registrarCambio);
router.patch('/:id/gestionar', gestionarCambio);


module.exports = router;

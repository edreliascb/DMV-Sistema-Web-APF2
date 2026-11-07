const express = require('express');

const router = express.Router();

const {
    listarSolicitudes,
    obtenerSolicitud,
    registrarSolicitud,
    gestionarSolicitud
} = require('../controllers/solicitudes.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


router.use(verificarToken);

router.get('/', listarSolicitudes);
router.get('/:id', obtenerSolicitud);
router.post('/', registrarSolicitud);

router.patch(
    '/:id/gestionar',
    permitirRoles('ADMINISTRADOR'),
    gestionarSolicitud
);


module.exports = router;

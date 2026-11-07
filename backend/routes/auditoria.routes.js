const express = require('express');

const router = express.Router();

const {
    listarAuditoria
} = require('../controllers/auditoria.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


router.use(
    verificarToken,
    permitirRoles('ADMINISTRADOR')
);


router.get('/', listarAuditoria);


module.exports = router;

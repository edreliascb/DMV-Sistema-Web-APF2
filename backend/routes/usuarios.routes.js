const express = require('express');

const router = express.Router();

const {
    listarRoles,
    listarUsuarios,
    obtenerUsuario,
    registrarUsuario,
    actualizarUsuario,
    cambiarEstadoUsuario,
    restablecerPassword
} = require('../controllers/usuarios.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middleware/auth.middleware');


router.use(
    verificarToken,
    permitirRoles('ADMINISTRADOR')
);


router.get('/roles', listarRoles);
router.get('/', listarUsuarios);
router.get('/:id', obtenerUsuario);
router.post('/', registrarUsuario);
router.put('/:id', actualizarUsuario);
router.patch('/:id/estado', cambiarEstadoUsuario);
router.patch('/:id/password', restablecerPassword);


module.exports = router;

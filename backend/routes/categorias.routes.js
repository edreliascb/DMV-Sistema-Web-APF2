const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middleware/auth.middleware');
const {
    listarCategorias,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria
} = require('../controllers/categorias.controller');

router.get('/', verificarToken, permitirRoles('ADMINISTRADOR','VENTAS','CAJA'), listarCategorias);
router.post('/', verificarToken, permitirRoles('ADMINISTRADOR'), crearCategoria);
router.put('/:id', verificarToken, permitirRoles('ADMINISTRADOR'), actualizarCategoria);
router.patch('/:id/estado', verificarToken, permitirRoles('ADMINISTRADOR'), cambiarEstadoCategoria);

module.exports = router;

const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middleware/auth.middleware');
const c = require('../controllers/abastecimiento.controller');

const lectura = [verificarToken, permitirRoles('ADMINISTRADOR','CAJA')];
const admin = [verificarToken, permitirRoles('ADMINISTRADOR')];

router.get('/ordenes', ...lectura, c.listarOrdenes);
router.get('/ordenes/:id', ...lectura, c.obtenerOrden);
router.post('/ordenes', ...admin, c.crearOrden);
router.put('/ordenes/:id/aprobar', ...admin, c.aprobarOrden);
router.put('/ordenes/:id/cancelar', ...admin, c.cancelarOrden);
router.post('/ordenes/:id/recepciones', ...lectura, c.registrarRecepcion);
router.post('/recepciones/:id/registrar-compra', ...admin, c.convertirRecepcionACompra);
router.get('/proveedores/:id/evaluacion', ...lectura, c.obtenerEvaluacion);
router.post('/proveedores/:id/evaluacion', ...admin, c.registrarEvaluacion);

module.exports = router;

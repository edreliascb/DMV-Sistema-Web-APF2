const express = require('express');

const router = express.Router();
const {
    configuracion,
    historial,
    enviarCliente,
    enviarCotizacion,
    enviarVenta,
    enviarServicio,
    enviarComprobante,
    verificarWebhook,
    procesarWebhook
} = require('../controllers/whatsapp.controller');
const { verificarToken, permitirRoles } = require('../middleware/auth.middleware');

// Meta debe poder acceder a estas dos rutas sin JWT.
router.get('/webhook', verificarWebhook);
router.post('/webhook', procesarWebhook);

router.get('/configuracion', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS', 'CAJA'), configuracion);
router.get('/historial', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS', 'CAJA'), historial);
router.post('/clientes/:id/enviar', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS'), enviarCliente);
router.post('/cotizaciones/:id/enviar', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS'), enviarCotizacion);
router.post('/ventas/:id/enviar', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS'), enviarVenta);
router.post('/servicios/:id/enviar', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS', 'TECNICO'), enviarServicio);
router.post('/comprobantes/:id/enviar', verificarToken, permitirRoles('ADMINISTRADOR', 'VENTAS', 'CAJA'), enviarComprobante);
module.exports = router;

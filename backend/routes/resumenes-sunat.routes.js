const express = require('express');
const router = express.Router();
const c = require('../controllers/resumenes-sunat.controller');
const { verificarToken, permitirRoles } = require('../middleware/auth.middleware');

const rolesLectura = permitirRoles('ADMINISTRADOR', 'VENTAS', 'CAJA');
const rolesGestion = permitirRoles('ADMINISTRADOR', 'VENTAS');

router.get('/', verificarToken, rolesLectura, c.listar);
router.get('/pendientes', verificarToken, rolesLectura, c.pendientes);
router.post('/generar', verificarToken, rolesGestion, c.generar);
router.post('/:id/enviar', verificarToken, rolesGestion, c.enviar);
router.post('/:id/consultar', verificarToken, rolesGestion, c.consultar);
router.get('/:id/xml', verificarToken, rolesLectura, c.descargarXML);
router.get('/:id/cdr', verificarToken, rolesLectura, c.descargarCDR);
router.get('/:id', verificarToken, rolesLectura, c.obtener);

module.exports = router;

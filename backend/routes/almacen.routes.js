const express=require('express');
const router=express.Router();
const c=require('../controllers/almacen.controller');
const {verificarToken,permitirRoles}=require('../middleware/auth.middleware');

router.use(verificarToken);

router.get('/resumen',permitirRoles('ADMINISTRADOR','CAJA'),c.resumen);
router.get('/almacenes',permitirRoles('ADMINISTRADOR','CAJA'),c.listarAlmacenes);
router.post('/almacenes',permitirRoles('ADMINISTRADOR'),c.crearAlmacen);
router.put('/almacenes/:id',permitirRoles('ADMINISTRADOR'),c.actualizarAlmacen);
router.get('/existencias',permitirRoles('ADMINISTRADOR','CAJA'),c.listarExistencias);
router.get('/movimientos',permitirRoles('ADMINISTRADOR','CAJA'),c.listarMovimientos);

router.get('/ajustes',permitirRoles('ADMINISTRADOR','CAJA'),c.listarAjustes);
router.post('/ajustes',permitirRoles('ADMINISTRADOR'),c.crearAjuste);
router.post('/ajustes/:id/aprobar',permitirRoles('ADMINISTRADOR'),c.aprobarAjuste);
router.post('/ajustes/:id/rechazar',permitirRoles('ADMINISTRADOR'),c.rechazarAjuste);

router.get('/transferencias',permitirRoles('ADMINISTRADOR','CAJA'),c.listarTransferencias);
router.get('/transferencias/:id',permitirRoles('ADMINISTRADOR','CAJA'),c.obtenerTransferencia);
router.post('/transferencias',permitirRoles('ADMINISTRADOR'),c.crearTransferencia);
router.post('/transferencias/:id/aprobar',permitirRoles('ADMINISTRADOR'),c.aprobarTransferencia);
router.post('/transferencias/:id/aplicar',permitirRoles('ADMINISTRADOR'),c.aplicarTransferencia);

router.get('/inventarios',permitirRoles('ADMINISTRADOR','CAJA'),c.listarInventariosFisicos);
router.get('/inventarios/:id',permitirRoles('ADMINISTRADOR','CAJA'),c.obtenerInventarioFisico);
router.post('/inventarios',permitirRoles('ADMINISTRADOR'),c.crearInventarioFisico);
router.put('/inventarios/:id/conteo',permitirRoles('ADMINISTRADOR'),c.guardarConteo);
router.post('/inventarios/:id/cerrar',permitirRoles('ADMINISTRADOR'),c.cerrarInventarioFisico);
router.post('/inventarios/:id/aprobar',permitirRoles('ADMINISTRADOR'),c.aprobarInventarioFisico);

module.exports=router;

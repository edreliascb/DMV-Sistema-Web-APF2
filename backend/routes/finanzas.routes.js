const express=require('express');
const router=express.Router();
const c=require('../controllers/finanzas.controller');
const {verificarToken,permitirRoles}=require('../middleware/auth.middleware');
const adminCaja=permitirRoles('ADMINISTRADOR','CAJA');
const adminVentasCaja=permitirRoles('ADMINISTRADOR','VENTAS','CAJA');

router.get('/resumen',verificarToken,adminVentasCaja,c.resumenFinanciero);
router.get('/cuentas-cobrar',verificarToken,adminVentasCaja,c.listarCuentasCobrar);
router.get('/cuentas-pagar',verificarToken,adminCaja,c.listarCuentasPagar);
router.patch('/cuentas-cobrar/:id/vencimiento',verificarToken,permitirRoles('ADMINISTRADOR','VENTAS'),c.fijarVencimientoVenta);
router.patch('/cuentas-pagar/:id/vencimiento',verificarToken,permitirRoles('ADMINISTRADOR','CAJA'),c.fijarVencimientoCompra);
router.post('/cuentas-cobrar/:id/pagos',verificarToken,adminVentasCaja,c.registrarPagoVenta);
router.post('/cuentas-pagar/:id/pagos',verificarToken,adminCaja,c.registrarPagoProveedor);
router.get('/cuentas-cobrar/:id/pagos',verificarToken,adminVentasCaja,c.historialPagosVenta);
router.get('/cuentas-pagar/:id/pagos',verificarToken,adminCaja,c.historialPagosProveedor);
router.get('/cuadre/actual',verificarToken,adminCaja,c.obtenerCuadreActual);

module.exports=router;

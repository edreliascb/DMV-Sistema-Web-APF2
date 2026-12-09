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

// Panel financiero de solo lectura, restringido a administradores.
router.get('/tesoreria',verificarToken,permitirRoles('ADMINISTRADOR'),async(req,res)=>{
  res.set('Cache-Control','no-store');
  const meses=req.query.meses===undefined?6:Number(req.query.meses);
  if(![3,6,12].includes(meses))return res.status(400).json({success:false,mensaje:'Selecciona 3, 6 o 12 meses.'});
  try {const {generar}=require('../services/dmv-tesoreria.service');const {ejecutarConsulta}=require('../config/db');return res.json(await generar(ejecutarConsulta,meses));}
  catch(_){return res.status(500).json({success:false,mensaje:'No se pudo cargar tesorería.'});}
});
router.get('/trazabilidad',verificarToken,permitirRoles('ADMINISTRADOR'),async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{const {trazabilidad}=require('../services/dmv-orquestacion.service');const {ejecutarConsulta}=require('../config/db');res.json(await trazabilidad(ejecutarConsulta));}
  catch(_){res.status(500).json({success:false,mensaje:'No se pudo verificar trazabilidad; revisa el esquema y la conexión.'});}
});
module.exports=router;

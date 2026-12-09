const express = require('express');
const router = express.Router();
const { obtenerResumenDashboard } = require('../controllers/dashboard.controller');
const { verificarToken, permitirRoles } = require('../middleware/auth.middleware');
const { ejecutarConsulta } = require('../config/db');
const { generarGerencia } = require('../services/dmv-gerencia.service');
router.use(verificarToken);
router.get('/resumen', obtenerResumenDashboard);
router.get('/gerencial', permitirRoles('ADMINISTRADOR'), async (req,res)=>{
    res.set('Cache-Control','no-store');
    const meses=req.query.meses===undefined?6:Number(req.query.meses);
    if (![6,12].includes(meses)) return res.status(400).json({success:false,mensaje:'Selecciona 6 o 12 meses.'});
    try {return res.json(await generarGerencia(ejecutarConsulta,meses));}
    catch (_) {return res.status(500).json({success:false,mensaje:'No se pudo cargar el panel gerencial.'});}
});
module.exports = router;

'use strict';
const router=require('express').Router();
const {verificarToken,permitirRoles}=require('../middleware/auth.middleware');
const {ejecutarConsulta}=require('../config/db');
const {generar}=require('../services/dmv-alertas.service');
router.get('/',verificarToken,permitirRoles('ADMINISTRADOR'),async(req,res)=>{
 res.set('Cache-Control','no-store');
 try{res.json(await generar(ejecutarConsulta));}catch{res.status(503).json({mensaje:'No se pudieron consultar las alertas empresariales.'});}
});
module.exports=router;

'use strict';
const router=require('express').Router(),{verificarToken,permitirRoles}=require('../middleware/auth.middleware'),{ejecutarConsulta}=require('../config/db'),s=require('../services/dmv-asistente.service');
router.use(verificarToken,permitirRoles('ADMINISTRADOR'),(req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.get('/estado',(req,res)=>res.json({modelo:s.modo(),modo:'Consultas predefinidas de solo lectura'}));
let activos=0;
router.post('/consulta',async(req,res)=>{try{s.validar(req.body);}catch(e){return res.status(400).json({mensaje:e.message});}if(activos>=2)return res.status(429).json({mensaje:'Asistente ocupado; intenta nuevamente.'});activos++;try{return res.json(await s.responder(ejecutarConsulta,req.body));}catch{return res.status(500).json({mensaje:'Asistente no disponible.'});}finally{activos--;}});
module.exports=router;

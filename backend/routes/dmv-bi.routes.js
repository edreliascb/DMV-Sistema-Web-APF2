'use strict';
const router=require('express').Router(),{verificarToken,permitirRoles}=require('../middleware/auth.middleware'),{ejecutarConsulta}=require('../config/db'),{generar}=require('../services/dmv-bi.service');
router.use(verificarToken,permitirRoles('ADMINISTRADOR'));
router.get('/',async(req,res)=>{res.set('Cache-Control','no-store');const m=req.query.meses??'6';if(!['3','6','12'].includes(m))return res.status(400).json({mensaje:'Periodo inválido.'});try{res.json(await generar(ejecutarConsulta,Number(m)));}catch{res.status(500).json({mensaje:'Análisis no disponible.'});}});
module.exports=router;
